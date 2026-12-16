# UAP-Web

> 语言 / Language：**简体中文** | [English](./README.en.md)

**UAP（统一应用平台 / Unified Application Platform）** — **面向制造业的超级应用平台，业务人员自主搭建工厂应用。**

UAP-Web 是 UAP 无代码平台的开源 Web 前端，基于明道云 `pd-openweb` 5.2.3 分支扩展，采用 **Apache License 2.0** 协议发布。官网：[https://www.qxerp.com](https://www.qxerp.com)

> **想快速一键部署体验完整平台？** 请优先前往主推部署仓库 👉 **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)**（支持 Linux Docker Compose、简化单机便携版与 Windows 安装包）。本仓库面向希望深入学习可视化表单/视图/流程设计器并构建自有零代码平台的前端开发者。

## 核心特性

- **可视化工厂应用搭建**：支持业务人员通过拖拽式表单设计器、多维视图（表格/看板/日历/画廊/层级等）与自定义工作台自主构建采购、生产、仓储、质量等业务应用。
- **流程编排与移动协同**：提供可视化工作流画布、审批中心、消息通知、任务与协作模块，支持 PC 与移动端协同办公。
- **开箱对接 UAP-Server**：原生适配 Go 开源后端 `UAP-Server`，数据完全私有化掌控，无外部供应商锁定。

## 配套开源仓库

- **主推安装与部署入口**：**[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)**（`Apache-2.0`，提供 Linux Docker Compose、简化单机版与 Windows 安装包及完整安装向导）
- **后端核心源码**：**[qxerp/UAP-Server](https://github.com/qxerp/UAP-Server)**（Go，`AGPL-3.0-only`）
- **前端核心源码（本仓库）**：**[qxerp/UAP-Web](https://github.com/qxerp/UAP-Web)**（React，`Apache-2.0`）

## 快速开始

### 前置条件

- Node.js 18+
- 已启动 `UAP-Server`（默认监听 `http://localhost:8881`）

### 本地开发与构建

```bash
npm install

# 启动本地开发服务（代理到 http://localhost:8881）
npm start

# 生产构建（输出至 ./build/dist）
npm run release
```

如需生产环境一键部署，请直接使用 **UAP-Deploy**。

## 开源协议与上游致谢

本项目采用 [Apache License 2.0](./LICENSE) 许可协议，版权归 **杭州览风网络科技有限公司** 所有。
上游版权与修改声明见 [NOTICE](./NOTICE) 与 [MODIFICATIONS.md](./MODIFICATIONS.md)。更多产品信息请访问 [https://www.qxerp.com](https://www.qxerp.com)。
