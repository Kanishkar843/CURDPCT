import { Router } from 'express';
import { z } from 'zod';
import { Task } from './models/Task.js';
import { requireAuth } from './auth.js';

const taskInput = z
  .object({
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).default(''),
    dueDate: z.iso.date().nullable().default(null),
    status: z.enum(['todo', 'in-progress', 'done']).default('todo'),
  })
  .strict();

export function tasksRouter(config) {
  const router = Router();
  router.use(requireAuth(config));
  router.param('id', (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ error: 'Invalid task ID.' });
    next();
  });
  router.get('/', async (req, res) => {
    res.json({ tasks: await Task.find({ owner: req.user.id }).sort({ createdAt: -1 }).lean() });
  });
  const validate = (req, res, next) => {
    const parsed = taskInput.safeParse(req.body);
    if (!parsed.success)
      return res
        .status(400)
        .json({
          error: 'Check the title, description, due date and status.',
          fields: parsed.error.flatten().fieldErrors,
        });
    req.taskData = parsed.data;
    next();
  };
  router.post('/', validate, async (req, res) => {
    const task = await Task.create({ ...req.taskData, owner: req.user.id });
    res.status(201).json({ task });
  });
  router.put('/:id', validate, async (req, res) => {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, owner: req.user.id },
      req.taskData,
      { new: true, runValidators: true },
    );
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    res.json({ task });
  });
  router.delete('/:id', async (req, res) => {
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    res.status(204).end();
  });
  return router;
}
