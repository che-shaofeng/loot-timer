# 物资刷新计时器

多人共享的游戏物资点刷新倒计时网页：账号登录、组队/好友、每个物资点可自定义冷却时长，队友实时看到「已摸」状态与倒计时。

## 技术栈

- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase（Auth + Postgres + Realtime）

## 本地启动

1. 在 [Supabase](https://supabase.com) 新建项目。
2. 打开 SQL Editor，执行 [`supabase/migrations/001_initial.sql`](supabase/migrations/001_initial.sql)。
3. 在 Authentication → Providers 中启用 Email；若只想本地快速试用，可关闭「Confirm email」。
4. 复制项目 URL 与 anon key：

```bash
cp .env.local.example .env.local
```

填写：

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

5. 安装依赖并启动：

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:3000`。

## 使用说明

1. 注册/登录并设置显示名。
2. 创建队伍或输入邀请码加入；可复制邀请链接发给队友。
3. 在队伍页添加物资点并设置刷新时长，点击卡片标记「已摸」。
4. 冷却中卡片为红色并显示倒计时；到点后恢复绿色。
5. 在好友页按显示名添加好友，可在队伍页邀请好友入队。

## 部署

- 前端：Vercel，配置同上环境变量。
- 数据库与 Realtime：使用同一 Supabase 项目即可。
