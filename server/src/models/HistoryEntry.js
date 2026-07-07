import mongoose from 'mongoose';
import { requestConfigSchema } from './Template.js';

const historySchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    url: { type: String, required: true },
    method: { type: String, required: true },
    status: { type: Number, default: 0 },
    statusText: { type: String, default: '' },
    ok: { type: Boolean, default: false },
    timeMs: { type: Number, default: 0 },
    sizeBytes: { type: Number, default: 0 },
    error: { type: String, default: '' },
    favorite: { type: Boolean, default: false },
    requestConfig: { type: requestConfigSchema, default: () => ({}) },
  },
  { timestamps: true }
);

historySchema.index({ owner: 1, createdAt: -1 });

export const HistoryEntry = mongoose.model('HistoryEntry', historySchema);
