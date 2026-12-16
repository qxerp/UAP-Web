const assert = require('assert');
const fs = require('fs');
const path = require('path');

const departmentSource = fs.readFileSync(
  path.resolve(__dirname, '../src/ming-ui/functions/dialogSelectDept/index.js'),
  'utf8',
);
const userSource = fs.readFileSync(
  path.resolve(__dirname, '../src/ming-ui/functions/dialogSelectUser/index.js'),
  'utf8',
);

assert(
  departmentSource.includes(
    'const isAdmin = fromAdmin && projectId && checkPermission(projectId, PERMISSION_ENUM.MEMBER_MANAGE);',
  ),
  '普通群组部门选择器必须先判断 fromAdmin，不能误触发管理员权限和 versionApi 调用',
);
assert(
  userSource.includes(
    'fromAdmin &&\n        projectId &&\n        !_.get(window, \'isPublicApp\') &&\n        checkPermission(projectId, PERMISSION_ENUM.MEMBER_MANAGE)',
  ),
  '普通成员选择器也必须先判断 fromAdmin，不能误触发管理员权限和 versionApi 调用',
);

console.log('dialog select department permission guard regression passed');
