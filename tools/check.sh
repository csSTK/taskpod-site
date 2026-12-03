#!/usr/bin/env bash
# Runs the playground simulation headlessly with all five tickets queued and the
# questions answered, then checks that each ticket took its expected path.
# Also writes desktop and phone screenshots to shots/. Needs chromium.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME=${CHROME:-chromium}
mkdir -p shots
t=site/_selftest.html
trap 'rm -f "$t"' EXIT
sed 's#<script src="assets/site.js"></script>#&<script src="../tools/selftest.js"></script>#' site/index.html > "$t"
got=$(timeout 120 "$CHROME" --headless --no-sandbox --disable-gpu --virtual-time-budget=65000 --dump-dom "file://$PWD/$t" 2>/dev/null | grep -o '<title>[^<]*</title>')
echo "$got"
want='SHOP-412done · PR #318|SHOP-415done · PR #321|SHOP-418done · PR #320|SHOP-421done · PR #319|SHOP-424failed'
[[ "$got" == "<title>$want</title>" ]] && echo "simulation: ok" || { echo "simulation: unexpected result"; exit 1; }
for w in 1360x1000 390x900; do
  timeout 60 "$CHROME" --headless --no-sandbox --disable-gpu --hide-scrollbars --window-size=${w/x/,} --virtual-time-budget=3000 \
    --screenshot="$PWD/shots/site-$w.png" "file://$PWD/site/index.html" >/dev/null 2>&1
done
echo "screenshots: shots/site-1360x1000.png shots/site-390x900.png"
