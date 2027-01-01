# syntax=docker/dockerfile:1
FROM node:24-trixie-slim@sha256:dba4ec110a0d6a2f5c030319586a231e634325e344b80577e25f9cbf303aa6f7 AS node-base

FROM node-base AS workspace
RUN npm install --global pnpm@11.25.0
WORKDIR /workspace
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY examples/blog/package.json examples/blog/
COPY examples/editor/package.json examples/editor/
COPY packages/adapter-fs/package.json packages/adapter-fs/
COPY packages/blog/package.json packages/blog/
COPY packages/document/package.json packages/document/
COPY packages/editor-ports/package.json packages/editor-ports/
COPY packages/editor-react/package.json packages/editor-react/
COPY packages/lexical/package.json packages/lexical/
COPY packages/render/package.json packages/render/
COPY packages/theme/package.json packages/theme/

FROM workspace AS build
RUN --mount=type=cache,target=/root/.local/share/pnpm/store/v11 \
    pnpm --filter @lexical-tufte/blog-example... install --frozen-lockfile
COPY tsconfig.base.json ./
COPY packages/ packages/
COPY examples/blog/ examples/blog/
COPY fixtures/tufte/inventory.json fixtures/tufte/
COPY fixtures/tufte/upstream/ fixtures/tufte/upstream/
COPY scripts/ scripts/
RUN node scripts/sync-upstream-visual-assets.mjs && pnpm --filter @lexical-tufte/blog-example... build
RUN set -eu; \
    for name in adapter-fs blog document editor-ports render theme; do \
      mkdir -p "/artifacts/packages/$name"; \
      cp -a "packages/$name/dist" "/artifacts/packages/$name/"; \
    done

FROM workspace AS runtime-dependencies
RUN --mount=type=cache,target=/root/.local/share/pnpm/store/v11 \
    pnpm --filter-prod @lexical-tufte/blog-example... install --prod --frozen-lockfile

FROM node-base AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    TUFTE_BLOG_HOST=0.0.0.0 \
    TUFTE_BLOG_PORT=5192 \
    TUFTE_BLOG_ORIGIN=http://127.0.0.1:5192 \
    TUFTE_BLOG_DATA=/var/lib/tufte \
    TUFTE_BLOG_ADMIN_TOKEN_FILE=/run/secrets/admin_token
COPY --from=runtime-dependencies /workspace/ /app/
COPY --from=build /artifacts/ /app/
COPY --from=build /workspace/examples/blog/dist/ examples/blog/dist/
COPY examples/blog/commons.mjs examples/blog/server.mjs examples/blog/export.mjs examples/blog/healthcheck.mjs examples/blog/
COPY LICENSE THIRD_PARTY_NOTICES.md /app/
COPY licenses/ /app/licenses/
RUN apt-get -o APT::Update::Error-Mode=any update && \
    apt-get install \
      -y --no-install-recommends --only-upgrade \
      libc-bin=2.41-12+deb13u6 libc6=2.41-12+deb13u6 libzstd1=1.5.7+dfsg-1+deb13u1 \
      login.defs=1:4.17.5-0+deb13u1 passwd=1:4.17.5-0+deb13u1 && \
    rm -rf /var/lib/apt/lists/* /usr/local/lib/node_modules /opt/yarn* && \
    rm -f /usr/local/bin/corepack /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/yarn /usr/local/bin/yarnpkg && \
    install -d -o node -g node -m 0750 /var/lib/tufte
USER node
RUN node --input-type=module -e "await import('./examples/blog/server.mjs')"
EXPOSE 5192
HEALTHCHECK --interval=10s --timeout=4s --start-period=10s --retries=3 \
  CMD ["node", "examples/blog/healthcheck.mjs"]
CMD ["node", "examples/blog/server.mjs"]
