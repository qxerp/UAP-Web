FROM nginx:alpine3.18
COPY ./docker/builder.locations.conf /etc/nginx/builder.locations.inc
COPY ./docker/upload.locations.conf /etc/nginx/upload.locations.inc
COPY ./docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY ./docker/ssl/ /etc/nginx/ssl/
COPY ./docker/rewrite.setting /etc/nginx/conf.d/
COPY ./docker/portal.rewrite.setting /etc/nginx/conf.d/
COPY ./docker/nocode.rewrite.setting /etc/nginx/conf.d/
COPY ./build/files/ /usr/share/nginx/html/
COPY ./build/dist/ /usr/share/nginx/html/dist/
COPY ./build/pdf/ /usr/share/nginx/html/pdf/
RUN rm /usr/share/nginx/html/dist/single/manifest.json
RUN rm /usr/share/nginx/html/dist/manifest.json

EXPOSE 80
