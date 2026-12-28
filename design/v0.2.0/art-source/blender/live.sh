# live.sh <name>: detailed figure in a relaxed pose -> light model -> movements. Then: bash all.sh <name>
set -e; n=$1; export LIVE=1; if [ $n = rayan ]; then [ -f rayan1_live.blend ] || bash bl.sh slim.blend rayan.py; bash bl.sh rayan1_live.blend rayan2.py; else bash bl.sh slim.blend $n.py; fi; unset LIVE; bash bl.sh ${n}2_live.blend live.py $n; bash bl.sh ${n}_low.blend clips.py $n
