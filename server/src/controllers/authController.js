import { User } from '../models/User.js';
import { Template } from '../models/Template.js';
import { HistoryEntry } from '../models/HistoryEntry.js';
import { ExportRecord } from '../models/ExportRecord.js';
import { signToken } from '../utils/token.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function issueToken(user) {
  return signToken({ sub: user._id.toString() });
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with that email already exists');

  const user = new User({ name, email });
  await user.setPassword(password);
  await user.save();

  const token = issueToken(user);
  res.status(201).json({ token, user: user.toSafeJSON() });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const match = await user.comparePassword(password);
  if (!match) throw ApiError.unauthorized('Invalid email or password');

  const token = issueToken(user);
  res.json({ token, user: user.toSafeJSON() });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, settings } = req.body;
  const user = req.user;

  if (email && email !== user.email) {
    const taken = await User.findOne({ email });
    if (taken) throw ApiError.conflict('An account with that email already exists');
    user.email = email;
  }
  if (name) user.name = name;
  if (settings) user.settings = { ...user.settings.toObject(), ...settings };

  await user.save();
  res.json({ user: user.toSafeJSON() });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const match = await user.comparePassword(currentPassword);
  if (!match) throw ApiError.badRequest('Current password is incorrect');

  await user.setPassword(newPassword);
  await user.save();
  res.json({ message: 'Password updated successfully' });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  await Promise.all([
    Template.deleteMany({ owner: userId }),
    HistoryEntry.deleteMany({ owner: userId }),
    ExportRecord.deleteMany({ owner: userId }),
    User.deleteOne({ _id: userId }),
  ]);
  res.json({ message: 'Account deleted' });
});
