# 🚀 GUIA DE DEPLOY

## 1. Subir para GitHub

```bash
# Inicializar Git
git init

# Adicionar arquivos
git add .

# Commit
git commit -m "feat: Last.fm integration"

# Criar repo no GitHub: https://github.com/new
# Nome: lastfm-vercel-app

# Conectar e fazer push
git remote add origin https://github.com/SEU_USUARIO/lastfm-vercel-app.git
git branch -M main
git push -u origin main
```

## 2. Deploy na Vercel

1. Acesse: **https://vercel.com/new**
2. Clique em "Continue with GitHub"
3. Selecione o repositório: `lastfm-vercel-app`
4. Configure:
   - **Project Name:** lastfm
   - **Framework:** Next.js (auto-detectado)
5. **Environment Variables:**
   - Nome: `LASTFM_API_KEY`
   - Valor: `e42c65c051e1167c65abc9f351da4b7f`
6. Clique em **Deploy**
7. Aguarde 1-2 minutos
8. ✅ Pronto!

## 3. URL de Produção

Sua app estará em: `https://seu-projeto.vercel.app`

## 4. Atualizações Automáticas

Toda vez que fizer push no GitHub, a Vercel faz deploy automático!

```bash
git add .
git commit -m "feat: nova funcionalidade"
git push
```

---

**Problemas?** Veja logs em: https://vercel.com/dashboard
