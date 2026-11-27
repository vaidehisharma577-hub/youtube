// Usage: node scripts/makeAdmin.js user@email.com  (register the user first)
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
mongoose.connect(process.env.MONGO_URI).then(async () => {
  const u = await User.findOneAndUpdate({ email: (process.argv[2] || '').toLowerCase() }, { role: 'admin' }, { new: true });
  console.log(u ? u.email + ' is now admin' : 'User not found');
  process.exit(0);
});
