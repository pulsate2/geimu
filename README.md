# 债海沉浮

基于 **Profectus / The Modding Tree** 思路的金融挂机：借贷买资产 → 抬债务上限 → 利息螺旋 → 破产重组炼成政商资本。

## 技术栈

- SvelteKit 5 + Vite
- Cloudflare Pages（静态 + Functions）
- Cloudflare D1 多用户云存档（LWW）
- 手机优先 · 像素复古 UI

## 开发

```bash
npm install
npm run db:local          # 初始化本地 D1
npm run dev               # http://localhost:5199
npm test
npm run build
```

## 部署（GitHub Actions → Cloudflare Pages）

仅 **手动触发**：Actions → **Deploy Cloudflare Pages** → **Run workflow**。会执行：

1. `npm ci` → typecheck → test → build  
2. `wrangler pages deploy .svelte-kit/cloudflare`  
3. （可选勾选）远程 D1 migration  

### 一次性准备

1. Cloudflare 建 D1 库，把 `database_id` 写入 `wrangler.toml`：

   ```bash
   npx wrangler d1 create guaji2-db
   # 编辑 wrangler.toml → database_id = "..."
   npx wrangler d1 execute guaji2-db --remote --file=migrations/0001_init.sql
   ```

2. [Cloudflare Dashboard](https://dash.cloudflare.com/profile/api-tokens) 建 API Token  
   - 模板可用 **Edit Cloudflare Workers**，或自定义权限：  
     - `Account` → **Cloudflare Pages** → Edit  
     - `Account` → **D1** → Edit（若要跑 migration）  
     - 资源范围选你的 Account  

3. GitHub 仓库 **Settings → Secrets and variables → Actions** 添加：

   | 类型 | 名称 | 值 |
   |------|------|-----|
   | Secret | `CLOUDFLARE_API_TOKEN` | 上一步的 Token |
   | Secret | `CLOUDFLARE_ACCOUNT_ID` | Dashboard 右侧 Account ID |
   | Variable（可选） | `CF_PAGES_PROJECT` | Pages 项目名，默认 `guaji2` |
   | Variable（可选） | `RUN_D1_MIGRATE` | 设为 `true` 则每次部署跑 D1 migration |

4. 首次部署会自动 `pages project create`（项目已存在则跳过）。也可本地先建：

   ```bash
   npx wrangler pages project create guaji2 --production-branch=main
   npm run deploy
   ```

### 本地手动部署

```bash
npm run deploy
# 等同于: npm run build && wrangler pages deploy .svelte-kit/cloudflare
```

## 层级

| Layer | 名称 | 内容 |
|------|------|------|
| 0 | 实体狂飙 | 重资产 Buyables、债务 Tick、魔幻技能、里程碑 |
| 1 | 破产重组 | Prestige → 政商资本 → 永久升级 |
| 2 | 规则制定者 | 展望：铸币权 + 收割 AI 企业 |
