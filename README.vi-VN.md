<h1 align="center">UAP-Web</h1>

<p align="center">
  <strong>Frontend Web mã nguồn mở cho UAP (Nền tảng Ứng dụng Hợp nhất)</strong><br>
  Siêu nền tảng ứng dụng cho ngành sản xuất — Đội ngũ nghiệp vụ tự xây dựng ứng dụng nhà máy
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-16.8+-61DAFB.svg" alt="React">
  <img src="https://img.shields.io/badge/Webpack-5-8DD6F9.svg" alt="Webpack 5">
  <img src="https://img.shields.io/badge/Node.js-18+-339933.svg" alt="Node.js 18+">
  <img src="https://img.shields.io/badge/License-Apache--2.0-green.svg" alt="License Apache-2.0">
  <img src="https://img.shields.io/github/stars/qxerp/UAP-Web?label=GitHub%20Stars" alt="GitHub Stars">
</p>

<p align="center">
  <a href="./README.md">📖 简体中文</a> | <a href="./README.en.md">📖 English</a> | <a href="./README.ja-JP.md">📖 日本語</a> | <a href="./README.ko-KR.md">📖 한국어</a> | <a href="./README.ar-SA.md">📖 العربية</a> | 📖 <strong>Tiếng Việt</strong>
</p>

---

## Tổng quan

**UAP-Web** là giao diện web mã nguồn mở của **UAP (Unified Application Platform)**, phát triển mở rộng từ Mingdao `pd-openweb` v5.2.3 và phát hành theo giấy phép **Apache License 2.0**.

✨✨✨ **Kho triển khai chính (Khuyên dùng)** ✨✨✨ 👉 **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)** (Linux Docker Compose / Lite / Windows Installer)

✨✨✨ **Backend mã nguồn mở** ✨✨✨ 👉 **[qxerp/UAP-Server](https://github.com/qxerp/UAP-Server)** (Go · `AGPL-3.0-only`)

✨✨✨ **Trang chủ chính thức** ✨✨✨ <a href="https://www.qxerp.com" target="_blank">https://www.qxerp.com</a>

## Phát triển & Build

```bash
npm install
npm start          # Khởi chạy máy chủ phát triển cục bộ (proxy tới http://localhost:8881)
npm run release    # Build bản production (./build/dist)
```

## Giấy phép

Phát hành theo [Apache License 2.0](./LICENSE). Bản quyền © 2025-2026 **Hangzhou Lanfeng Network Technology Co., Ltd. (杭州览风网络科技有限公司)**. Xem [NOTICE](./NOTICE) và [MODIFICATIONS.md](./MODIFICATIONS.md).
