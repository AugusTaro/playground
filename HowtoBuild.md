# TypeScript Playground 構築手順（Hono + Prisma + Zod + React + Tailwind）

> この手順は **pnpm ワークスペース** を前提にした最小スターターの作り方です。  
> 既出のディレクトリ／ファイル構成をそのまま作る流れを Markdown でまとめています（拡張子は .txt ですが内容は MD）。

---

## 0. 事前準備

- Node.js（LTS 推奨）
- pnpm（v9 以上）: `npm i -g pnpm`
- SQLite（ローカル開発用）

---

## 1. ルート作成

```bash
mkdir ts-playground && cd ts-playground
pnpm init 
```

`package.json`（ワークスペース & スクリプト）:
```json
{
  "name": "ts-playground",
  "private": true,
  "packageManager": "pnpm@9",
  "scripts": {
    "dev": "pnpm -r --parallel dev",
    "build": "pnpm -r build",
    "typecheck": "pnpm -r typecheck",
    "db:gen": "pnpm -C packages/db prisma generate",
    "db:migrate": "pnpm -C packages/db prisma migrate dev",
    "db:studio": "pnpm -C packages/db prisma studio"
  },
  "workspaces": [
    "packages/*",
    "apps/*"
  ]
}
```

`pnpm-workspace.yaml`:
```yaml
packages:
  - "packages/*"
  - "apps/*"
```

`.gitignore`:
```
node_modules
dist
.env
*.db*
```

`.env`（ローカル開発用）:
```
DATABASE_URL="file:./dev.db"
```

`tsconfig.base.json`（共通）:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "types": []
  }
}
```

---

## 2. パッケージ作成（contracts / db）

```bash
mkdir -p packages/contracts/src packages/db
```

### 2-1. `packages/contracts`（Zod & Result）

`packages/contracts/package.json`:
```json
{
  "name": "@play/contracts",
  "version": "0.0.0",
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "files": ["dist"],
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "dev": "tsc -w -p tsconfig.json"
  },
  "devDependencies": {
    "typescript": "^5.6.3"
  },
  "dependencies": {
    "zod": "^3.23.8"
  }
}
```

`packages/contracts/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "outDir": "dist" },
  "include": ["src"]
}
```

`packages/contracts/src/result.ts`:
```ts
export type Ok<T> = { ok: true; value: T }
export type Err<E extends string = string> = { ok: false; error: E; detail?: unknown }
export type Result<T, E extends string = string> = Ok<T> | Err<E>

export const ok = <T>(value: T): Ok<T> => ({ ok: true, value })
export const err = <E extends string>(error: E, detail?: unknown): Err<E> => ({ ok: false, error, detail })
```

`packages/contracts/src/schemas.ts`:
```ts
import { z } from "zod"

export const TaskCreate = z.object({ title: z.string().min(1) })
export type TaskCreate = z.infer<typeof TaskCreate>

export const Task = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  done: z.boolean(),
  createdAt: z.string()
})
export type Task = z.infer<typeof Task>

export const TaskList = z.array(Task)
export type TaskList = z.infer<typeof TaskList>
```

`packages/contracts/src/index.ts`:
```ts
export * from "./result"
export * from "./schemas"
```

### 2-2. `packages/db`（Prisma + SQLite）

`packages/db/package.json`:
```json
{
  "name": "@play/db",
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "echo 'db package has no dev loop'",
    "build": "echo 'db package has no build step'",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "prisma": "prisma",
    "generate": "prisma generate",
    "migrate": "prisma migrate dev"
  },
  "dependencies": {
    "@prisma/client": "^5.19.0"
  },
  "devDependencies": {
    "prisma": "^5.19.0",
    "typescript": "^5.6.3"
  }
}
```

`packages/db/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",
  "include": ["./**/*.ts"]
}
```

`packages/db/schema.prisma`:
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Task {
  id        Int      @id @default(autoincrement())
  title     String
  done      Boolean  @default(false)
  createdAt DateTime @default(now())
}
```

---

## 3. アプリ作成（server / web）

```bash
mkdir -p apps/server/src apps/web/src
```

### 3-1. `apps/server`（Hono API + 静的配信）

`apps/server/package.json`:
```json
{
  "name": "@play/server",
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc -p tsconfig.json",
    "typecheck": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "@hono/node-server": "^1.13.6",
    "hono": "^4.5.7",
    "@play/contracts": "workspace:*",
    "@play/db": "workspace:*",
    "@prisma/client": "^5.19.0",
    "sirv": "^3.0.0"
  },
  "devDependencies": {
    "tsx": "^4.19.1",
    "typescript": "^5.6.3"
  }
}
```

`apps/server/tsconfig.json`:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": { "outDir": "dist" },
  "include": ["src"]
}
```

`apps/server/src/routes/tasks.ts`:
```ts
import type { Context } from "hono"
import { TaskCreate, TaskList } from "@play/contracts"
import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

export async function listTasks(c: Context) {
  const rows = await prisma.task.findMany({ orderBy: { id: "desc" } })
  const list = rows.map(r => ({ id: r.id, title: r.title, done: r.done, createdAt: r.createdAt.toISOString() }))
  return c.json(TaskList.parse(list))
}

export async function createTask(c: Context) {
  const body = await c.req.json().catch(() => ({}))
  const parsed = TaskCreate.safeParse(body)
  if (!parsed.success) return c.json({ error: "BadRequest", detail: parsed.error.flatten() }, 400)
  const { title } = parsed.data
  const row = await prisma.task.create({ data: { title } })
  return c.json({ id: row.id, title: row.title, done: row.done, createdAt: row.createdAt.toISOString() }, 201)
}

export async function toggleTask(c: Context) {
  const id = Number(c.req.param("id"))
  if (!Number.isInteger(id)) return c.json({ error: "BadRequest" }, 400)
  const row = await prisma.task.update({ where: { id }, data: { done: { set: true } } }).catch(() => null)
  if (!row) return c.json({ error: "NotFound" }, 404)
  return c.json({ ok: true })
}
```

`apps/server/src/server.ts`:
```ts
import { serve } from "@hono/node-server"
import { Hono } from "hono"
import { cors } from "hono/cors"
import { logger } from "hono/logger"
import { createTask, listTasks, toggleTask } from "./routes/tasks"
import sirv from "sirv"

const app = new Hono()

app.use("*", logger())
app.use("/api/*", cors())

app.get("/api/health", (c) => c.json({ ok: true }))
app.get("/api/tasks", listTasks)
app.post("/api/tasks", createTask)
app.post("/api/tasks/:id/toggle", toggleTask)

app.use("/*", sirv("../web/dist", { single: true }))

const port = Number(process.env.PORT || 8787)
console.log(`Server http://localhost:${port}`)
serve({ fetch: app.fetch, port })
```

### 3-2. `apps/web`（Vite + React + Tailwind + DaisyUI）

`apps/web/package.json`:
```json
{
  "name": "@play/web",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "typecheck": "tsc -p tsconfig.json"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "daisyui": "^4.12.10"
  },
  "devDependencies": {
    "typescript": "^5.6.3",
    "vite": "^5.4.10",
    "@types/react": "^18.3.9",
    "@types/react-dom": "^18.3.0",
    "tailwindcss": "^3.4.14",
    "postcss": "^8.4.47",
    "autoprefixer": "^10.4.20"
  }
}
```

`apps/web/vite.config.ts`:
```ts
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://localhost:8787" } },
  build: { outDir: "dist" }
})
```

`apps/web/tailwind.config.ts`:
```ts
import daisyui from "daisyui"
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: {} },
  plugins: [daisyui]
}
```

`apps/web/postcss.config.js`:
```js
export default { plugins: { tailwindcss: {}, autoprefixer: {} } }
```

`apps/web/src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

`apps/web/index.html`:
```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>TS Playground</title>
  </head>
  <body class="min-h-screen bg-base-200">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`apps/web/src/api.ts`:
```ts
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init)
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}
```

`apps/web/src/App.tsx`:
```tsx
import { useEffect, useState } from "react"
import { api } from "./api"

type Task = { id: number; title: string; done: boolean; createdAt: string }

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [title, setTitle] = useState("")

  const reload = () => api<Task[]>("/api/tasks").then(setTasks)
  useEffect(() => { reload() }, [])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    if (!title) return
    await api("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    })
    setTitle("")
    reload()
  }

  async function toggle(id: number) {
    await api(`/api/tasks/${id}/toggle`, { method: "POST" })
    reload()
  }

  return (
    <main className="container mx-auto p-6 max-w-2xl">
      <h1 className="text-3xl font-bold mb-4">TypeScript Playground</h1>

      <form onSubmit={add} className="flex gap-2 mb-6">
        <input className="input input-bordered flex-1" placeholder="new task" value={title} onChange={e => setTitle(e.target.value)} />
        <button className="btn btn-primary" type="submit">Add</button>
      </form>

      <ul className="space-y-2">
        {tasks.map(t => (
          <li key={t.id} className="card bg-base-100 shadow">
            <div className="card-body flex-row items-center justify-between">
              <div>
                <div className={`font-medium ${t.done ? "line-through opacity-60" : ""}`}>{t.title}</div>
                <div className="text-xs opacity-60">{new Date(t.createdAt).toLocaleString()}</div>
              </div>
              <button className="btn btn-sm" onClick={() => toggle(t.id)} disabled={t.done}>
                {t.done ? "Done" : "Mark done"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  )
}
```

`apps/web/src/main.tsx`:
```tsx
import React from "react"
import { createRoot } from "react-dom/client"
import App from "./App"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

---

## 4. 依存インストール & DB 初期化

```bash
pnpm i
pnpm db:gen
pnpm db:migrate --name init
```

---

## 5. 開発起動

```bash
pnpm dev
# Web: http://localhost:5173
# API: http://localhost:8787
```

- Vite は `/api` を Hono にプロキシ（`vite.config.ts` 参照）
- 本番ビルドを試す場合：
  ```bash
  pnpm -C apps/web build
  pnpm -C apps/server dev   # / にアクセスすると Hono が dist を配信
  ```

---

## 6. 次の学び（オプション）

- tRPC を `apps/server` に導入し、`packages/contracts` の Zod を流用
- `zod-to-openapi` / `trpc-openapi` で定義生成 → クライアント自動生成
- Result 型をサービス層に徹底し、例外を境界でのみ扱う
- PWA 化（`manifest.json`＋`service worker`）でローカルアプリっぽく
- Cloudflare / Supabase へ移行して公開に備える
