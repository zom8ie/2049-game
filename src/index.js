const express = require('express');
const path = require('path');
const config = require('./config');
const gameRoutes = require('./routes/gameRoutes');

const app = express();

// Middleware
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/game', gameRoutes);

// Start server
app.listen(config.port, () => {
  console.log(`🎮 2048 Game server running at http://localhost:${config.port}`);
});