#!/bin/sh
# Static checks for Flappy Kiro. Run from the repo root. Exits non-zero on failure.
fail=0

echo "== node --check app/*.js"
for f in app/*.js; do
  [ -e "$f" ] || { echo "no JS files in app/"; fail=1; break; }
  if node --check "$f"; then echo "ok   $f"; else echo "FAIL $f"; fail=1; fi
done

echo "== node --test"
if [ -d tests ]; then
  node --test || fail=1
else
  echo "tests/ not found, skipping"
fi

echo "== JSON validity of .kiro/hooks/*.json"
for f in .kiro/hooks/*.json; do
  [ -e "$f" ] || { echo ".kiro/hooks/*.json not found, skipping"; break; }
  if python3 -m json.tool "$f" >/dev/null; then echo "ok   $f"; else echo "FAIL $f"; fail=1; fi
done

echo "== asset paths referenced in app/*.js and app/index.html"
refs=$(grep -ohE "assets/[A-Za-z0-9_./-]+" app/*.js app/index.html 2>/dev/null | sort -u)
for r in $refs; do
  if [ -f "app/$r" ]; then echo "ok   app/$r"; else echo "FAIL missing app/$r"; fail=1; fi
done

if [ "$fail" -eq 0 ]; then echo "RESULT: all checks passed"; else echo "RESULT: failures found"; fi
exit "$fail"
