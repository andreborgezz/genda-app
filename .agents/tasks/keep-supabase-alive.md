---
status: done
---

## Objetivo
Criar o workflow do GitHub Actions `.github/workflows/keep-supabase-alive.yml` para realizar requisições periódicas na API REST do Supabase e evitar que o projeto entre em modo de hibernação (sleep).

## Contexto adicional
- Atualmente não existe diretório `.github/` nem workflows configurados na raiz do repositório.
- O workflow depende de dois secrets configurados manualmente no repositório do GitHub em **Settings > Secrets and variables > Actions**:
  - `SUPABASE_URL`: URL base do projeto no Supabase (ex.: `https://xyzcompany.supabase.co`).
  - `SUPABASE_ANON_KEY`: chave pública `anon` do projeto no Supabase.
- A configuração dos secrets no GitHub e o teste manual via **Actions > Keep Supabase Alive > Run workflow** são passos manuais realizados na interface do GitHub após o commit/push.
- Não há alterações em banco de dados, backend (`genda-core`) ou frontend (`genda-app`).

## O que implementar — passo a passo

### Infra / CI (GitHub Actions)
1. Criar o diretório `.github/workflows/` na raiz do repositório (caso ainda não exista).
2. Criar o arquivo `.github/workflows/keep-supabase-alive.yml` com o seguinte conteúdo exato:

```yaml
name: Keep Supabase Alive

on:
  schedule:
    # Roda todos os dias às 10:00 e às 22:00 UTC (07:00 e 19:00 de Brasília)
    - cron: '0 10,22 * * *'
  workflow_dispatch: # Permite você testar clicando num botão no GitHub

jobs:
  ping-supabase:
    runs-on: ubuntu-latest
    steps:
      - name: Ping Supabase REST API
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
        run: |
          # Faz um SELECT simples com limit 1 em qualquer tabela pública ou pega os metadados da API
          curl -s -f -X GET "$SUPABASE_URL/rest/v1/" \
            -H "apikey: $SUPABASE_ANON_KEY" \
            -H "Authorization: Bearer $SUPABASE_ANON_KEY" > /dev/null || true
          echo "Ping realizado com sucesso no Supabase!"
```

## Critérios de conclusão
- [ ] Arquivo `.github/workflows/keep-supabase-alive.yml` criado na raiz do repositório com o YAML exato especificado acima.
- [ ] YAML válido (sem erros de indentação ou sintaxe).
- [ ] Secrets `SUPABASE_URL` e `SUPABASE_ANON_KEY` cadastrados no GitHub em **Settings > Secrets and variables > Actions** (etapa manual pós-push).
- [ ] Workflow executado manualmente via **Actions > Keep Supabase Alive > Run workflow** com status de sucesso (verde) no GitHub (etapa manual pós-push).
