import type { Context } from "hono"
import { TaskCreate, TaskList } from "@play/contracts"
import { db, tasks } from "@play/db"
import { desc, eq } from "drizzle-orm"

export async function listTasks(c: Context) {
  const rows = await db.select().from(tasks).orderBy(desc(tasks.id))
  const list = rows.map(r => ({
    id: r.id,
    title: r.title,
    done: r.done,
    createdAt: r.createdAt.toISOString()
  }))
  return c.json(TaskList.parse(list))
}

export async function createTask(c: Context) {
  const body = await c.req.json().catch(() => ({}))
  const parsed = TaskCreate.safeParse(body)
  if (!parsed.success) return c.json({ error: "BadRequest", detail: parsed.error.flatten() }, 400)
  const { title } = parsed.data
  const [row] = await db.insert(tasks).values({ title }).returning()
  return c.json({
    id: row.id,
    title: row.title,
    done: row.done,
    createdAt: row.createdAt.toISOString()
  }, 201)
}

export async function toggleTask(c: Context) {
  const id = Number(c.req.param("id"))
  if (!Number.isInteger(id)) return c.json({ error: "BadRequest" }, 400)
  const [row] = await db.update(tasks)
    .set({ done: true })
    .where(eq(tasks.id, id))
    .returning()
    .catch(() => [null])
  if (!row) return c.json({ error: "NotFound" }, 404)
  return c.json({ ok: true })
}
