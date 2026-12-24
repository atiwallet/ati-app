# ati-app-git Workers Builds

Cloudflare Dashboard → **ati-app-git** → **Settings** → **Build**:

- **Root directory:** `api`
- **Production deploy command:** `npx wrangler deploy`
- **Preview branch builds:** off (frontend PRs should not deploy the API worker)
- **Build watch paths → Include:** `api/*`

Frontend-only changes then skip this worker’s GitHub check instead of failing the PR.

## API update (Workers Builds permission required)

With a token that can edit Workers Builds, you can set watch paths without the Dashboard:

```bash
ACCOUNT_ID=be1743442392d92873da1022183ef147
curl -sX PATCH "https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/builds/workers/ati-app-git" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -H "Content-Type: application/json" \
  --data '{"production_settings":{"path_includes":["api/*"],"root_directory":"api","deploy_command":"npx wrangler deploy"}}'
```