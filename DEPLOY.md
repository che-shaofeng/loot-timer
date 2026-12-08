# 用 Zeabur 免费部署（推荐）

## 你要准备的两样东西

1. [GitHub](https://github.com) 账号（用来放代码）
2. [Zeabur](https://zeabur.com) 账号（可用 GitHub 一键登录）

本地 `.env.local` 里的这两项稍后要填到 Zeabur：

```env
NEXT_PUBLIC_SUPABASE_URL=https://wxefpdvtiysqclyibmpb.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的 anon key
```

## 步骤

### 1. 把代码放到 GitHub

- 在 GitHub 新建一个仓库，例如 `loot-timer`（可 Private）
- 把本项目推上去（不要上传 `.env.local`、`node_modules`）

或让我在 Cursor 里帮你提交并推送。

### 2. 在 Zeabur 部署

1. 打开 [https://zeabur.com](https://zeabur.com) ，用 **GitHub 登录**
2. 创建新项目 → **Import Git Repository** → 选 `loot-timer`
3. Zeabur 一般会自动识别 Next.js
4. 打开服务的 **Variables / 环境变量**，添加：

| 名称 | 值 |
|------|----|
| `NEXT_PUBLIC_SUPABASE_URL` | 你的 Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 你的 anon key |

5. 重新部署 / 等构建完成
6. 在 Zeabur 绑定一个免费域名（会得到类似 `xxx.zeabur.app`）

### 3. 让 Supabase 允许这个网址登录

打开 Supabase → **Authentication** → **URL Configuration**：

- **Site URL**：`https://你的域名.zeabur.app`
- **Redirect URLs** 增加：`https://你的域名.zeabur.app/**`

保存。

### 4. 发给队友

把 `https://你的域名.zeabur.app` 发给他们：

1. 他们注册
2. 你在网站 **设置 → 用户审核** 点通过
3. 再发队伍邀请码/链接

## 以后改代码

本地改完 → 推送到 GitHub → Zeabur 通常会自动重新部署。
