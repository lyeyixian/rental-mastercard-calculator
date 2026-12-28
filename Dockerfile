# The Playwright base image pins Node, Chromium and its system libraries
# together. Its tag must match the playwright version in pnpm-lock.yaml, or
# the library looks for a browser build the image doesn't have.
ARG PLAYWRIGHT_VERSION=1.61.1
ARG PNPM_VERSION=12.10.1

FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble AS build
ARG PNPM_VERSION
RUN npm install -g pnpm@${PNPM_VERSION}
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN pnpm run build \
 && pnpm prune --prod \
 && rm -rf node_modules/@types

FROM mcr.microsoft.com/playwright:v${PLAYWRIGHT_VERSION}-noble
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# State and secrets come from a volume here (ADR-0011). Docker gives a new
# volume the owner of this directory, so it must exist and belong to pwuser.
RUN mkdir /data && chown pwuser:pwuser /data
ENV RENTAL_LOCAL_DIR=/data \
    NODE_ENV=production
USER pwuser
