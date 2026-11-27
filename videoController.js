const Video = require('../models/Video');
const User = require('../models/User');
const { AppError, catchAsync, youtubeId } = require('../utils');

exports.list = catchAsync(async (req, res) => {
  const { q, tag, channel } = req.query, filter = {};
  if (q) filter.$or = [{ title: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }, { tags: q.toLowerCase() }];
  if (tag) filter.tags = tag.toLowerCase();
  if (channel) filter.channel = channel;
  res.json(await Video.find(filter).select('-likes').populate('channel', 'name').sort('-createdAt').limit(50));
});
exports.get = catchAsync(async (req, res) => {
  const v = await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } }, { new: true }).populate('channel', 'name');
  if (!v) throw new AppError('Video not found', 404);
  if (req.user) { // watch history powers "Continue watching"
    await User.updateOne({ _id: req.user._id }, { $pull: { history: { video: v._id } } });
    await User.updateOne({ _id: req.user._id }, { $push: { history: { $each: [{ video: v._id }], $slice: -30 } } });
  }
  const o = v.toObject(); o.likeCount = v.likes.length; delete o.likes;
  const me = req.user, same = (a, b) => String(a) === String(b);
  o.liked = !!me && v.likes.some((u) => same(u, me._id));
  o.saved = !!me && me.watchLater.some((x) => same(x, v._id));
  o.subscribed = !!me && me.subscriptions.some((x) => same(x, v.channel._id));
  res.json(o);
});
exports.create = catchAsync(async (req, res) => {
  const id = youtubeId(req.body.url);
  if (!id) throw new AppError('Enter a valid YouTube link');
  const tags = (req.body.tags || '').split(',').map((t) => t.trim()).filter(Boolean);
  res.status(201).json(await Video.create({ title: req.body.title, description: req.body.description, youtubeId: id, tags, channel: req.user._id }));
});
exports.remove = catchAsync(async (req, res) => {
  const v = await Video.findById(req.params.id);
  if (!v) throw new AppError('Video not found', 404);
  if (String(v.channel) !== String(req.user._id) && req.user.role !== 'admin') throw new AppError('Not your video', 403);
  await v.deleteOne(); res.status(204).end();
});
exports.like = catchAsync(async (req, res) => {
  const v = await Video.findById(req.params.id);
  if (!v) throw new AppError('Video not found', 404);
  const liked = v.likes.some((u) => String(u) === String(req.user._id));
  await Video.updateOne({ _id: v._id }, liked ? { $pull: { likes: req.user._id } } : { $addToSet: { likes: req.user._id } });
  res.json({ liked: !liked, likes: v.likes.length + (liked ? -1 : 1) });
});
exports.dashboard = catchAsync(async (req, res) => {
  const videos = await Video.aggregate([
    { $match: { channel: req.user._id } },
    { $project: { title: 1, views: 1, likes: { $size: '$likes' } } },
    { $sort: { views: -1 } },
  ]);
  const totals = videos.reduce((t, v) => ({ views: t.views + v.views, likes: t.likes + v.likes }), { views: 0, likes: 0 });
  res.json({ totals, videos });
});
exports.continueWatching = catchAsync(async (req, res) => {
  const u = await User.findById(req.user._id).populate({ path: 'history.video', populate: { path: 'channel', select: 'name' } });
  res.json(u.history.filter((h) => h.video).reverse().slice(0, 10).map((h) => h.video));
});
exports.related = catchAsync(async (req, res) => {
  const v = await Video.findById(req.params.id);
  if (!v) throw new AppError('Video not found', 404);
  const q = (f) => Video.find(f).select('-likes').populate('channel', 'name');
  let list = await q({ _id: { $ne: v._id }, tags: { $in: v.tags } }).limit(8);
  if (list.length < 8) list = list.concat(await q({ _id: { $nin: [v._id, ...list.map((x) => x._id)] } }).sort('-views').limit(8 - list.length));
  res.json(list);
});
exports.history = catchAsync(async (req, res) => {
  const u = await User.findById(req.user._id).populate({ path: 'history.video', select: '-likes', populate: { path: 'channel', select: 'name' } });
  res.json(u.history.filter((h) => h.video).reverse().map((h) => h.video));
});
