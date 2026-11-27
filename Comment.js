const { Schema, model } = require('mongoose');
module.exports = model('Comment', new Schema({
  video: { type: Schema.Types.ObjectId, ref: 'Video', required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: [true, 'Comment cannot be empty'], trim: true, maxlength: 500 },
}, { timestamps: true }));
