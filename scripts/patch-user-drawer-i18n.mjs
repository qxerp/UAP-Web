#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const translations = {
  'zh-Hans': {
    右侧栏设置: '右侧栏设置',
    键盘快捷键: '键盘快捷键',
    使用设置: '使用设置',
    平台管理: '平台管理',
    快捷键: '快捷键',
    'HDP 超级数据平台': 'HDP 超级数据平台',
    暂无快捷键: '暂无快捷键',
    全局: '全局',
    常用聊天与协作入口: '常用聊天与协作入口',
    全局搜索与帮助入口: '全局搜索与帮助入口',
    会话列表: '会话列表',
    发起群聊: '发起群聊',
    全局搜索: '全局搜索',
  },
  'zh-Hant': {
    右侧栏设置: '右側欄設定',
    键盘快捷键: '鍵盤快捷鍵',
    使用设置: '使用設定',
    平台管理: '平台管理',
    快捷键: '快捷鍵',
    'HDP 超级数据平台': 'HDP 超級數據平台',
    暂无快捷键: '暫無快捷鍵',
    全局: '全域',
    常用聊天与协作入口: '常用聊天與協作入口',
    全局搜索与帮助入口: '全域搜尋與說明入口',
    会话列表: '會話列表',
    发起群聊: '發起群聊',
    全局搜索: '全域搜尋',
  },
  en: {
    右侧栏设置: 'Right sidebar settings',
    键盘快捷键: 'Keyboard shortcuts',
    使用设置: 'Preferences',
    平台管理: 'Platform admin',
    快捷键: 'Shortcuts',
    'HDP 超级数据平台': 'HDP Super Data Platform',
    暂无快捷键: 'No shortcuts',
    全局: 'Global',
    常用聊天与协作入口: 'Common chat and collaboration entries',
    全局搜索与帮助入口: 'Global search and help',
    会话列表: 'Conversation list',
    发起群聊: 'Start group chat',
    全局搜索: 'Global search',
  },
  ja: {
    右侧栏设置: '右サイドバー設定',
    键盘快捷键: 'キーボードショートカット',
    使用设置: '使用設定',
    平台管理: 'プラットフォーム管理',
    快捷键: 'ショートカット',
    'HDP 超级数据平台': 'HDP スーパーデータプラットフォーム',
    暂无快捷键: 'ショートカットなし',
    全局: '全体',
    常用聊天与协作入口: 'よく使うチャットと共同作業',
    全局搜索与帮助入口: '全体検索とヘルプ',
    会话列表: '会話一覧',
    发起群聊: 'グループチャットを開始',
    全局搜索: '全体検索',
  },
  ko: {
    右侧栏设置: '오른쪽 사이드바 설정',
    键盘快捷键: '키보드 단축키',
    使用设置: '사용 설정',
    平台管理: '플랫폼 관리',
    快捷键: '단축키',
    'HDP 超级数据平台': 'HDP 슈퍼 데이터 플랫폼',
    暂无快捷键: '단축키 없음',
    全局: '전역',
    常用聊天与协作入口: '자주 사용하는 채팅 및 협업 진입점',
    全局搜索与帮助入口: '전역 검색 및 도움말',
    会话列表: '대화 목록',
    发起群聊: '그룹 채팅 시작',
    全局搜索: '전역 검색',
  },
  vi: {
    右侧栏设置: 'Cài đặt thanh bên phải',
    键盘快捷键: 'Phím tắt bàn phím',
    使用设置: 'Cài đặt sử dụng',
    平台管理: 'Quản trị nền tảng',
    快捷键: 'Phím tắt',
    'HDP 超级数据平台': 'Nền tảng dữ liệu siêu cấp HDP',
    暂无快捷键: 'Chưa có phím tắt',
    全局: 'Toàn cục',
    常用聊天与协作入口: 'Lối vào trò chuyện và cộng tác thường dùng',
    全局搜索与帮助入口: 'Tìm kiếm toàn cục và trợ giúp',
    会话列表: 'Danh sách hội thoại',
    发起群聊: 'Tạo trò chuyện nhóm',
    全局搜索: 'Tìm kiếm toàn cục',
  },
  ms: {
    右侧栏设置: 'Tetapan bar sisi kanan',
    键盘快捷键: 'Pintasan papan kekunci',
    使用设置: 'Tetapan penggunaan',
    平台管理: 'Pentadbiran platform',
    快捷键: 'Pintasan',
    'HDP 超级数据平台': 'Platform Data Super HDP',
    暂无快捷键: 'Tiada pintasan',
    全局: 'Global',
    常用聊天与协作入口: 'Pintu masuk sembang dan kerjasama biasa',
    全局搜索与帮助入口: 'Carian global dan bantuan',
    会话列表: 'Senarai perbualan',
    发起群聊: 'Mulakan sembang kumpulan',
    全局搜索: 'Carian global',
  },
};

function escapeJs(value) {
  return JSON.stringify(value).slice(1, -1);
}

function fixBrokenKo(text) {
  return text.replace(
    /^.*"请先勾选同意《用户协议》和《隐私政策》".*$/m,
    '    "请先勾选同意《用户协议》和《隐私政策》": "먼저 \\"사용자 계약\\" 및 \\"개인정보 보호정책\\"에 동의해 주세요.",',
  );
}

function hasKey(text, key) {
  return text.includes(`"${escapeJs(key)}":`);
}

function patchJs(filePath, entries, { fixKo = false } = {}) {
  let text = fs.readFileSync(filePath, 'utf8');
  let changed = false;
  if (fixKo) {
    const next = fixBrokenKo(text);
    if (next !== text) {
      text = next;
      changed = true;
    }
  }
  const missing = Object.entries(entries).filter(([key]) => !hasKey(text, key));
  if (missing.length) {
    const body = text.replace(/\n\};\s*$/, '');
    const needsComma = !/,\s*$/.test(body);
    const lines = missing.map(([key, value]) => `    "${escapeJs(key)}": "${escapeJs(value)}"`);
    text = `${body}${needsComma ? ',' : ''}\n${lines.join(',\n')},\n};\n`;
    changed = true;
  }
  if (!changed) return false;
  if (!fixKo) {
    vm.runInNewContext(text, {});
  }
  fs.writeFileSync(filePath, text);
  return true;
}

function patchPo(filePath, entries) {
  if (!fs.existsSync(filePath)) return false;
  let text = fs.readFileSync(filePath, 'utf8');
  let changed = false;
  for (const [key, value] of Object.entries(entries)) {
    if (text.includes(`msgid "${escapeJs(key)}"`)) continue;
    text += `\nmsgid "${escapeJs(key)}"\nmsgstr "${escapeJs(value)}"\n`;
    changed = true;
  }
  if (changed) fs.writeFileSync(filePath, text);
  return changed;
}

for (const [lang, entries] of Object.entries(translations)) {
  const jsPath = path.join(root, 'locale', lang, 'mdTranslation.js');
  const poPath = path.join(root, 'locale', lang, 'mdTranslation.po');
  const buildJs = path.join(root, 'build/files/staticfiles/lang', lang, 'mdTranslation.js');
  const fixKo = lang === 'ko';
  if (patchJs(jsPath, entries, { fixKo })) console.log('patched', path.relative(root, jsPath));
  if (patchPo(poPath, entries)) console.log('patched', path.relative(root, poPath));
  if (fs.existsSync(buildJs) && patchJs(buildJs, entries, { fixKo })) {
    console.log('patched', path.relative(root, buildJs));
  }
}
