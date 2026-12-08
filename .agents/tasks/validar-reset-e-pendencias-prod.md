---
status: done
---

## Objetivo

Validar o fluxo de reset de senha recém-implementado, fechar pendências de segurança e garantir que `main` está pronta para ser promovida a `prod`.

---

## Contexto adicional

- O fluxo de reset de senha foi implementado na tarefa anterior (`reset-senha-resend.md`, status: done). Revise o que foi feito antes de qualquer mudança.
- O Resend já está validado com remetente de teste — não altere a configuração de envio.
- Banco no Supabase, imagens no Cloudflare R2 (bucket `genda-dev`, variável `R2_PUBLIC_URL`).
- Toda query SQL usa `pg.Pool` puro. Nenhum ORM.
- `req.auth` disponível em rotas admin via middleware `requireAuth` em `genda-core/src/middlewares/auth.middleware.ts` — contém `{ userId, establishmentId, email, name }`.
- Upload de imagens: `multer` em memória, limite 5MB, campo `file`, pasta `'estabelecimentos'` ou `'servicos'`.
- `primary_color` fica na tabela `establishments`, coluna `primary_color` (default `#1D4ED8`).
- A página pública é `PublicBookingPage.tsx` — ela já usa `establishment.primary_color` como `brandColor` em alguns lugares. Confirme se está aplicado em **todos** os elementos que deveriam ter a cor da marca.

---

## O que fazer — passo a passo

### 1. Validar fluxo completo de reset de senha

Leia os arquivos implementados na tarefa anterior e verifique cada item:

**Backend (`genda-core`):**
- [ ] `crypto.randomBytes(32).toString('hex')` gera o token raw (64 chars)
- [ ] Token salvo no banco como SHA-256 hash — nunca o raw
- [ ] `expires_at = now() + 1 hora` está correto
- [ ] `requestPasswordResetController` retorna `200` com mensagem neutra **independente** de o e-mail existir ou não (não vaza se o usuário está cadastrado)
- [ ] `confirmPasswordResetController` busca token com `used = false AND expires_at > now()`
- [ ] Após uso, token é marcado como `used = true` — não pode ser reutilizado
- [ ] Nova senha salva com `hashPassword` (formato `scrypt$<salt>$<hash>`)
- [ ] Tokens expirados do usuário são deletados antes de criar um novo (evita acúmulo)

**Frontend (`genda-app`):**
- [ ] `LoginPage.tsx`: clicar em "Esqueceu a senha?" exibe mini-formulário de e-mail, não mais aviso inline estático
- [ ] `ResetPasswordPage.tsx`: lê `?token=` via `useSearchParams`, redireciona `/login` se ausente
- [ ] Validação client-side: senha mín. 8 chars, confirmação igual
- [ ] Sucesso → mensagem + redirect `/login` após 2s
- [ ] Token inválido/expirado → mensagem de erro inline clara
- [ ] Rota `/redefinir-senha` registrada em `App.tsx` fora do `RequireAuth`

**Se encontrar qualquer desvio dos critérios acima, corrija imediatamente.**

---

### 2. Segurança das rotas `/api/admin/*`

#### 2.1 Escopo de `establishment_id` em UPDATE/DELETE

Todo UPDATE e DELETE nas rotas admin deve filtrar pelo `establishment_id` do usuário autenticado (`req.auth.establishmentId`), não apenas pelo `id` do recurso. Verifique e corrija cada model/controller:

- `updateServiceById` — a query deve ter `WHERE id = $1 AND establishment_id = $2`
- `deleteServiceById` — idem
- `updateEstablishmentById` — já usa `id` direto, mas o controller deve garantir que `id === req.auth.establishmentId`
- `updateAdminWorkingHours` — o upsert deve usar `establishment_id = req.auth.establishmentId`
- `deleteScheduleBlockById` — adicionar subquery ou JOIN para garantir que o bloco pertence ao establishment do usuário: `DELETE FROM schedule_blocks WHERE id = $1 AND establishment_id = $2`
- `updateAppointmentStatusById` — adicionar `AND establishment_id = $2` na query

Para cada um: se a query já está correta, apenas marque como verificado. Se não está, corrija.

#### 2.2 Filtro de MIME type no upload

No `admin.controller.ts`, função `uploadAdminImage`, adicionar validação antes de fazer upload para o R2:

```typescript
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp']
if (!ALLOWED_MIME.includes(req.file.mimetype)) {
  return res.status(400).json({ error: 'Formato não permitido. Use JPG, PNG ou WebP.' })
}
```

Verificar se já existe. Se não, adicionar.

---

### 3. R2_PUBLIC_URL e primary_color

#### 3.1 R2_PUBLIC_URL para renderização de imagens

- Verificar se `R2_PUBLIC_URL` está sendo lido em `genda-core/src/config/env.ts`
- Na rota `GET /api/admin/establishment`, o campo `r2Configured` deve ser `true` apenas se `R2_PUBLIC_URL` estiver definido e não vazio
- As URLs de imagem salvas no banco (`logo_url`, `banner_url`, `image_url` de serviços) devem ser URLs absolutas completas (ex: `https://pub-xxx.r2.dev/estabelecimentos/file.jpg`) — não paths relativos
- Se o upload em `uploadAdminImage` não estiver construindo a URL completa com `R2_PUBLIC_URL`, corrigir

#### 3.2 primary_color dinâmica na página pública

Em `PublicBookingPage.tsx`, a variável `brandColor` deve vir de `establishment.primary_color` com fallback `'#1D4ED8'`:

```typescript
const brandColor = establishment?.primary_color || '#1D4ED8'
```

Verificar que `brandColor` está sendo aplicada em **todos** estes elementos (corrigir os que estiverem usando a cor hardcoded):
- Botão primário "Confirmar agendamento"
- Borda de seleção de serviço
- Borda de seleção de horário
- Borda de seleção de dia no carrossel
- `StepPill` ativo
- Indicador de progresso (se houver)

Usar `style={{ borderColor: brandColor }}` ou `style={{ backgroundColor: brandColor }}` onde Tailwind não alcança valores dinâmicos.

#### 3.3 Sem link para `/painel` na página pública

Confirmar que `PublicBookingPage.tsx` **não** possui nenhum link, botão ou referência a `/painel`, `/login` ou qualquer rota administrativa. Se existir, remover.

---

### 4. Builds de verificação

Rodar em sequência e corrigir qualquer erro antes de reportar:

```bash
# Backend
cd genda-core
npx tsc --noEmit

# Frontend
cd ../genda-app
npx tsc --noEmit
npm run build
```

---

## Relatório final

Ao concluir, gere um relatório no seguinte formato:

```
## Relatório — Pendências para Prod

### Validação do Reset de Senha
- [x] item validado/corrigido
- [ ] item que ainda precisa de atenção manual (ex: executar SQL no Supabase)

### Segurança das Rotas Admin
- [x] ...

### R2 e primary_color
- [x] ...

### Builds
- [x] tsc genda-core: OK
- [x] tsc genda-app: OK
- [x] vite build: OK

### O que falta para promover main → prod
- Lista de itens que não puderam ser resolvidos via código (ex: variáveis de ambiente, execução de SQL no Supabase, configuração de DNS)
```

---

## Critérios de conclusão

- [ ] Todos os desvios no fluxo de reset corrigidos
- [ ] Escopo de `establishment_id` garantido em todos os UPDATE/DELETE admin
- [ ] Filtro de MIME type no upload presente
- [ ] `R2_PUBLIC_URL` construindo URLs absolutas no upload
- [ ] `primary_color` dinâmica aplicada em todos os elementos corretos da página pública
- [ ] Nenhum link para `/painel` na página pública
- [ ] `tsc --noEmit` passa em `genda-core` e `genda-app` sem erros
- [ ] `npm run build` passa em `genda-app` sem erros
- [ ] Relatório final gerado listando o que falta para prod
