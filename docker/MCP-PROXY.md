# MCP public reverse proxy

For host Nginx -> qxerp-web (published port 8888) -> Go API deployments:

Ubuntu installer packages now provide `.env` `QXERP_PUBLIC_URL` and
`./qxerp-enterprise.sh configure-public`. Prefer its generated
`config/host-public.locations.conf` for all MCP/OAuth and IM locations, using
the configured `QXERP_WEB_PORT`. The static snippet below remains suitable for
adding discovery only to existing hosts. Do not include both for the same path.

1. Keep the existing host `/` proxy to qxerp-web. It forwards `/mcp` and `/oauth/`.
2. Include `host-mcp-discovery.locations.conf` **inside the public HTTPS server**.
   Adjust port 8888 only if the web container uses another published port.
   This is a host-only snippet, not part of the web container image.
3. Keep any ACME `/.well-known/acme-challenge/` handling unchanged. A generic
   regex `location ~ /.well-known` must not intercept OAuth discovery.
4. Run `nginx -t` before `nginx -s reload`. Back up the original host config first.

The container already forwards `/.well-known/`, `/oauth/` and `/mcp` in
`host-go.locations.conf` (installed as the appropriate Go locations include by
the deployment image). No frontend JavaScript rebuild is needed for this fix.

Read-only verification:

```sh
sh docker/tests/check_mcp_discovery.sh https://nocode.qxerp.com
```

All three discovery endpoints must return JSON with HTTP 200. Metadata must
advertise the public HTTPS issuer, resource and OAuth URLs, not localhost or
container hostnames. Unauthenticated `/mcp` must remain HTTP 401 with a Bearer
challenge. Do not disable authentication to make a smoke test pass.

This smoke test does not complete OAuth login or authenticated `tools/list`.

FCW fix: 2026-11-16, `/etc/nginx/conf.d/redirect_qxerp.conf` in the
`nocode.qxerp.com` HTTPS server. Only host Nginx is reloaded; qxerp-web, Go API,
other containers, configuration credentials and business data are untouched.
