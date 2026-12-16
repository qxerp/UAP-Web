<h1 align="center">UAP-Web</h1>

<p align="center">
  <strong>UAP（统一应用平台 / Unified Application Platform）开源 Web 前端</strong><br>
  面向制造业的超级应用平台，业务人员自主搭建工厂应用
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-16.8+-61DAFB.svg" alt="React">
  <img src="https://img.shields.io/badge/Webpack-5-8DD6F9.svg" alt="Webpack 5">
  <img src="https://img.shields.io/badge/Node.js-18+-339933.svg" alt="Node.js 18+">
  <img src="https://img.shields.io/badge/License-Apache--2.0-green.svg" alt="License Apache-2.0">
  <img src="https://img.shields.io/github/stars/qxerp/UAP-Web?label=GitHub%20Stars" alt="GitHub Stars">
</p>

<p align="center">
  📖 <strong>简体中文</strong> | <a href="./README.en.md">📖 English</a> | <a href="./README.ja-JP.md">📖 日本語</a> | <a href="./README.ko-KR.md">📖 한국어</a> | <a href="./README.ar-SA.md">📖 العربية</a> | <a href="./README.vi-VN.md">📖 Tiếng Việt</a>
</p>

---

## 平台概述

**UAP-Web** 是 **UAP（统一应用平台）** 的开源 Web 前端，基于明道云 `pd-openweb` 5.2.3 分支扩展，采用 **Apache License 2.0** 协议发布。

✨✨✨ **主推一键部署仓库** ✨✨✨ 👉 **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)**（Linux Docker Compose / 简化单机版 / Windows 安装包）

✨✨✨ **配套开源后端** ✨✨✨ 👉 **[qxerp/UAP-Server](https://github.com/qxerp/UAP-Server)**（Go · `AGPL-3.0-only`）

✨✨✨ **官方网站** ✨✨✨ <a href="https://www.qxerp.com" target="_blank">https://www.qxerp.com</a>

> 想快速一键安装体验，请优先前往 **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)**；如果您希望深入学习可视化表单/视图/流程设计器并构建自有零代码平台，欢迎研究和定制本仓库！点个 **Star ⭐️** 支持我们！🚀

---

## 核心模块与源码导航

| 目录 | 职责说明 |
| --- | --- |
| `src/pages/widgetConfig` | 拖拽式表单控件设计器、字段属性与业务规则配置 |
| `src/pages/worksheet` | 工作表运行态与多维视图（表格、看板、日历、画廊、层级、记录详情） |
| `src/pages/workflow` | 可视化工作流画布、节点配置与审批流转交互 |
| `src/pages/customPage` / `src/pages/Statistics` | 自定义门户页面与统计分析图表 |
| `src/pages/AppHomepage` / `src/pages/AppSettings` | 应用首页、应用设置、角色权限与应用导入 |
| `src/pages/Admin` / `src/pages/qxerp-admin` | 组织架构管理、三方登录配置与平台系统设置 |
| `src/pages/chat` / `src/pages/task` / `src/pages/calendar` / `src/pages/kc` | 即时消息、任务中心、日程与知识文件库 |

---

## 本地开发与构建

### 前置条件

- Node.js 18+
- 已启动 **[UAP-Server](https://github.com/qxerp/UAP-Server)**（默认监听 `http://localhost:8881`）

### 启动与打包

```bash
npm install

# 启动本地开发服务（代理到 http://localhost:8881）
npm start

# 生产构建（输出至 ./build/dist）
npm run release
```

---

## 开源生态仓库

- **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)**（主推入口）— 一键部署、离线/桌面安装包与完整安装向导（`Apache-2.0`）
- **[qxerp/UAP-Server](https://github.com/qxerp/UAP-Server)** — 开源 Go 服务端核心源码（`AGPL-3.0-only`）
- **[qxerp/UAP-Web](https://github.com/qxerp/UAP-Web)**（本仓库）— 开源 React 前端核心源码（`Apache-2.0`）

## 开源协议与上游致谢

本项目采用 [Apache License 2.0](./LICENSE) 许可协议，版权归 **杭州览风网络科技有限公司** 所有。
上游版权与修改声明见 [NOTICE](./NOTICE) 与 [MODIFICATIONS.md](./MODIFICATIONS.md)。更多产品信息请访问 [https://www.qxerp.com](https://www.qxerp.com)。
