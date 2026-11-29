#!/usr/bin/env bash
# Development aid: builds, serves on port 3100, records a style snapshot, stops the server.
# usage: bash scripts/dev/snap.sh <out.json>
set -u
npx next build > /tmp/build.log 2>&1 || { tail -30 /tmp/build.log; exit 1; }
(npx next start -p 3100 > /tmp/start.log 2>&1 &)
for _ in $(seq 1 40); do curl -s -o /dev/null http://localhost:3100 && break; sleep 1; done
node scripts/dev/style-snapshot.mjs http://localhost:3100 "$1" > /tmp/snap.log 2>&1
tail -1 /tmp/snap.log
npx kill-port 3100 > /dev/null 2>&1
