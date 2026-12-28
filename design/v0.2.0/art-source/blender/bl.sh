#!/bin/bash
# bl.sh <blend|-> <script> [args…]   runs Blender without a window and hides its chatter
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; f=$1; s=$2; shift 2; if [ "$f" = "-" ]; then "$B" -b --factory-startup --python-exit-code 1 --python $s -- "$@"; else "$B" -b "$f" --python-exit-code 1 --python $s -- "$@"; fi 2>&1 | grep --line-buffered -v -E "anim.driver|^$|Read blend|Fra:|Saved:|Time:|render  |cycles  |Blender quit|Rendering|Sample" 
