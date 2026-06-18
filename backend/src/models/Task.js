import mongoose from 'mongoose';

export const TASK_STATUSES = ['pending', 'in_progress', 'completed', 'overdue'];
export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const attachmentSchema = new mongoose.Schema(
  {
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    url: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: { type: String, enum: TASK_STATUSES, default: 'pending' },
    priority: { type: String, enum: TASK_PRIORITIES, default: 'medium' },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    deadline: { type: Date },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    project: { type: String, default: 'General' },
    tags: [{ type: String }],
    attachments: [attachmentSchema],
    completedAt: { type: Date },
  },
  { timestamps: true }
);

taskSchema.index({ status: 1, deadline: 1 });
taskSchema.index({ assignedTo: 1 });
taskSchema.index({ title: 'text', description: 'text' });

export default mongoose.model('Task', taskSchema);
