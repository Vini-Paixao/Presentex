#!/bin/bash
set -e

echo "🚀 Iniciando deploy da Lista de Presentes..."

# Cores
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Ir para diretório do projeto
cd /var/www/presentes || exit 1

# Pull latest code (se usando Git)
if [ -d ".git" ]; then
    echo -e "${YELLOW}📥 Atualizando código do Git...${NC}"
    git pull origin main
fi

# Parar container antigo
echo -e "${YELLOW}🛑 Parando container antigo...${NC}"
docker-compose down

# Rebuild da imagem (sem cache para garantir atualização)
echo -e "${YELLOW}🔨 Rebuilding imagem Docker...${NC}"
docker-compose build --no-cache

# Limpar imagens antigas
echo -e "${YELLOW}🧹 Limpando imagens antigas...${NC}"
docker image prune -f

# Iniciar novo container
echo -e "${YELLOW}🚀 Iniciando novo container...${NC}"
docker-compose up -d

# Aguardar container inicializar
echo -e "${YELLOW}⏳ Aguardando container inicializar...${NC}"
sleep 5

# Verificar status
echo -e "${YELLOW}📊 Verificando status...${NC}"
docker-compose ps

# Health check
echo -e "${YELLOW}🏥 Executando health check...${NC}"
if curl -s http://localhost:3000/health > /dev/null; then
    echo -e "${GREEN}✅ Container rodando com sucesso!${NC}"
else
    echo -e "${RED}❌ Container não respondeu ao health check${NC}"
    echo "📋 Logs:"
    docker-compose logs --tail=50
    exit 1
fi

echo -e "${GREEN}✅ Deploy concluído com sucesso!${NC}"
echo ""
echo "📊 Status dos containers:"
docker ps | grep -E "CONTAINER|presentes"
