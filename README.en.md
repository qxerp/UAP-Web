# UAP-Web

> Language / 语言：[简体中文](./README.md) | **English**

**UAP (Unified Application Platform)** — **A Super Application Platform for Manufacturing, empowering business teams to build factory applications independently.**

UAP-Web is the open-source web frontend of UAP, extended from Mingdao `pd-openweb` v5.2.3 and licensed under the **Apache License 2.0**. Official website: [https://www.qxerp.com](https://www.qxerp.com)

> **Looking for a turnkey installation?** Start with our primary deployment repository 👉 **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)** (Linux Docker Compose, Lite portable bundle, and Windows installer). Use this repository to study visual form/view/workflow designers and build your own no-code platform frontend.

## Highlights

- **Visual Factory App Builder**: Drag-and-drop form designer, multi-dimensional views (grid, kanban, calendar, gallery, hierarchy), and custom workspaces enabling business teams to build procurement, production, warehousing, and quality apps without coding.
- **Workflow Designer & Collaboration**: Visual workflow canvas, approval center, inbox notifications, tasks, calendar, and collaboration workspaces across desktop and mobile.
- **Native UAP-Server Integration**: Built to pair seamlessly with the open-source Go backend `UAP-Server` for full self-hosted data sovereignty.

## Companion Repositories

- **Primary Packaging & Deployment (Start Here)**: **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)** (`Apache-2.0`, Linux Docker Compose, Lite portable bundle, Windows installer & guides)
- **Backend Source**: **[qxerp/UAP-Server](https://github.com/qxerp/UAP-Server)** (Go, `AGPL-3.0-only`)
- **Frontend Source (this repo)**: **[qxerp/UAP-Web](https://github.com/qxerp/UAP-Web)** (React, `Apache-2.0`)

## Quick Start

### Prerequisites

- Node.js 18+
- A running `UAP-Server` instance (default: `http://localhost:8881`)

### Development & Production Build

```bash
npm install

# Start local dev server (proxies API requests to http://localhost:8881)
npm start

# Production build (outputs static bundle to ./build/dist)
npm run release
```

For production deployment with Docker, Lite portable packages, or Windows installers, see **UAP-Deploy**.

## License & Upstream Attribution

This project is licensed under the [Apache License 2.0](./LICENSE). Copyright © 2025-2026 **Hangzhou Lanfeng Network Technology Co., Ltd. (杭州览风网络科技有限公司)**.
Please see [NOTICE](./NOTICE) and [MODIFICATIONS.md](./MODIFICATIONS.md) for upstream attribution and modification disclosures required by Apache-2.0 Section 4. Visit [https://www.qxerp.com](https://www.qxerp.com) for more information.
