#!/usr/bin/env bash
# Quick look: bash studio/preview.sh "<targets>" "<shots>" out.jpg
cd "$(dirname "$0")/.." || exit 1
BL="${BLENDER:-/c/Program Files/Blender Foundation/Blender 5.3/blender.exe}"
rm -f studio/out/preview-*.png
"$BL" -b --factory-startup -P studio/render.py -- "${MODE:-stills}" $1 --preview ${2:+--shots=$2} 2>&1 | grep -E 'Error|Traceback|line [0-9]+, in' | head -12
node studio/sheet.mjs "$3" studio/out/preview-*.png
