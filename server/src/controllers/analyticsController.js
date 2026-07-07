import { HistoryEntry } from '../models/HistoryEntry.js';
import { Template } from '../models/Template.js';
import { ExportRecord } from '../models/ExportRecord.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const summary = asyncHandler(async (req, res) => {
  const owner = req.user._id;

  const [totalRequests, successfulRequests, failedRequests, templates, exports, recent] =
    await Promise.all([
      HistoryEntry.countDocuments({ owner }),
      HistoryEntry.countDocuments({ owner, ok: true }),
      HistoryEntry.countDocuments({ owner, ok: false }),
      Template.countDocuments({ owner }),
      ExportRecord.countDocuments({ owner }),
      HistoryEntry.find({ owner }).sort({ createdAt: -1 }).limit(5),
    ]);

  // Average response time across successful requests.
  const avgAgg = await HistoryEntry.aggregate([
    { $match: { owner, ok: true } },
    { $group: { _id: null, avg: { $avg: '$timeMs' } } },
  ]);
  const avgResponseMs = Math.round(avgAgg[0]?.avg || 0);

  res.json({
    summary: {
      totalRequests,
      successfulRequests,
      failedRequests,
      templates,
      exports,
      avgResponseMs,
    },
    recent,
  });
});

export const recordExport = asyncHandler(async (req, res) => {
  const record = await ExportRecord.create({ ...req.body, owner: req.user._id });
  res.status(201).json({ record });
});

export const listExports = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const records = await ExportRecord.find({ owner: req.user._id })
    .sort({ createdAt: -1 })
    .limit(limit);
  res.json({ records });
});
