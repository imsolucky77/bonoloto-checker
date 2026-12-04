#!/bin/sh
# Patrick Hand (SIL OFL 1.1) is not kept in git: fetch it into fonts/ (google/fonts pinned to one commit).
set -e
D=$(cd "$(dirname "$0")/.." && pwd)/fonts; mkdir -p "$D"
[ -s "$D/PatrickHand-Regular.ttf" ] || curl -fsSL -o "$D/PatrickHand-Regular.ttf" https://raw.githubusercontent.com/google/fonts/86aced91de05cd4f96a06838124cca45be337b2b/ofl/patrickhand/PatrickHand-Regular.ttf
