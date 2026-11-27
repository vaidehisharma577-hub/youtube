const { Schema, model } = require('mongoose');
module.exports = model('Playlist', new Schema({
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  videos: [{ type: Schema.Types.ObjectId, ref: 'Video' }],
}, { timestamps: true }));
