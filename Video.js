const { Schema, model } = require('mongoose');
const videoSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, default: '' },
  youtubeId: { type: String, required: true },
  tags: [{ type: String, lowercase: true, trim: true }],
  channel: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  views: { type: Number, default: 0 },
  likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: true });
videoSchema.index({ title: 'text', tags: 'text' });
module.exports = model('Video', videoSchema);
