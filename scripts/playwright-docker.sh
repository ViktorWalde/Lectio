#!/usr/bin/env bash
# Roda o Playwright dentro da imagem oficial, na mesma versão do @playwright/test do projeto.
# Mesma imagem localmente e na CI => mesmos pixels nos testes visuais.
#
#   scripts/playwright-docker.sh --project=visual-desktop --project=visual-mobile
#   scripts/playwright-docker.sh --project=visual-desktop --update-snapshots
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(node -p "require('@playwright/test/package.json').version")
image="mcr.microsoft.com/playwright:v${version}-noble"

tty_flag=()
[ -t 1 ] && tty_flag=(-t)

exec docker run --rm --init --ipc=host "${tty_flag[@]}" \
  --user "$(id -u):$(id -g)" -e HOME=/tmp -e CI \
  -v "$PWD:/work" -w /work \
  "$image" npx playwright test "$@"
