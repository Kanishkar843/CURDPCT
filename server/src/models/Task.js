import mongoose from 'mongoose';
const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, default: '', maxlength: 2000 },
    dueDate: { type: Date, default: null },
    status: { type: String, enum: ['todo', 'in-progress', 'done'], default: 'todo' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);
taskSchema.index({ owner: 1, createdAt: -1 });
export const Task = mongoose.model('Task', taskSchema);
