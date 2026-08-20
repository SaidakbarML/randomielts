# Static site — nothing to build, nothing to compile.
FROM nginx:alpine
COPY . /usr/share/nginx/html
RUN rm -f /usr/share/nginx/html/Dockerfile \
          /usr/share/nginx/html/Caddyfile \
          /usr/share/nginx/html/README.md
EXPOSE 80
