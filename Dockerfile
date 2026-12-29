# syntax=docker/dockerfile:1.7

FROM node:24-slim AS base
WORKDIR /app

# 1. Shared dependency layer (reused across ALL services!)
FROM base AS deps
COPY package.json yarn.lock .yarnrc.yml ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api-gateway/package.json ./apps/api-gateway/package.json
COPY apps/booking-service/package.json ./apps/booking-service/package.json
COPY apps/embedding-service/package.json ./apps/embedding-service/package.json
COPY apps/extractor-service/package.json ./apps/extractor-service/package.json
COPY apps/notifications-service/package.json ./apps/notifications-service/package.json
COPY apps/orders-service/package.json ./apps/orders-service/package.json
COPY apps/payments-service/package.json ./apps/payments-service/package.json

RUN --mount=type=cache,id=yarn,target=/usr/local/share/.cache/yarn/v6 \
    yarn install --prefer-offline

# 2. Dev target (used by docker-compose.yml for hot-reload, 1 shared image for all 6 services)
FROM deps AS dev
COPY packages/shared ./packages/shared
COPY apps ./apps
RUN yarn workspace @repo/shared build

# 3. Production dependencies only (no eslint, jest, prettier, typescript, @nestjs/cli, etc.)
FROM base AS prod-deps
COPY package.json yarn.lock .yarnrc.yml ./
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/api-gateway/package.json ./apps/api-gateway/package.json
COPY apps/booking-service/package.json ./apps/booking-service/package.json
COPY apps/embedding-service/package.json ./apps/embedding-service/package.json
COPY apps/extractor-service/package.json ./apps/extractor-service/package.json
COPY apps/notifications-service/package.json ./apps/notifications-service/package.json
COPY apps/orders-service/package.json ./apps/orders-service/package.json
COPY apps/payments-service/package.json ./apps/payments-service/package.json

RUN --mount=type=cache,id=yarn,target=/usr/local/share/.cache/yarn/v6 \
    yarn install --production --prefer-offline --ignore-scripts

# 4. Build only @repo/shared and the target app
FROM deps AS builder
ARG APP_NAME
COPY packages/shared ./packages/shared
COPY apps/${APP_NAME} ./apps/${APP_NAME}
RUN yarn workspace @repo/shared build && yarn workspace ${APP_NAME} build

# 5. Minimal production runner image
FROM base AS runner
ARG APP_NAME
ENV NODE_ENV=production
ENV APP_NAME=${APP_NAME}

COPY --from=prod-deps /app/package.json ./package.json
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/${APP_NAME}/package.json ./apps/${APP_NAME}/package.json
COPY --from=builder /app/apps/${APP_NAME}/dist ./apps/${APP_NAME}/dist

USER node
CMD ["sh", "-c", "node apps/${APP_NAME}/dist/main"]
