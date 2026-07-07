import { Template } from '../models/Template.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listTemplates = asyncHandler(async (req, res) => {
  const templates = await Template.find({ owner: req.user._id }).sort({ updatedAt: -1 });
  res.json({ templates });
});

export const getTemplate = asyncHandler(async (req, res) => {
  const template = await Template.findOne({ _id: req.params.id, owner: req.user._id });
  if (!template) throw ApiError.notFound('Template not found');
  res.json({ template });
});

export const createTemplate = asyncHandler(async (req, res) => {
  const template = await Template.create({ ...req.body, owner: req.user._id });
  res.status(201).json({ template });
});

export const updateTemplate = asyncHandler(async (req, res) => {
  const template = await Template.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!template) throw ApiError.notFound('Template not found');
  res.json({ template });
});

export const deleteTemplate = asyncHandler(async (req, res) => {
  const result = await Template.deleteOne({ _id: req.params.id, owner: req.user._id });
  if (result.deletedCount === 0) throw ApiError.notFound('Template not found');
  res.json({ message: 'Template deleted' });
});
