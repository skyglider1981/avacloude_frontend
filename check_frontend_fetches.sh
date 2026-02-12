#!/bin/bash
#
# ƒ»¿√ÕŒ—“» ¿ ¬—≈’ FETCH ¬ ‘–ŒÕ“≈Õƒ≈
# =====================================

echo "================================================================"
echo "?? ¿Õ¿À»« ¬—≈’ FETCH ¬ ‘–ŒÕ“≈Õƒ≈"
echo "================================================================"

FRONTEND_DIR="/opt/marketing-os-frontend/src"

cd $FRONTEND_DIR || exit 1

echo ""
echo "?? —“¿“»—“» ¿:"
echo "----------------------------------------------------------------"

# ¬ÒÂ„Ó fetch
total_fetch=$(grep -r "fetch(" . --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" 2>/dev/null | wc -l)
echo "¬ÒÂ„Ó fetch Á‡ÔÓÒÓ‚: $total_fetch"

# Fetch Ò Authorization
auth_fetch=$(grep -r "Authorization" . --include="*.tsx" --include="*.ts" 2>/dev/null | grep -i "bearer\|token" | wc -l)
echo "— Authorization: $auth_fetch"

# Fetch ¡≈« Authorization
without_auth=$((total_fetch - auth_fetch))
echo "¡≈« Authorization: $without_auth"

echo ""
echo "?? ‘¿…À€ — FETCH:"
echo "----------------------------------------------------------------"

# —ÔËÒÓÍ ‚ÒÂı Ù‡ÈÎÓ‚ Ò fetch
grep -r "fetch(" . --include="*.tsx" --include="*.ts" -l 2>/dev/null | while read file; do
    count=$(grep -c "fetch(" "$file" 2>/dev/null)
    has_auth=$(grep -c "Authorization" "$file" 2>/dev/null)
    
    if [ $has_auth -gt 0 ]; then
        echo "  ? $file ($count fetch, $has_auth Ò auth)"
    else
        echo "  ? $file ($count fetch, ¡≈« auth)"
    fi
done

echo ""
echo "?? ƒ≈“¿À‹Õ€… ¿Õ¿À»« (ÔÂ‚˚Â 10 Ù‡ÈÎÓ‚):"
echo "----------------------------------------------------------------"

grep -r "fetch(" . --include="*.tsx" --include="*.ts" -l 2>/dev/null | head -10 | while read file; do
    echo ""
    echo "?? $file"
    echo "   —ÚÓÍË Ò fetch:"
    grep -n "fetch(" "$file" 2>/dev/null | head -5 | while read line; do
        echo "     $line" | cut -c1-70
    done
done

echo ""
echo "================================================================"
echo "? √Œ“Œ¬Œ"
echo "================================================================"
