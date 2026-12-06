# Deploying Companion Hub

English · [Português](DEPLOY.pt-BR.md)

Companion Hub compiles to static files in `dist/`. Offline mode, the service worker and the home screen icon require HTTPS, so deploying to a free static host is the fastest way to use it on your phone.

## Before you start

- You only need a free account on the provider you choose (**Vercel**, **Netlify**, or **Cloudflare**), not all three.
- One-click deploy buttons in the [README](../README.md) are static links to the repository URL, so they always clone the default `main` branch into a new repository on your GitHub account.
- If you generated a guide on a local branch or want to test before merging to `main`, use the CLI flow for your provider below or connect your branch in the provider dashboard.
- Keep personal custom domains in your provider dashboard rather than committing them into `vercel.json`, `netlify.toml` or `wrangler.jsonc`, so the repository stays generic and forkable.

## Quick comparison

| Provider | Config files in repo | One-click button | CLI deploy from local branch | Free custom domain |
| --- | --- | --- | --- | --- |
| **Vercel** | [`vercel.json`](../vercel.json) | Clones `main` | `bunx vercel --prod` | Yes |
| **Netlify** | [`netlify.toml`](../netlify.toml), [`public/_headers`](../public/_headers) | Clones `main` | `bunx netlify deploy --prod --dir=dist` | Yes |
| **Cloudflare Workers** | [`wrangler.jsonc`](../wrangler.jsonc), [`public/_headers`](../public/_headers) | Clones `main` or `/tree/<branch>` | `bunx wrangler deploy` | Yes |

---

## Vercel

Vercel is the primary target and reads [`vercel.json`](../vercel.json) automatically. Every build installs with `bun install --frozen-lockfile`, runs `bun run validate-guides && bun run build`, publishes `dist/`, configures SPA rewrites and applies the cache headers for `/assets/*`, `/maps/*`, `/sw.js` and `/manifest.webmanifest`.

### Option A: One-click button

1. Click **Deploy with Vercel** in the [README](../README.md).
2. Sign in to Vercel and authorize GitHub so it can clone the repository into your account.
3. Wait for the first build to finish. Every push to your cloned repository's production branch redeploys automatically.

### Option B: CLI from a local branch

Run inside the repository folder:

```bash
bunx vercel login
bunx vercel --prod
```

For a temporary preview URL without touching production, run `bunx vercel` without `--prod`.

### Custom domain

1. Open your project in the Vercel dashboard and go to **Settings -> Domains**.
2. Add your domain or subdomain, such as `gamehub.example.com`.
3. Create the `CNAME` or `A` record Vercel shows at your DNS provider. HTTPS is provisioned automatically.

### Updating or removing

- Connected Git repo: commit and push new guides to your branch.
- CLI workflow: run `bunx vercel --prod` after adding or updating a guide.
- Remove a test deployment: delete the project in **Settings -> General -> Delete Project**.

---

## Netlify

Netlify reads [`netlify.toml`](../netlify.toml) for the build step and [`public/_headers`](../public/_headers) (copied into `dist/_headers`) for cache rules. Because Netlify does not detect the text `bun.lock` automatically yet, `netlify.toml` pins Bun through `npx -y bun@1.3.13` and runs `install --frozen-lockfile`, `validate-guides` and `build`.

### Option A: One-click button

1. Click **Deploy to Netlify** in the [README](../README.md).
2. Sign in to Netlify and connect your GitHub account to clone the repository.
3. Wait for the first build. To deploy a different branch later, change the production branch in **Site configuration -> Build & deploy -> Branches**.

### Option B: CLI from a local branch

Build locally first so guides are validated and `dist/` is fresh, then deploy:

```bash
bun run validate-guides && bun run build
bunx netlify login
bunx netlify deploy --prod --dir=dist
```

On the first run, choose **Create & configure a new project**. Omit `--prod` to publish a draft preview URL.

### Custom domain

1. Open your site in the Netlify dashboard and go to **Domain management -> Add a domain**.
2. Add your subdomain or apex domain and follow the DNS instructions shown by Netlify.
3. Wait for the automatic Let's Encrypt TLS certificate to issue.

### Updating or removing

- Connected Git repo: commit and push your changes.
- CLI workflow: run `bun run validate-guides && bun run build`, then `bunx netlify deploy --prod --dir=dist`.
- Remove a test site: delete it in **Site configuration -> General -> Danger zone -> Delete this site**.

---

## Cloudflare Workers

Cloudflare serves the built app using Workers Static Assets configured in [`wrangler.jsonc`](../wrangler.jsonc), with cache headers loaded from [`public/_headers`](../public/_headers). Missing map files stay a real `404`, while page routes fall back to `index.html`.

### Option A: One-click button

1. Click **Deploy to Cloudflare** in the [README](../README.md) to clone `main` into your GitHub account and set up Workers Builds automatically.
2. Cloudflare detects the `build` script in [`package.json`](../package.json) and publishes `./dist`.
3. To test the one-click flow against a pushed non-default branch, append `/tree/<branch>` to the `url` query parameter:

```text
https://deploy.workers.cloudflare.com/?url=https://github.com/<owner>/<repo>/tree/<branch>
```

### Option B: CLI from a local branch

Build locally first because `wrangler.jsonc` intentionally omits a build hook, then authenticate and deploy:

```bash
bun run validate-guides && bun run build
bunx wrangler login
bunx wrangler deploy
```

On your first Workers deploy in a new Cloudflare account, Wrangler prompts you to pick a free `.workers.dev` subdomain and prints the final HTTPS URL (`https://companion-hub.<your-subdomain>.workers.dev`).

### Custom domain

If your domain's DNS is already managed by Cloudflare:

1. Deploy the Worker at least once so `companion-hub` exists in your account.
2. In the Cloudflare dashboard, open **Workers & Pages -> companion-hub -> Settings -> Domains & Routes -> Add -> Custom domain**.
3. Enter your subdomain, such as `gamehub.example.com`, and save. Cloudflare creates the DNS record and TLS certificate automatically.

Because [`wrangler.jsonc`](../wrangler.jsonc) does not declare `route`, `routes` or `custom_domain`, future `bunx wrangler deploy` runs preserve any custom domain configured in Cloudflare without overwriting it.

### Updating or removing

- Connected Git repo via Workers Builds: commit and push to the configured branch.
- CLI workflow: run `bun run validate-guides && bun run build`, then `bunx wrangler deploy`.
- Remove a test Worker: run `bunx wrangler delete`.

---

## Install on your phone

Once your HTTPS URL is live on any of the three providers:

- **iPhone (Safari):** open the URL, tap **Share**, then tap **Add to Home Screen**.
- **Android (Chrome):** open the URL, open the browser menu and tap **Install app**.

When you deploy new guides later, the service worker downloads the update in the background and shows an **Update** button inside the app instead of reloading mid-session.
