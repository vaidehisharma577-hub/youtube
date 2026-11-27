const { Schema, model } = require('mongoose');
const bcrypt = require('bcrypt');
const userSchema = new Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, match: [/.+@.+\..+/, 'Invalid email'] },
  password: { type: String, required: true, minlength: [6, 'Password must be 6+ characters'], select: false },
  role: { type: String, enum: ['viewer', 'creator', 'admin'], default: 'viewer' },
  refreshToken: { type: String, select: false },
  subscriptions: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  watchLater: [{ type: Schema.Types.ObjectId, ref: 'Video' }],
  history: [{ video: { type: Schema.Types.ObjectId, ref: 'Video' }, at: { type: Date, default: Date.now } }],
}, { timestamps: true });
userSchema.pre('save', async function (next) {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10);
  next();
});
userSchema.methods.matches = function (plain) { return bcrypt.compare(plain, this.password); };
module.exports = model('User', userSchema);
