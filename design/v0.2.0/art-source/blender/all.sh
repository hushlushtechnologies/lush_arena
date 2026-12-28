# all.sh <name…>: paints the pictures of the light models and packs them for the website, one after the other (3 to 10 minutes each)
declare -A ID=([rayan]=raiden [nova]=nova [blaze]=blaze [pixel]=pixel [nitro]=nitro)
for n in "$@"; do bash bl.sh ${n}_low.blend bake.py $n 2048 | grep -v "Info: Bak" > r/bake-$n.log 2>&1; tail -1 r/bake-$n.log; bash bl.sh ${n}_bake.blend export.py $n ${ID[$n]} 2>&1 | grep -E "packed|triangles|Error|line [0-9]"; done; echo all done
