const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { AppError, catchAsync } = require('../utils');
const issue = async (u) => {
  const accessToken = jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '15m' });
  const refreshToken = jwt.sign({ id: u._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });
  await User.updateOne({ _id: u._id }, { refreshToken });
  return { accessToken, refreshToken, user: { id: u._id, name: u.name, email: u.email, role: u.role } };
};
exports.register = catchAsync(async (req, res) => {
  const { name, email, password, role } = req.body;
  const u = await User.create({ name, email, password, role: role === 'creator' ? 'creator' : 'viewer' }); // admin cannot be self-assigned
  res.status(201).json(await issue(u));
});
exports.login = catchAsync(async (req, res) => {
  const u = await User.findOne({ email: req.body.email }).select('+password');
  if (!u || !(await u.matches(req.body.password || ''))) throw new AppError('Wrong email or password', 401);
  res.json(await issue(u));
});
exports.refresh = catchAsync(async (req, res) => {
  const { id } = jwt.verify(req.body.refreshToken || '', process.env.JWT_REFRESH_SECRET);
  const u = await User.findById(id).select('+refreshToken');
  if (!u || u.refreshToken !== req.body.refreshToken) throw new AppError('Invalid refresh token', 401);
  res.json(await issue(u));
});
exports.logout = catchAsync(async (req, res) => { await User.updateOne({ _id: req.user._id }, { $unset: { refreshToken: 1 } }); res.json({ message: 'Logged out' }); });
exports.me = (req, res) => res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role });
