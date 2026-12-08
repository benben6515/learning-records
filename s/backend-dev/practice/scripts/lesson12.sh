SID="3f63b1a640de5c2b36ff286c1481ce47751a00471d5134d21ef7ea5586b566be"
LOC=$(curl -s -i -X POST -b "sid=$SID" http://localhost:3322/exports | grep -i '^location:' | tr -d '\r' | awk '{print $2}')
JOB="http://localhost:3322$LOC"
PID=$(lsof -ti :3322 -sTCP:LISTEN)
echo "target: $JOB  pid: $PID"
n=0
until curl -s -b "sid=$SID" "$JOB" | grep -q '"status":"running"' || [ $n -gt 50 ]; do
  sleep 0.1
  n=$((n + 1))
done
kill -TERM $PID
echo "TERM sent while running"
