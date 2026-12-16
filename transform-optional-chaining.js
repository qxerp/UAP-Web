// Transform `a?.b` / `a?.()` and `a ?? b` IN-PLACE (position-based replacement).
// We parse with @babel/parser to find every Optional* / `??` node, then
// surgically splice the source string from end to start, preserving the
// formatting of every other line.
//
// Strategy for an optional chain:
//   Walk to the OUTERMOST node of the chain (parent isn't part of the chain).
//   Generate ONLY that subexpression and splice it into the source.
//
// For nullish coalescing `a ?? b`:
//   Replace `?? ` (the operator) with a conditional based on `a`; if `a` has
//   side effects we fall back to a single-arg arrow IIFE to evaluate it once.

const fs = require('fs');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;
const generator = require('@babel/generator').default;
const t = require('@babel/types');

function rewriteOptionalChain(node) {
  // Flatten chain
  const segments = [];
  let cur = node;
  while (
    t.isOptionalMemberExpression(cur) ||
    t.isOptionalCallExpression(cur) ||
    t.isMemberExpression(cur) ||
    t.isCallExpression(cur)
  ) {
    if (t.isOptionalMemberExpression(cur) || t.isMemberExpression(cur)) {
      segments.unshift({
        kind: 'member',
        optional: !!cur.optional,
        computed: cur.computed,
        property: cur.property,
      });
      cur = cur.object;
    } else {
      segments.unshift({
        kind: 'call',
        optional: !!cur.optional,
        arguments: cur.arguments,
      });
      cur = cur.callee;
    }
  }
  const base = cur;
  let expr = base;
  let counter = 0;
  for (const seg of segments) {
    if (seg.optional) {
      const name = `_o${(Date.now() % 1000000).toString(36)}${counter++}`;
      const param = t.identifier(name);
      const tail = seg.kind === 'member'
        ? t.memberExpression(t.cloneNode(param), seg.property, seg.computed)
        : t.callExpression(t.cloneNode(param), seg.arguments);
      const arrow = t.arrowFunctionExpression(
        [param],
        t.conditionalExpression(
          t.binaryExpression('==', t.cloneNode(param), t.nullLiteral()),
          t.unaryExpression('void', t.numericLiteral(0)),
          tail,
        ),
      );
      expr = t.callExpression(arrow, [expr]);
    } else {
      expr = seg.kind === 'member'
        ? t.memberExpression(expr, seg.property, seg.computed)
        : t.callExpression(expr, seg.arguments);
    }
  }
  return expr;
}

function rewriteNullish(node) {
  // Simple inline when LHS is identifier/literal/this
  const { left, right } = node;
  if (t.isIdentifier(left) || t.isLiteral(left) || t.isThisExpression(left)) {
    return t.conditionalExpression(
      t.binaryExpression('!=', t.cloneNode(left), t.nullLiteral()),
      t.cloneNode(left),
      right,
    );
  }
  const tmp = t.identifier(`_n${(Date.now() % 1000000).toString(36)}`);
  return t.callExpression(
    t.arrowFunctionExpression(
      [tmp],
      t.conditionalExpression(
        t.binaryExpression('!=', t.cloneNode(tmp), t.nullLiteral()),
        t.cloneNode(tmp),
        right,
      ),
    ),
    [left],
  );
}

function transformFile(filepath) {
  const src = fs.readFileSync(filepath, 'utf8');
  let ast;
  try {
    ast = parser.parse(src, {
      sourceType: 'module',
      allowReturnOutsideFunction: true,
      tokens: false,
      ranges: true,
      plugins: [
        'jsx',
        'classProperties',
        'classPrivateProperties',
        'classPrivateMethods',
        'decorators-legacy',
        'optionalChaining',
        'nullishCoalescingOperator',
        'objectRestSpread',
        'asyncGenerators',
        'dynamicImport',
        'exportDefaultFrom',
        'exportNamespaceFrom',
        'numericSeparator',
        'optionalCatchBinding',
        'throwExpressions',
        'logicalAssignment',
        'doExpressions',
      ],
    });
  } catch (e) {
    console.error('PARSE-FAIL', filepath, e.message);
    return false;
  }

  // Collect outermost optional-chain nodes + all `??` nodes with their start/end
  const edits = [];
  traverse(ast, {
    'OptionalMemberExpression|OptionalCallExpression'(p) {
      const parent = p.parent;
      if (
        (t.isOptionalMemberExpression(parent) || t.isOptionalCallExpression(parent)) &&
        parent.object === p.node
      ) return;
      if (
        (t.isMemberExpression(parent) || t.isCallExpression(parent)) &&
        (parent.object === p.node || parent.callee === p.node)
      ) return;
      const newNode = rewriteOptionalChain(p.node);
      const code = generator(newNode, { compact: true, concise: true, jsescOption: { quotes: 'single', minimal: true } }).code;
      edits.push({ start: p.node.start, end: p.node.end, code });
    },
    LogicalExpression(p) {
      if (p.node.operator !== '??') return;
      const newNode = rewriteNullish(p.node);
      const code = generator(newNode, { compact: true, concise: true, jsescOption: { quotes: 'single', minimal: true } }).code;
      edits.push({ start: p.node.start, end: p.node.end, code });
    },
    // Optional catch binding `try{}catch{}` → `catch(_unused){}`
    CatchClause(p) {
      if (p.node.param !== null) return;
      // Insert ` (_e)` after `catch`. Find the `catch` keyword position.
      // catch starts at p.node.start.
      const inject = '(_e)';
      // Body starts at p.node.body.start. Insertion point is right before body.
      edits.push({ start: p.node.body.start, end: p.node.body.start, code: inject + ' ' });
    },
    // JSX Fragment shorthand `<>...</>` → `<React.Fragment>...</React.Fragment>`
    JSXFragment(p) {
      const opening = p.node.openingFragment;   // `<>`
      const closing = p.node.closingFragment;   // `</>`
      edits.push({ start: opening.start, end: opening.end, code: '<React.Fragment>' });
      edits.push({ start: closing.start, end: closing.end, code: '</React.Fragment>' });
    },
  });

  if (edits.length === 0) return false;

  // Apply edits from end to start (so positions stay valid). If two edits
  // overlap (nested), prefer the outer one.
  edits.sort((a, b) => b.start - a.start);
  const kept = [];
  let lastStart = Infinity;
  for (const e of edits) {
    if (e.end > lastStart) continue; // overlaps a later (outer) edit
    kept.push(e);
    lastStart = e.start;
  }

  let out = src;
  for (const e of kept) {
    out = out.slice(0, e.start) + e.code + out.slice(e.end);
  }

  fs.writeFileSync(filepath, out);
  return true;
}

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('Usage: node transform-optional-chaining.js <file1> [file2 ...]');
  process.exit(1);
}

let touched = 0;
for (const f of files) {
  try {
    if (transformFile(f)) {
      touched++;
      console.log('TRANSFORMED', f);
    }
  } catch (e) {
    console.error('FAILED', f, e.message);
  }
}
console.log(`Done. ${touched} / ${files.length} files transformed.`);
