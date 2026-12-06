# Como fazer deploy do Companion Hub

[English](DEPLOY.md) · Português

O Companion Hub compila para arquivos estáticos em `dist/`. O modo offline, o service worker e o ícone na tela de início exigem HTTPS, então publicar em uma hospedagem estática gratuita é o caminho mais rápido para usar no celular.

## Antes de começar

- Você só precisa de conta gratuita no provedor que escolher (**Vercel**, **Netlify** ou **Cloudflare**), não nos três.
- Os botões de deploy de 1 clique no [README.pt-BR.md](../README.pt-BR.md) são links estáticos para a URL do repositório, então sempre clonam a branch padrão `main` em um novo repositório na sua conta do GitHub.
- Se você gerou um guia em uma branch local ou quer testar antes de dar merge na `main`, use o fluxo via CLI do provedor escolhido abaixo ou conecte essa branch no painel do provedor.
- Configure domínios personalizados direto no painel do provedor, sem gravar seu domínio pessoal em `vercel.json`, `netlify.toml` ou `wrangler.jsonc`, para manter o repositório genérico.

## Comparação rápida

| Provedor | Arquivos de config no repo | Botão de 1 clique | Deploy por CLI de branch local | Domínio personalizado grátis |
| --- | --- | --- | --- | --- |
| **Vercel** | [`vercel.json`](../vercel.json) | Clona a `main` | `bunx vercel --prod` | Sim |
| **Netlify** | [`netlify.toml`](../netlify.toml), [`public/_headers`](../public/_headers) | Clona a `main` | `bunx netlify deploy --prod --dir=dist` | Sim |
| **Cloudflare Workers** | [`wrangler.jsonc`](../wrangler.jsonc), [`public/_headers`](../public/_headers) | Clona a `main` ou `/tree/<branch>` | `bunx wrangler deploy` | Sim |

---

## Vercel

A Vercel é o alvo principal e lê [`vercel.json`](../vercel.json) automaticamente. Cada build instala com `bun install --frozen-lockfile`, roda `bun run validate-guides && bun run build`, publica `dist/`, configura os rewrites de SPA e aplica os headers de cache para `/assets/*`, `/maps/*`, `/sw.js` e `/manifest.webmanifest`.

### Opção A: Botão de 1 clique

1. Clique em **Deploy with Vercel** no [README.pt-BR.md](../README.pt-BR.md).
2. Entre na Vercel e autorize o GitHub para clonar o repositório na sua conta.
3. Aguarde o primeiro build. Todo push na branch de produção do repositório clonado dispara um novo deploy automaticamente.

### Opção B: CLI a partir de uma branch local

Rode dentro da pasta do projeto:

```bash
bunx vercel login
bunx vercel --prod
```

Para gerar uma URL temporária de preview sem alterar produção, rode `bunx vercel` sem `--prod`.

### Domínio personalizado

1. Abra o projeto no painel da Vercel e vá em **Settings -> Domains**.
2. Adicione seu domínio ou subdomínio, por exemplo `gamehub.seudominio.com`.
3. Crie o registro `CNAME` ou `A` indicado pela Vercel no seu provedor de DNS. O HTTPS é emitido automaticamente.

### Atualizar ou remover

- Repositório conectado ao GitHub: faça commit e push dos guias novos na sua branch.
- Fluxo por CLI: rode `bunx vercel --prod` após adicionar ou atualizar um guia.
- Remover um deploy de teste: apague o projeto em **Settings -> General -> Delete Project**.

---

## Netlify

A Netlify lê [`netlify.toml`](../netlify.toml) para o build e [`public/_headers`](../public/_headers) (copiado para `dist/_headers`) para os headers de cache. Como a Netlify ainda não detecta automaticamente o `bun.lock` em texto, o `netlify.toml` fixa o Bun via `npx -y bun@1.3.13` e roda `install --frozen-lockfile`, `validate-guides` e `build`.

### Opção A: Botão de 1 clique

1. Clique em **Deploy to Netlify** no [README.pt-BR.md](../README.pt-BR.md).
2. Entre na Netlify e conecte sua conta do GitHub para clonar o repositório.
3. Aguarde o primeiro build. Para publicar outra branch depois, altere a branch de produção em **Site configuration -> Build & deploy -> Branches**.

### Opção B: CLI a partir de uma branch local

Gere o build local antes para validar os guias e atualizar `dist/`, depois faça o deploy:

```bash
bun run validate-guides && bun run build
bunx netlify login
bunx netlify deploy --prod --dir=dist
```

Na primeira execução, escolha **Create & configure a new project**. Omita `--prod` para subir uma URL de preview.

### Domínio personalizado

1. Abra o site no painel da Netlify e vá em **Domain management -> Add a domain**.
2. Informe seu subdomínio ou domínio raiz e siga as instruções de DNS exibidas pela Netlify.
3. Aguarde a emissão automática do certificado TLS via Let's Encrypt.

### Atualizar ou remover

- Repositório conectado ao GitHub: faça commit e push das alterações.
- Fluxo por CLI: rode `bun run validate-guides && bun run build` e depois `bunx netlify deploy --prod --dir=dist`.
- Remover um site de teste: apague em **Site configuration -> General -> Danger zone -> Delete this site**.

---

## Cloudflare Workers

A Cloudflare serve o app compilado com Workers Static Assets configurado em [`wrangler.jsonc`](../wrangler.jsonc), usando os headers de cache de [`public/_headers`](../public/_headers). Arquivos de mapa inexistentes continuam retornando `404`, enquanto navegações de página caem em `index.html`.

### Opção A: Botão de 1 clique

1. Clique em **Deploy to Cloudflare** no [README.pt-BR.md](../README.pt-BR.md) para clonar a `main` na sua conta do GitHub e ativar o Workers Builds automaticamente.
2. A Cloudflare detecta o script `build` do [`package.json`](../package.json) e publica `./dist`.
3. Para testar o fluxo do botão apontando para outra branch já enviada ao GitHub, adicione `/tree/<branch>` no parâmetro `url`:

```text
https://deploy.workers.cloudflare.com/?url=https://github.com/<usuario>/<repositorio>/tree/<branch>
```

### Opção B: CLI a partir de uma branch local

Compile localmente antes porque o `wrangler.jsonc` não força um passo de build, depois autentique e publique:

```bash
bun run validate-guides && bun run build
bunx wrangler login
bunx wrangler deploy
```

No primeiro deploy de Workers em uma conta nova da Cloudflare, o Wrangler pede para escolher um subdomínio gratuito `.workers.dev` e imprime a URL HTTPS final (`https://companion-hub.<seu-subdominio>.workers.dev`).

### Domínio personalizado

Se o DNS do seu domínio já está na Cloudflare:

1. Faça o deploy pelo menos uma vez para criar o Worker `companion-hub` na sua conta.
2. No painel da Cloudflare, abra **Workers & Pages -> companion-hub -> Settings -> Domains & Routes -> Add -> Custom domain**.
3. Digite o subdomínio desejado, por exemplo `gamehub.seudominio.com`, e salve. A Cloudflare cria o registro DNS e o certificado TLS automaticamente.

Como [`wrangler.jsonc`](../wrangler.jsonc) não declara `route`, `routes` nem `custom_domain`, novos `bunx wrangler deploy` preservam o domínio personalizado configurado na Cloudflare sem sobrescrevê-lo.

### Atualizar ou remover

- Repositório conectado via Workers Builds: faça commit e push na branch configurada.
- Fluxo por CLI: rode `bun run validate-guides && bun run build` e depois `bunx wrangler deploy`.
- Remover um Worker de teste: rode `bunx wrangler delete`.

---

## Instalar no celular

Depois que a URL HTTPS estiver no ar em qualquer um dos três provedores:

- **iPhone (Safari):** abra a URL, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.
- **Android (Chrome):** abra a URL, abra o menu do navegador e toque em **Instalar app**.

Sempre que você publicar guias novos, o service worker baixa a atualização em segundo plano e exibe um botão **Atualizar** no app em vez de recarregar no meio da partida.
