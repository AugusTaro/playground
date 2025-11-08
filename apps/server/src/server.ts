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
