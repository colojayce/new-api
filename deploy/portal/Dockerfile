FROM oven/bun:1.4.4-alpine AS build
ARG NPM_REGISTRY=https://registry.npmjs.org
ENV BUN_CONFIG_REGISTRY=$NPM_REGISTRY
WORKDIR /src/web
COPY web/package.json web/bun.lock ./
RUN bun install --frozen-lockfile
COPY web/portal/package.json web/portal/bun.lock ./portal/
RUN cd portal && bun install --frozen-lockfile
COPY web ./
ARG PORTAL_SOURCE_URL=
ARG PORTAL_API_URL=
RUN VITE_PORTAL_SOURCE_URL="$PORTAL_SOURCE_URL" VITE_PORTAL_API_URL="$PORTAL_API_URL" bunx rsbuild build -c rsbuild.portal.config.ts

FROM nginx:1.29-alpine
COPY deploy/portal/nginx/nginx.conf deploy/portal/nginx/portal-api.map /etc/nginx/
COPY deploy/portal/nginx/snippets /etc/nginx/snippets
COPY --from=build /src/web/build/portal /usr/share/nginx/html
COPY LICENSE NOTICE THIRD-PARTY-LICENSES.md /licenses/
COPY --from=build /src/web/portal/node_modules/@fontsource-variable/manrope/LICENSE /licenses/fonts/manrope.txt
COPY --from=build /src/web/portal/node_modules/@fontsource-variable/noto-sans-sc/LICENSE /licenses/fonts/noto-sans-sc.txt
RUN nginx -t
EXPOSE 8080 8081 8082 8083
