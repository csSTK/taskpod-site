# taskpod-site

The landing page for [Taskpod](https://github.com/csSTK/taskpod), live at https://taskpod.bethge.dev.
A static site with no build step, served by nginx from a container.

```
site/               what gets deployed
  index.html
  og.png            share image (rendered from tools/og.html)
  assets/site.css   styles, with the @font-face rules at the top
  assets/site.js    copy buttons and the playground simulation
  assets/fonts/     self-hosted latin woff2 files (SIL Open Font License)
tools/check.sh      runs the playground headlessly and takes screenshots
designs/            the five first drafts (A–E); not deployed
```

## Preview

```bash
python3 -m http.server -d site 8080
```

## Check

```bash
tools/check.sh          # needs chromium; set CHROME=... for another binary
```

It queues all five sample tickets, answers the wavework questions, and checks that each ticket
ends in its expected state. Screenshots land in `shots/` (ignored by git).

## Deploy

Every push to `main` builds `ghcr.io/csstk/taskpod-site` (`latest` and the commit SHA, amd64 and
arm64) with `.github/workflows/docker.yaml`. The image is public.

```bash
docker compose pull && docker compose up -d     # serves on port 5181
```

Point the reverse proxy for `taskpod.bethge.dev` at that port. The container runs nginx as a
non-root user on 8080 with a read-only filesystem; `/healthz` returns `ok`. To build locally
instead of pulling: `docker compose up -d --build`.

## Updating

- New Taskpod release: replace `0.1.10` in `site/index.html`.
- The playground's tickets and their paths are the `T` array in `site/assets/site.js`. State names
  match `TaskStatus` in the orchestrator.
- Share image: edit `tools/og.html`, then
  `chromium --headless --window-size=1200,630 --screenshot=site/og.png tools/og.html`.
