const Comment = require('../models/Comment');
const Playlist = require('../models/Playlist');
const User = require('../models/User');
const Video = require('../models/Video');
const events = require('../events');
const { AppError, catchAsync } = require('../utils');

exports.comments = catchAsync(async (req, res) => res.json(await Comment.find({ video: req.params.id }).populate('user', 'name').sort('-createdAt')));
exports.addComment = catchAsync(async (req, res) => {
  const c = await (await Comment.create({ video: req.params.id, user: req.user._id, text: req.body.text })).populate('user', 'name');
  events.emit('comment', c); res.status(201).json(c);
});
exports.subscribe = catchAsync(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) throw new AppError('You cannot subscribe to yourself');
  const on = req.user.subscriptions.some((s) => String(s) === req.params.id);
  await User.updateOne({ _id: req.user._id }, on ? { $pull: { subscriptions: req.params.id } } : { $addToSet: { subscriptions: req.params.id } });
  res.json({ subscribed: !on });
});
exports.watchLater = catchAsync(async (req, res) => {
  const on = req.user.watchLater.some((s) => String(s) === req.params.id);
  await User.updateOne({ _id: req.user._id }, on ? { $pull: { watchLater: req.params.id } } : { $addToSet: { watchLater: req.params.id } });
  res.json({ saved: !on });
});
exports.myWatchLater = catchAsync(async (req, res) => res.json((await User.findById(req.user._id).populate({ path: 'watchLater', select: '-likes', populate: { path: 'channel', select: 'name' } })).watchLater));
exports.playlists = catchAsync(async (req, res) => res.json(await Playlist.find({ owner: req.user._id }).populate({ path: 'videos', select: '-likes', populate: { path: 'channel', select: 'name' } })));
exports.createPlaylist = catchAsync(async (req, res) => res.status(201).json(await Playlist.create({ owner: req.user._id, name: req.body.name })));
exports.addToPlaylist = catchAsync(async (req, res) => {
  if (!(await Video.exists({ _id: req.params.videoId }))) throw new AppError('Video not found', 404);
  const p = await Playlist.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, { $addToSet: { videos: req.params.videoId } }, { new: true });
  if (!p) throw new AppError('Playlist not found', 404);
  res.json(p);
});
exports.channel = catchAsync(async (req, res) => {
  const u = await User.findById(req.params.id).select('name createdAt');
  if (!u) throw new AppError('Channel not found', 404);
  const [subscribers, videos] = await Promise.all([
    User.countDocuments({ subscriptions: u._id }),
    Video.find({ channel: u._id }).select('-likes').populate('channel', 'name').sort('-createdAt'),
  ]);
  res.json({ user: u, subscribers, videos, subscribed: !!req.user && req.user.subscriptions.some((s) => String(s) === String(u._id)) });
});
exports.feed = catchAsync(async (req, res) =>
  res.json(await Video.find({ channel: { $in: req.user.subscriptions } }).select('-likes').populate('channel', 'name').sort('-createdAt').limit(40)));
