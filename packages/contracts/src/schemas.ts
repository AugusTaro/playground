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
