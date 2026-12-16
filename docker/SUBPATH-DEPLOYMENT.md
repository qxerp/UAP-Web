# 前端子路径部署

同一份 Web 构建支持根路径、`/nocode/` 和 `/x-nocode/`。HTML 在加载入口资源前根据浏览器地址设置
`window.subPath`，本地 JS、CSS、Webpack 异步资源及静态语言文件使用相应前缀。绝对 CDN 地址保持不变。

集成宿主（nginx1）推荐保留外部前缀转发给零代码 Nginx（nginx2）：

```nginx
location ^~ /x-nocode/ {
    proxy_pass http://nginx2:30002/x-nocode/;
    proxy_set_header Host $http_host;
    proxy_set_header X-Forwarded-Host $http_host;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

nginx2 会在内部复用 `/nocode/` 的资源和 API 路由；保留外部前缀可让其移动端跳转继续使用
`/x-nocode/`。如果 nginx1 把 URI 改写为 `/nocode/`，浏览器资源仍按自身地址加载，但 nginx2
生成的跳转地址可能使用 `/nocode/`。不必把宿主的整个 `/dist/` 或 `/staticfiles/` 路由交给零代码。

supOS 网关可把 `qxerp-supos.locations.conf` 放进外层 Nginx 的 `server` 块。使用
部署现有的企信 upstream，并替换原有的同名 `location`。此配置同时转发带前缀的
`staticfiles`、`dist`、文件、API 和 WebSocket。旧版页面仍请求根路径资源时，可按需
合并 `qxerp-supos-legacy-assets.locations.conf` 中尚未被 supOS 占用的路径。

本功能需要重新生成前端 HTML 和构建更新后的前端代码，并使用更新后的 Nginx 配置。
