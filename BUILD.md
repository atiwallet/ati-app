# Cloudflare Workers Builds（前端 `ati-app`）

主页 **atiwallet.app** 由 Worker **`ati-app`** 部署。代码已在 GitHub **`main`**，但若本 Worker 构建失败，线上 UI **不会变**（你仍会看到右上角「分享」而不是「消息」信封）。

## 两个 Worker 不要搞混

| Worker | 作用 | Root directory | Build command | Deploy command | Watch paths（Include） |
|--------|------|----------------|---------------|----------------|-------------------------|
| **`ati-app`** | 前端 PWA（主页） | **留空**（仓库根目录） | **`pnpm run build`** | `npx wrangler deploy` | **不要**只填 `api/*`；留空表示全仓库改动都可触发 |
| **`ati-app-git`** | API Worker | `api` | 可留空或 `npm run build` | `npx wrangler deploy` | **`api/*`**（英文，不是汉字） |

API 说明见 [api/BUILD.md](./api/BUILD.md)。

## 常见失败：`ati-app` 约 6 秒就红

日志里通常是 **`assets.directory` 指向的 `dist` 不存在**。原因是 **没有执行前端构建**：

- **Build command** 必须包含：`pnpm run build`（仓库根目录有 `package.json` 且 `packageManager` 为 `pnpm@10.33.4`，Workers Builds 会用 Corepack 装 pnpm）
- **Root directory** 必须是 **空** 或 `/`，**不能**是 `api`（`api` 下没有 Vite 的 `dist`）

## 生产 vs 预览（容易漏改）

**Production**（`main` → atiwallet.app）和 **Preview**（PR 分支）可以各配一套命令。

若 **PR 上 `ati-app` 约 30–60 秒且绿了**，但 **`main` 上仍约 6–10 秒就红**，通常是 **Production 还没填 Build command**。主页只跟 **Production** 部署走。

**做法 A（推荐）**：Production 与 Preview 都设 **Build command** = `pnpm run build`，**Root** 留空。

**做法 B（只改一处时）**：Production 的 **Deploy command** 写成一条（Build 可留空）：

```bash
pnpm run build && npx wrangler deploy
```

或（与仓库脚本一致）：

```bash
pnpm run cf:deploy
```

## Dashboard 操作步骤

1. [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **`ati-app`**
2. **Settings** → **Build**
3. 改 **Production** 的 **Root directory**、**Build command**、**Deploy command**（Preview 区同样核对）
4. **Build watch paths**：`ati-app` **不要**使用和 `ati-app-git` 一样的 `api/*`（除非你知道自己在做路径过滤）
5. 保存后：GitHub 上对最新 `main` commit 的 **Workers Builds: ati-app** → **Rerun**，或再推一个空提交触发

## 构建成功后如何确认

1. GitHub `main` 上 **Workers Builds: ati-app** 为绿色
2. 手机浏览器打开 atiwallet.app：**强制刷新**或清除站点数据（PWA 会缓存旧包）
3. 主页右上角应为 **双信封（消息）**，「更多」进入 **设置**（含防御系统分组）