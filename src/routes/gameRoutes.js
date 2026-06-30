const express = require('express');
const router = express.Router();
const gameController = require('../controllers/gameController');

router.post('/init', gameController.initGame);
router.post('/move', gameController.makeMove);

module.exports = router;