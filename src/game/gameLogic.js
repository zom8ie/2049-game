const config = require('../config');

/**
 * Create a new empty board (4x4 grid of zeros).
 */
function createEmptyBoard() {
  return Array.from({ length: config.boardSize }, () =>
    Array.from({ length: config.boardSize }, () => 0)
  );
}

/**
 * Get all empty cell positions on the board.
 */
function getEmptyCells(board) {
  const empty = [];
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      if (board[r][c] === 0) {
        empty.push({ row: r, col: c });
      }
    }
  }
  return empty;
}

/**
 * Add a random tile (2 or 4) to a random empty cell.
 */
function addRandomTile(board) {
  const empty = getEmptyCells(board);
  if (empty.length === 0) return board;

  const { row, col } = empty[Math.floor(Math.random() * empty.length)];
  board[row][col] = Math.random() < 0.9 ? 2 : 2;
  return board;
}

/**
 * Initialize a new game board with two random tiles.
 */
function initBoard() {
  const board = createEmptyBoard();
  addRandomTile(board);
  addRandomTile(board);
  return board;
}

/**
 * Slide and merge a single row to the left.
 * Returns { row: newRow, score: gainedScore, moved: boolean }
 */
function slideRow(row) {
  // Remove zeros
  const filtered = row.filter((v) => v !== 0);
  const newRow = [];
  let score = 0;
  let i = 0;

  while (i < filtered.length) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const merged = filtered[i] * 2;
      newRow.push(merged);
      score += merged;
      i += 2;
    } else {
      newRow.push(filtered[i]);
      i += 1;
    }
  }

  // Pad with zeros
  while (newRow.length < config.boardSize) {
    newRow.push(0);
  }

  const moved = row.some((v, idx) => v !== newRow[idx]);
  return { row: newRow, score, moved };
}

/**
 * Transpose the board (rows ↔ columns).
 */
function transpose(board) {
  return board[0].map((_, col) => board.map((row) => row[col]));
}

/**
 * Reverse each row of the board.
 */
function reverseRows(board) {
  return board.map((row) => [...row].reverse());
}

/**
 * Move the board in a given direction.
 * Returns { board: newBoard, score: gainedScore, moved: boolean, gameOver: boolean, won: boolean }
 */
function move(board, direction) {
  let workingBoard = board.map((row) => [...row]);
  let totalScore = 0;
  let moved = false;

  // Transform board so we always slide rows left
  if (direction === 'up') {
    workingBoard = transpose(workingBoard);
  } else if (direction === 'down') {
    workingBoard = transpose(workingBoard);
    workingBoard = reverseRows(workingBoard);
  } else if (direction === 'right') {
    workingBoard = reverseRows(workingBoard);
  }
  // 'left' — no transformation needed

  // Slide each row
  const newRows = workingBoard.map((row) => {
    const result = slideRow(row);
    totalScore += result.score;
    if (result.moved) moved = true;
    return result.row;
  });

  // Transform back
  if (direction === 'up') {
    workingBoard = transpose(newRows);
  } else if (direction === 'down') {
    workingBoard = reverseRows(newRows);
    workingBoard = transpose(workingBoard);
  } else if (direction === 'right') {
    workingBoard = reverseRows(newRows);
  } else {
    workingBoard = newRows;
  }

  // Check win
  const won = workingBoard.some((row) => row.some((v) => v >= config.winValue));

  // Add random tile if moved
  if (moved) {
    addRandomTile(workingBoard);
  }

  // Check game over
  const gameOver = !moved && getEmptyCells(workingBoard).length === 0 && !canMerge(workingBoard);

  return {
    board: workingBoard,
    score: totalScore,
    moved,
    gameOver,
    won,
  };
}

/**
 * Check if any adjacent tiles can be merged.
 */
function canMerge(board) {
  for (let r = 0; r < board.length; r++) {
    for (let c = 0; c < board[r].length; c++) {
      const val = board[r][c];
      if (c + 1 < board[r].length && board[r][c + 1] === val) return true;
      if (r + 1 < board.length && board[r + 1][c] === val) return true;
    }
  }
  return false;
}

module.exports = {
  initBoard,
  move,
  createEmptyBoard,
  addRandomTile,
};