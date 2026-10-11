# Run from a container image, with deployed state and secrets outside the repo

Supersedes [ADR-0005](./0005-state-and-secrets-in-repo.md) for deployed runs.

On the home server, the systemd units `cd` into the git checkout and run `ts-node` on the source through nvm (ADR-0010). Any `git pull` or half-finished edit there goes live at the next 19:00. The Node version follows nvm's `lts/*` alias wherever it moves. And `local/state.json` and `local/.env` sit inside a working tree that people edit, pull and sometimes delete. The server is being run like production (LIFE-70), and that last point stops the checkout from going away.

The app now ships as a container image. It is built on the official Playwright image, so Node, Chromium and Chromium's system libraries are pinned together by one tag. TypeScript compiles at build time, and the final image holds only `dist/` and the production dependencies. `docker compose run --rm fetch` and `docker compose run --rm notify` each do one run and exit. The fetch runs under `xvfb-run` inside the container, so Chromium stays headed, as ADR-0002 requires.

State and secrets come from a directory set by `RENTAL_LOCAL_DIR`. The image sets it to `/data`, and compose mounts a host directory there. On the server that directory is `~/srv/rental`, following the same `~/srv/<app>` layout Actual Budget already uses. When `RENTAL_LOCAL_DIR` is unset, the code falls back to the repo's `local/`, so `pnpm start` and `pnpm run notify` on a laptop work as before.

## Considered Options

- **Keep running from the checkout and pin Node with `.nvmrc`.** Rejected. It fixes the version drift and nothing else. Edits still go live on the next firing, and state still lives in the working tree.
- **Install Chromium into a slim Node image.** Rejected. That means tracking Chromium's system packages by hand. The Playwright image tag already matches the library version in the lockfile.
- **Run headless in the container.** Rejected for the same reasons as ADR-0002. Xvfb is already in the Playwright image, so staying headed costs nothing.
- **State on a named Docker volume.** Rejected for now. A plain host directory is easier to back up, inspect and copy into a later k8s volume (ENG-138).
- **Playwright image, host directory mounted at `/data`.** Chosen.

## Evidence

On 2026-10-11, the image was built on a MacBook (arm64, Docker 29.8.2), from Playwright 1.61.1 and Node 24.17.0. It was then run against a scratch state directory.

- `docker compose run --rm fetch` fetched 0.3145169 for 2026-10-01 in a few seconds. The server had fetched exactly that rate from the checkout on 2026-10-03, so Akamai treated containerised Chromium on Xvfb the same way it treats the host.
- A second fetch logged `Rate for 2026-10 already cached` and exited 0.
- `docker compose run --rm notify` and `pnpm run notify`, pointed at the same state, both logged `Nothing to send today.` With `NOTIFY_TEST_DATE=2026-10-15` and a fake token, both decided `Sending rent reminder for 2026-10` and failed identically with Telegram's 401.

The server is x86_64, so it runs the amd64 variant of the same image. Its first live fetch from a container is the first real test of that variant.

## Consequences

- The image tag must match the `playwright` version in `pnpm-lock.yaml`. A Renovate or manual bump has to change both, or Chromium fails to launch.
- Compose runs the container as `1000:1000` by default, the server user, so files it writes in the mounted directory stay owned by that user. `RENTAL_UID` and `RENTAL_GID` override it, which a Mac with a different uid needs. `HOME` is `/tmp`, because that uid has no home directory in the image.
- The container's `TZ` is Asia/Kuala_Lumpur, matching the server. Date logic uses local time, so a container on UTC would fetch for the wrong month around midnight on the 1st.
- `local/` stays gitignored and keeps working for laptop runs. Only deployed runs move out.
- Switching the live timers over is ENG-120. Until then the server still runs from the checkout as ADR-0010 describes.
