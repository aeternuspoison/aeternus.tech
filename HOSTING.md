# Guia de hospedagem online

Seu blog é um único processo Node.js com banco SQLite (um arquivo). Isso define a regra principal: **o servidor precisa ter disco persistente**, senão os posts somem a cada deploy.

## 1. Antes de qualquer opção
1. Instale o Git e crie um repositório no GitHub com o projeto (o `.gitignore` já exclui `.env`, `node_modules` e `data`).
2. Gere um `JWT_SECRET` forte:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
3. Escolha uma senha longa para `ADMIN_PASSWORD`.
4. Nunca envie o arquivo `.env` ao GitHub. Em produção, as variáveis são cadastradas no painel da hospedagem.

Variáveis de ambiente necessárias: `JWT_SECRET`, `ADMIN_USER`, `ADMIN_PASSWORD`, `DB_PATH`. (`PORT` a plataforma define.)

## 2. Opção A — Plataforma gerenciada (Render ou Railway): a mais fácil
Indicada para quem não quer administrar servidor. Os planos e preços mudam com frequência: confira a página de preços antes. Atenção: planos gratuitos costumam **não** ter disco persistente e podem "dormir" por inatividade.

**Render**
1. Crie conta em render.com e clique em *New → Web Service*; conecte o repositório do GitHub.
2. Runtime: Node. Build command: `npm install`. Start command: `npm start`.
3. Em *Environment*, cadastre as variáveis acima, com `DB_PATH=/var/data/blog.db`.
4. Em *Disks*, adicione um disco montado em `/var/data` (exige plano pago).
5. Faça o deploy. Teste `https://seu-app.onrender.com/api/health`.

**Railway:** fluxo equivalente. Crie o projeto a partir do GitHub, cadastre as variáveis, adicione um *Volume* montado em `/data` e use `DB_PATH=/data/blog.db`.

Cada `git push` na branch principal faz um novo deploy automático.

## 3. Opção B — VPS (DigitalOcean, Hetzner, Vultr, Contabo...): mais controle e custo menor
Exemplo com Ubuntu 22.04/24.04 e 1 GB de RAM.

```bash
# No seu computador: entre no servidor
ssh root@IP_DO_SERVIDOR

# 1) Usuário comum e firewall
adduser deploy && usermod -aG sudo deploy
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable

# 2) Node 20, Nginx e ferramentas de build (necessárias ao better-sqlite3)
apt update && apt install -y nginx git build-essential
curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && apt install -y nodejs
npm install -g pm2

# 3) Projeto (como usuário deploy)
su - deploy
git clone https://github.com/SEU_USUARIO/meu-blog.git && cd meu-blog
npm install --omit=dev
cp .env.example .env && nano .env      # preencha as variáveis

# 4) Manter o app rodando e reiniciar com o servidor
pm2 start server/index.js --name blog
pm2 save && pm2 startup                # execute o comando que ele imprimir
```

**Nginx** (`/etc/nginx/sites-available/blog`):
```nginx
server {
    server_name seudominio.com.br www.seudominio.com.br;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/blog /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

**Atualizar o site depois:** `cd ~/meu-blog && git pull && npm install --omit=dev && pm2 restart blog`

## 4. Domínio e HTTPS
1. Registre o domínio (no Brasil: registro.br para .com.br; ou Namecheap, Cloudflare, etc.).
2. No painel de DNS, crie:
   - VPS: registro **A** apontando para o IP do servidor (e **CNAME** `www` → domínio principal).
   - Render/Railway: siga o *Custom Domain* do painel; ele informa o CNAME exato.
3. O DNS pode levar de minutos a algumas horas para propagar.
4. HTTPS: em Render/Railway é automático. Na VPS:
   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d seudominio.com.br -d www.seudominio.com.br
   ```
   A renovação é automática.

## 5. Backup (não pule)
Todo o conteúdo está no arquivo `DB_PATH`. Exemplo de backup diário na VPS (`crontab -e`):
```
0 3 * * * sqlite3 /home/deploy/meu-blog/data/blog.db ".backup '/home/deploy/backup-$(date +\%F).db'"
```
(`sudo apt install sqlite3`). Copie os backups para fora do servidor (rclone, S3, Google Drive, ou baixe por `scp`). Em Render/Railway, use os snapshots de disco, se o plano oferecer, e baixe o arquivo periodicamente.

## 6. Checklist final
- [ ] `JWT_SECRET` e `ADMIN_PASSWORD` fortes, definidos só no servidor
- [ ] HTTPS ativo (cadeado no navegador)
- [ ] Disco persistente ou VPS (teste: crie um post, faça redeploy, confira se continua lá)
- [ ] Backup configurado e restauração testada uma vez
- [ ] `/admin.html` acessível apenas com login; tente senha errada 11 vezes para ver o bloqueio funcionar

## 7. Crescendo depois
Se o blog passar a ter muitos autores ou muito tráfego, troque SQLite por PostgreSQL (Render, Railway e Neon oferecem) e coloque Cloudflare na frente para cache e proteção. Para imagens nos posts, o próximo passo é um upload para armazenamento tipo S3/Cloudflare R2.
