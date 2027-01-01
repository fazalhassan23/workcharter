FROM node:26-alpine AS base
# Node stopped shipping corepack, which provides the pnpm version named in package.json
RUN npm install --global corepack@latest && corepack enable
WORKDIR /repo

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build
# a standalone copy of the API with production dependencies only
RUN pnpm --filter @workcharter/api deploy --prod --legacy /app

FROM node:26-alpine
ENV NODE_ENV=production
ENV WEB_ROOT=/app/web
ARG VERSION=dev
ENV APP_VERSION=$VERSION
WORKDIR /app
COPY --from=build /app /app
COPY --from=build /repo/apps/web/dist /app/web
# created here so that a new volume mounted on it belongs to the same user
RUN mkdir /app/data && chown node:node /app/data
ENV DATA_DIR=/app/data
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO /dev/null http://127.0.0.1:8080/api/v1/health || exit 1
CMD ["sh", "-c", "node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
