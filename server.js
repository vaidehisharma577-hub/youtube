require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { Server } = require('socket.io');
const events = require('./events');
const errorHandler = require('./middleware/error');

const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((o) => o.trim()); // comma-separated list
const app = express();
app.set('trust proxy', 1);
app.use(cors({ origin: origins }));
app.use(express.json());
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/videos', require('./routes/videos'));
app.use('/api/users', require('./routes/users'));
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));
app.use(errorHandler);

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: origins } });
io.on('connection', (socket) => socket.on('join', (videoId) => socket.join(videoId)));
events.on('comment', (c) => io.to(String(c.video)).emit('comment', c)); // EventEmitter -> Socket.IO

['MONGO_URI', 'JWT_SECRET', 'JWT_REFRESH_SECRET'].forEach((k) => { if (!process.env[k]) { console.error('Missing env var: ' + k); process.exit(1); } });
mongoose.connect(process.env.MONGO_URI).then(() => {
  console.log('MongoDB connected');
  server.listen(process.env.PORT || 5000, () => console.log('API on port ' + (process.env.PORT || 5000)));
}).catch((e) => { console.error('DB connection failed:', e.message); process.exit(1); });
