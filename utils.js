class AppError extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const catchAsync = (fn) => (req, res, next) => fn(req, res, next).catch(next);
const youtubeId = (url = '') => { const m = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/); return m ? m[1] : null; };
module.exports = { AppError, catchAsync, youtubeId };
