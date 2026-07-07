import mongoose from 'mongoose';

const exportSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    format: { type: String, enum: ['json', 'csv', 'xml', 'excel'], default: 'json' },
    rowCount: { type: Number, default: 0 },
    sizeBytes: { type: Number, default: 0 },
    sourceUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

exportSchema.index({ owner: 1, createdAt: -1 });

export const ExportRecord = mongoose.model('ExportRecord', exportSchema);
