#!/usr/bin/env bash

set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repo_root"

required_files=(
  "README.md"
  "CONTRIBUTING.md"
  "SECURITY.md"
  "LICENSE"
  ".gitignore"
  ".gitattributes"
  ".editorconfig"
)

for file in "${required_files[@]}"; do
  if [[ ! -f "$file" ]]; then
    echo "Missing required repository file: $file" >&2
    exit 1
  fi
done

mapfile -t forbidden_files < <(
  find . \
    -path './.git' -prune -o \
    -type f \
    \( \
      -name '.env' -o \
      -name '.env.local' -o \
      -name '.env.development.local' -o \
      -name '.env.production.local' -o \
      -name '.env.test' -o \
      -name '.env.test.local' -o \
      -path '*/private/*' -o \
      -path '*/bin/proteus*' -o \
      -name 'nova-cloud.exe' -o \
      -name 'nova-task-engine.exe' -o \
      -name '*.pfx' -o \
      -name '*.p12' -o \
      -path '*/build/config.gypi' \
    \) \
    -print | sort
)

if (( ${#forbidden_files[@]} > 0 )); then
  echo "Forbidden public-repo files detected:" >&2
  printf '  %s\n' "${forbidden_files[@]}" >&2
  exit 1
fi

echo "Public repo verification passed."
