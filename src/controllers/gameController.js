const gameLogic = require('../game/gameLogic');

// In-memory game sessions
const sessions = {};

/**
 * POST /api/game/init
 * Create a new game session.
 */
function initGame(req, res) {
  const sessionId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const board = gameLogic.initBoard();

  sessions[sessionId] = {
    board,
    score: 0,
    gameOver: false,
    won: false,
  };

  res.json({
    sessionId,
    board,
    score: 0,
    gameOver: false,
    won: false,
  });
}

/**
 * POST /api/game/move
 * Make a move in a game session.
 * Body: { sessionId: string, direction: "up"|"down"|"left"|"right" }
 */
function makeMove(req, res) {
  const { sessionId, direction } = req.body;

  if (!sessionId || !sessions[sessionId]) {
    return res.status(400).json({ error: 'Invalid or missing sessionId' });
  }

  const validDirections = ['up', 'down', 'left', 'right'];
  if (!direction || !validDirections.includes(direction)) {
    return res.status(400).json({ error: 'Invalid direction. Use: up, down, left, right' });
  }

  const session = sessions[sessionId];

  if (session.gameOver) {
    return res.status(400).json({ error: 'Game is already over' });
  }

  const result = gameLogic.move(session.board, direction);

  session.board = result.board;
  session.score += result.score;
  session.gameOver = result.gameOver;
  session.won = session.won || result.won;

  res.json({
    sessionId,
    board: result.board,
    score: session.score,
    gameOver: session.gameOver,
    won: session.won,
    moved: result.moved,
  });
}

module.exports = {
  initGame,
  makeMove,
};