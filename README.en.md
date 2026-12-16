<h1 align="center">UAP-Web</h1>

<p align="center">
  <strong>Open-Source Web Frontend for UAP (Unified Application Platform)</strong><br>
  A Super Application Platform for Manufacturing — Empowering Business Teams to Build Factory Applications Independently
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-16.8+-61DAFB.svg" alt="React">
  <img src="https://img.shields.io/badge/Webpack-5-8DD6F9.svg" alt="Webpack 5">
  <img src="https://img.shields.io/badge/Node.js-18+-339933.svg" alt="Node.js 18+">
  <img src="https://img.shields.io/badge/License-Apache--2.0-green.svg" alt="License Apache-2.0">
  <img src="https://img.shields.io/github/stars/qxerp/UAP-Web?label=GitHub%20Stars" alt="GitHub Stars">
</p>

<p align="center">
  <a href="./README.md">📖 简体中文</a> | 📖 <strong>English</strong> | <a href="./README.ja-JP.md">📖 日本語</a> | <a href="./README.ko-KR.md">📖 한국어</a> | <a href="./README.ar-SA.md">📖 العربية</a> | <a href="./README.vi-VN.md">📖 Tiếng Việt</a>
</p>

---

## Platform Overview

**UAP-Web** is the open-source web frontend of **UAP (Unified Application Platform)**, extended from Mingdao `pd-openweb` v5.2.3 and licensed under the **Apache License 2.0**.

✨✨✨ **Primary Deployment Repo (Start Here)** ✨✨✨ 👉 **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)** (Linux Docker Compose / Lite Portable / Windows Installer)

✨✨✨ **Open-Source Backend** ✨✨✨ 👉 **[qxerp/UAP-Server](https://github.com/qxerp/UAP-Server)** (Go · `AGPL-3.0-only`)

✨✨✨ **Official Website** ✨✨✨ <a href="https://www.qxerp.com" target="_blank">https://www.qxerp.com</a>

> Looking for a turnkey installation? Start with **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)**. Use this repository to study visual form/view/workflow designers and build your own no-code frontend. Give us a **Star ⭐️** if you find it useful! 🚀

---

## Architecture & Source Map

| Directory | Responsibility |
| --- | --- |
| `src/pages/widgetConfig` | Drag-and-drop form control designer, field settings, and business rules |
| `src/pages/worksheet` | Worksheet runtime and multi-dimensional views (grid, kanban, calendar, gallery, hierarchy) |
| `src/pages/workflow` | Visual workflow canvas, node configuration, and approval interactions |
| `src/pages/customPage` / `src/pages/Statistics` | Custom portal pages and analytics charts |
| `src/pages/AppHomepage` / `src/pages/AppSettings` | App launcher, app settings, role management, and app import |
| `src/pages/Admin` / `src/pages/qxerp-admin` | Organization management, third-party login config, and platform settings |
| `src/pages/chat` / `src/pages/task` / `src/pages/calendar` / `src/pages/kc` | Real-time IM, Task Center, Calendar, and Knowledge/File Drive |

---

## Development & Production Build

### Prerequisites

- Node.js 18+
- A running **[UAP-Server](https://github.com/qxerp/UAP-Server)** instance (default: `http://localhost:8881`)

### Build & Run

```bash
npm install

# Start local dev server (proxies API requests to http://localhost:8881)
npm start

# Production build (outputs static bundle to ./build/dist)
npm run release
```

---

## Ecosystem Repositories

- **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)** *(Start Here)* — One-click deployment, installers & guides (`Apache-2.0`)
- **[qxerp/UAP-Server](https://github.com/qxerp/UAP-Server)** — Open-source Go backend engine (`AGPL-3.0-only`)
- **[qxerp/UAP-Web](https://github.com/qxerp/UAP-Web)** *(this repo)* — Open-source React frontend (`Apache-2.0`)

## License & Upstream Attribution

This project is licensed under the [Apache License 2.0](./LICENSE). Copyright © 2025-2026 **Hangzhou Lanfeng Network Technology Co., Ltd. (杭州览风网络科技有限公司)**.
Please see [NOTICE](./NOTICE) and [MODIFICATIONS.md](./MODIFICATIONS.md) for upstream attribution and modification disclosures required by Apache-2.0 Section 4. Visit [https://www.qxerp.com](https://www.qxerp.com) for more information.
