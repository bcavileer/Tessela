#!/bin/sh
# Download prebuilt Mathlib files for every Mathlib module this project
# imports, so `lake build` does not compile Mathlib from source.
set -eu
cd "$(dirname "$0")"

modules=$(grep -rhoE '^(public +)?(meta +)?import +Mathlib(\.[A-Za-z0-9_]+)*' \
  --include='*.lean' --exclude-dir=.lake . | awk '{print $NF}' | sort -u)

# With no arguments the cache tool downloads all of Mathlib.
if [ -z "$modules" ]; then
  echo "No Mathlib imports found; nothing to download."
  exit 0
fi

echo "Downloading prebuilt Mathlib for:" $modules
# shellcheck disable=SC2086
lake exe cache get $modules
