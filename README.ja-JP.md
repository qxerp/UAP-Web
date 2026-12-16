<h1 align="center">UAP-Web</h1>

<p align="center">
  <strong>UAP（統合アプリケーションプラットフォーム）オープンソース Web フロントエンド</strong><br>
  製造業向けスーパーアプリケーションプラットフォーム — 現場の業務担当者が工場アプリを自ら構築
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-16.8+-61DAFB.svg" alt="React">
  <img src="https://img.shields.io/badge/Webpack-5-8DD6F9.svg" alt="Webpack 5">
  <img src="https://img.shields.io/badge/Node.js-18+-339933.svg" alt="Node.js 18+">
  <img src="https://img.shields.io/badge/License-Apache--2.0-green.svg" alt="License Apache-2.0">
  <img src="https://img.shields.io/github/stars/qxerp/UAP-Web?label=GitHub%20Stars" alt="GitHub Stars">
</p>

<p align="center">
  <a href="./README.md">📖 简体中文</a> | <a href="./README.en.md">📖 English</a> | 📖 <strong>日本語</strong> | <a href="./README.ko-KR.md">📖 한국어</a> | <a href="./README.ar-SA.md">📖 العربية</a> | <a href="./README.vi-VN.md">📖 Tiếng Việt</a>
</p>

---

## プラットフォーム概要

**UAP-Web** は **UAP（Unified Application Platform）** のオープンソース Web フロントエンドであり、Mingdao `pd-openweb` v5.2.3 をベースに拡張され **Apache License 2.0** で公開されています。

✨✨✨ **メイン導入リポジトリ（推奨）** ✨✨✨ 👉 **[qxerp/UAP-Deploy](https://github.com/qxerp/UAP-Deploy)**（Linux Docker Compose / Lite 版 / Windows インストーラー）

✨✨✨ **オープンソースバックエンド** ✨✨✨ 👉 **[qxerp/UAP-Server](https://github.com/qxerp/UAP-Server)**（Go · `AGPL-3.0-only`）

✨✨✨ **公式サイト** ✨✨✨ <a href="https://www.qxerp.com" target="_blank">https://www.qxerp.com</a>

## 開発・ビルド

```bash
npm install
npm start          # ローカル開発サーバー (http://localhost:8881 にプロキシ)
npm run release    # 本番ビルド (./build/dist)
```

## ライセンス

[Apache License 2.0](./LICENSE)。著作権：**杭州覧風網絡科技有限公司（Hangzhou Lanfeng Network Technology Co., Ltd.）**。上流プロジェクトの表記は [NOTICE](./NOTICE) および [MODIFICATIONS.md](./MODIFICATIONS.md) をご覧ください。
