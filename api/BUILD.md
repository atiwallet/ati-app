# ati-app-git Workers Builds

Cloudflare Dashboard → **ati-app-git** → **Settings** → **Build**:

- **Root directory:** `api`
- **Production deploy command:** `npx wrangler deploy`
- **Preview branch builds:** off (frontend PRs should not deploy the API worker)
- **Build watch paths → Include:** `api/*`

Frontend-only changes then skip this worker’s GitHub check instead of failing the PR.

Frontend Worker **`ati-app`** (atiwallet.app) settings are documented in the repo root [BUILD.md](../BUILD.md).