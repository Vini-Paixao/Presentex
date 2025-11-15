#!/bin/bash

# Cores
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "🏥 Verificando saúde da aplicação Lista de Presentes..."
echo ""

ERRORS=0

# 1. Container Docker
echo -n "🐳 Container Docker: "
if docker ps | grep -q lista_presentes_app; then
    echo -e "${GREEN}✅ Rodando${NC}"
    
    # Verificar recursos
    STATS=$(docker stats lista_presentes_app --no-stream --format "CPU: {{.CPUPerc}} | MEM: {{.MemUsage}}")
    echo "   📊 $STATS"
else
    echo -e "${RED}❌ Container parado${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 2. Nginx no container
echo -n "📦 Nginx (container): "
if curl -sf http://localhost:3000/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ OK${NC}"
else
    echo -e "${RED}❌ Falhou${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 3. Nginx host
echo -n "🔀 Nginx (host): "
if curl -sf http://localhost:8081/nginx-health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ OK${NC}"
elif systemctl is-active --quiet nginx; then
    echo -e "${YELLOW}⚠️  Rodando mas não responde${NC}"
    ERRORS=$((ERRORS + 1))
else
    echo -e "${RED}❌ Nginx não está rodando${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 4. Apache
echo -n "🌐 Apache: "
if systemctl is-active --quiet apache2; then
    if curl -k -sf https://localhost > /dev/null 2>&1; then
        echo -e "${GREEN}✅ OK${NC}"
    else
        echo -e "${YELLOW}⚠️  Rodando mas não responde${NC}"
        ERRORS=$((ERRORS + 1))
    fi
else
    echo -e "${RED}❌ Apache não está rodando${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 5. Espaço em disco
echo -n "💾 Espaço em disco: "
DISK_USAGE=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ "$DISK_USAGE" -lt 80 ]; then
    echo -e "${GREEN}✅ ${DISK_USAGE}% usado${NC}"
elif [ "$DISK_USAGE" -lt 90 ]; then
    echo -e "${YELLOW}⚠️  ${DISK_USAGE}% usado${NC}"
else
    echo -e "${RED}❌ ${DISK_USAGE}% usado - CRÍTICO${NC}"
    ERRORS=$((ERRORS + 1))
fi

# 6. Memória
echo -n "💻 Memória: "
MEM_USAGE=$(free | grep Mem | awk '{printf("%.0f", $3/$2 * 100)}')
if [ "$MEM_USAGE" -lt 80 ]; then
    echo -e "${GREEN}✅ ${MEM_USAGE}% usado${NC}"
elif [ "$MEM_USAGE" -lt 90 ]; then
    echo -e "${YELLOW}⚠️  ${MEM_USAGE}% usado${NC}"
else
    echo -e "${RED}❌ ${MEM_USAGE}% usado - CRÍTICO${NC}"
    ERRORS=$((ERRORS + 1))
fi

echo ""
echo "═══════════════════════════════════════"

if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ Todos os checks passaram!${NC}"
    exit 0
else
    echo -e "${RED}❌ $ERRORS problema(s) encontrado(s)${NC}"
    exit 1
fi
