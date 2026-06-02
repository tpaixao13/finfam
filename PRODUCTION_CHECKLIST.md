# FinFam — Production Checklist

## Pré-deploy (server setup)

- [ ] VPS/servidor com Docker + Docker Compose instalados
- [ ] DNS configurado: `SEU_DOMINIO` → IP do servidor
- [ ] Porta 80 e 443 abertas no firewall
- [ ] Clonar repositório: `git clone https://github.com/tpaixao13/finfam`

## Certificado SSL (primeira vez)

```bash
chmod +x scripts/init-ssl.sh
./scripts/init-ssl.sh seu.dominio.com seu@email.com
```

Depois substituir `YOUR_DOMAIN` no arquivo `docker/nginx/nginx.prod.conf`.

## Variáveis de ambiente

- [ ] Copiar template: `cp .env.production.example .env.production`
- [ ] Preencher todos os valores (nenhum `CHANGE_ME` deve restar)
- [ ] JWT_SECRET gerado com: `openssl rand -base64 48`
- [ ] JWT_REFRESH_SECRET gerado com: `openssl rand -base64 48`
- [ ] POSTGRES_PASSWORD segura
- [ ] REDIS_PASSWORD segura
- [ ] FRONTEND_URL com domínio correto

## Primeiro deploy

```bash
chmod +x scripts/deploy.sh scripts/backup.sh
./scripts/deploy.sh
```

## Validações pós-deploy

### 1. Containers rodando
```bash
docker compose -f docker/docker-compose.prod.yml ps
```
Esperado: todos com status `Up (healthy)`

### 2. Health check
```bash
curl https://SEU_DOMINIO/health
```
Esperado:
```json
{ "status": "ok", "services": { "database": "ok", "cache": "ok" } }
```

### 3. Testar login
- Abrir `https://SEU_DOMINIO` no browser
- Registrar conta de teste
- Fazer login → deve redirecionar para dashboard

### 4. Testar importação de extrato
- Ir em Despesas → Importar Extrato
- Fazer upload de um CSV do Nubank de teste
- Verificar preview e confirmar importação

### 5. Testar notificação Telegram
- Ir em Configurações → Notificações
- Preencher Bot Token e Chat ID
- Clicar em "Testar Agora"
- Verificar mensagem no Telegram

### 6. Verificar headers de segurança
```bash
curl -I https://SEU_DOMINIO
```
Esperado nos headers:
- `Strict-Transport-Security`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN`

### 7. Verificar SSL
```bash
curl https://www.ssllabs.com/ssltest/analyze.html?d=SEU_DOMINIO
```
Esperado: nota A ou A+

## Backup

### Configurar cron (backup diário às 3h)
```bash
crontab -e
# Adicionar:
0 3 * * * /opt/finfam/scripts/backup.sh >> /var/log/finfam/backup.log 2>&1
```

### Testar backup manual
```bash
./scripts/backup.sh
ls -lh /var/backups/finfam/
```

## Monitoramento básico

### Logs em tempo real
```bash
# Todos os serviços
docker compose -f docker/docker-compose.prod.yml logs -f

# Só API
docker compose -f docker/docker-compose.prod.yml logs -f api

# Só nginx
docker compose -f docker/docker-compose.prod.yml logs -f nginx
```

### Uso de recursos
```bash
docker stats
```

## Deploy de atualizações

```bash
./scripts/deploy.sh main
```

## Rollback

```bash
# Ver commits recentes
git log --oneline -10

# Voltar para commit anterior
git checkout <COMMIT_HASH>
./scripts/deploy.sh
```
