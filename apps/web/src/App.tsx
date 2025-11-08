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
