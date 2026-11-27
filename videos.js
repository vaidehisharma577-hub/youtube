const r = require('express').Router();
const v = require('../controllers/videoController');
const s = require('../controllers/socialController');
const { protect, optionalAuth, restrictTo } = require('../middleware/auth');
r.get('/', v.list);
r.get('/dashboard', protect, restrictTo('creator', 'admin'), v.dashboard); // aggregation
r.get('/continue-watching', protect, v.continueWatching);
r.post('/', protect, restrictTo('creator', 'admin'), v.create);
r.get('/history', protect, v.history);
r.get('/:id', optionalAuth, v.get);
r.get('/:id/related', v.related);
r.delete('/:id', protect, restrictTo('creator', 'admin'), v.remove);
r.post('/:id/like', protect, v.like);
r.post('/:id/watch-later', protect, s.watchLater);
r.get('/:id/comments', s.comments);
r.post('/:id/comments', protect, s.addComment);
module.exports = r;
