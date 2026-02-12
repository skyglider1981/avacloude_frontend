#!/bin/bash
#
# ДИАГНОСТИКА ВСЕХ FETCH В ФРОНТЕНДЕ
# =====================================

echo "════════════════════════════════════════════════════════════════"
echo "🔍 АНАЛИЗ ВСЕХ FETCH В ФРОНТЕНДЕ"
echo "════════════════════════════════════════════════════════════════"

FRONTEND_DIR="/opt/marketing-os-frontend/src"

cd $FRONTEND_DIR || exit 1

echo ""
echo "📊 СТАТИСТИКА:"
echo "────────────────────────────────────────────────────────────────"

# Всего fetch
total_fetch=$(grep -r "fetch(" . --include="*.tsx" --include="*.ts" --include="*.jsx" --include="*.js" 2>/dev/null | wc -l)
echo "Всего fetch запросов: $total_fetch"

# Fetch с Authorization
auth_fetch=$(grep -r "Authorization" . --include="*.tsx" --include="*.ts" 2>/dev/null | grep -i "bearer\|token" | wc -l)
echo "С Authorization: $auth_fetch"

# Fetch БЕЗ Authorization
without_auth=$((total_fetch - auth_fetch))
echo "БЕЗ Authorization: $without_auth"

echo ""
echo "📁 ФАЙЛЫ С FETCH:"
echo "────────────────────────────────────────────────────────────────"

# Список всех файлов с fetch
grep -r "fetch(" . --include="*.tsx" --include="*.ts" -l 2>/dev/null | while read file; do
    count=$(grep -c "fetch(" "$file" 2>/dev/null)
    has_auth=$(grep -c "Authorization" "$file" 2>/dev/null)
    
    if [ $has_auth -gt 0 ]; then
        echo "  ✅ $file ($count fetch, $has_auth с auth)"
    else
        echo "  ❌ $file ($count fetch, БЕЗ auth)"
    fi
done

echo ""
echo "🔍 ДЕТАЛЬНЫЙ АНАЛИЗ (первые 10 файлов):"
echo "────────────────────────────────────────────────────────────────"

grep -r "fetch(" . --include="*.tsx" --include="*.ts" -l 2>/dev/null | head -10 | while read file; do
    echo ""
    echo "📄 $file"
    echo "   Строки с fetch:"
    grep -n "fetch(" "$file" 2>/dev/null | head -5 | while read line; do
        echo "     $line" | cut -c1-70
    done
done

echo ""
echo "════════════════════════════════════════════════════════════════"
echo "✅ ГОТОВО"
echo "════════════════════════════════════════════════════════════════"
