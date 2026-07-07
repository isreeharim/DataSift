import { HistoryEntry } from '../models/HistoryEntry.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listHistory = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const filter = { owner: req.user._id };
  if (req.query.favorite === 'true') filter.favorite = true;

  const entries = await HistoryEntry.find(filter).sort({ createdAt: -1 }).limit(limit);
  res.json({ entries });
});

export const deleteHistory = asyncHandler(async (req, res) => {
  const result = await HistoryEntry.deleteOne({ _id: req.params.id, owner: req.user._id });
  if (result.deletedCount === 0) throw ApiError.notFound('History entry not found');
  res.json({ message: 'History entry deleted' });
});

export const clearHistory = asyncHandler(async (req, res) => {
  await HistoryEntry.deleteMany({ owner: req.user._id, favorite: { $ne: true } });
  res.json({ message: 'History cleared' });
});

export const toggleFavorite = asyncHandler(async (req, res) => {
  const entry = await HistoryEntry.findOne({ _id: req.params.id, owner: req.user._id });
  if (!entry) throw ApiError.notFound('History entry not found');
  entry.favorite = !entry.favorite;
  await entry.save();
  res.json({ entry });
});

export const duplicateHistory = asyncHandler(async (req, res) => {
  const entry = await HistoryEntry.findOne({ _id: req.params.id, owner: req.user._id });
  if (!entry) throw ApiError.notFound('History entry not found');

  const copy = await HistoryEntry.create({
    owner: req.user._id,
    url: entry.url,
    method: entry.method,
    requestConfig: entry.requestConfig,
    status: 0,
    statusText: 'Not sent',
    ok: false,
  });
  res.status(201).json({ entry: copy });
});
