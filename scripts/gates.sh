#!/bin/sh
# The repository's gate, run before every pull request: the library formatted, built and
# typechecked. The specs run with `pnpm test`.
set -eu
cd "$(dirname "$0")/.."

pnpm format:check
pnpm build
pnpm typecheck
echo "Gates: GREEN"
