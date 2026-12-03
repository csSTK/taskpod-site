# taskpod-site

The landing page for [Taskpod](https://github.com/csSTK/taskpod): a static site, with no build step.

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

## Updating

- New Taskpod release: replace `0.1.10` in `site/index.html`.
- The playground's tickets and their paths are the `T` array in `site/assets/site.js`. State names
  match `TaskStatus` in the orchestrator.
- Share image: edit `tools/og.html`, then
  `chromium --headless --window-size=1200,630 --screenshot=site/og.png tools/og.html`.
