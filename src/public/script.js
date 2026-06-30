let sessionId = null;
let currentBoard = null;
let currentScore = 0;
let prevBoard = null;
let prevDirection = null;
let moveCounter = 0;

// Store cell styles keyed by cell position
const cellStyles = {};

const BOARD_SIZE = 5;
const boardEl = document.getElementById('board');
const scoreEl = document.getElementById('score');
const gameOverOverlay = document.getElementById('game-over-overlay');
const winOverlay = document.getElementById('win-overlay');

// Create board wrapper for overlay positioning
const boardWrapper = document.createElement('div');
boardWrapper.className = 'board-wrapper';
boardEl.parentNode.insertBefore(boardWrapper, boardEl);
boardWrapper.appendChild(boardEl);
boardWrapper.style.position = 'relative';

async function apiCall(url, body) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function initGame() {
  const data = await apiCall('/api/game/init', {});
  sessionId = data.sessionId;
  currentBoard = data.board;
  currentScore = data.score;
  prevBoard = null;
  prevDirection = null;
  moveCounter = 0;
  // Clear stored cell styles
  for (const key in cellStyles) {
    delete cellStyles[key];
  }
  gameOverOverlay.classList.add('hidden');
  winOverlay.classList.add('hidden');
  renderBoard(true);
  updateScore();
}

async function makeMove(direction) {
  if (!sessionId) return;

  const data = await apiCall('/api/game/move', {
    sessionId,
    direction,
  });

  if (data.error) {
    console.error(data.error);
    return;
  }

  if (!data.moved) return;

  prevBoard = currentBoard.map(row => [...row]);
  prevDirection = direction;
  currentBoard = data.board;
  currentScore = data.score;
  moveCounter++;
  renderBoard(false);
  updateScore();

  if (data.won) {
    winOverlay.classList.remove('hidden');
  } else if (data.gameOver) {
    gameOverOverlay.classList.remove('hidden');
  }
}

function getCellKey(r, c) {
  return `cell-${r}-${c}`;
}

/**
 * Generate a random vibrant HSL color.
 */
function randomColor() {
  const hue = Math.floor(Math.random() * 360);
  const sat = 50 + Math.floor(Math.random() * 40); // 50-90
  const lig = 45 + Math.floor(Math.random() * 30); // 45-75
  return `hsl(${hue}, ${sat}%, ${lig}%)`;
}

function renderBoard(initial) {
  // Build a map of old cell values for animation detection
  const oldValues = {};
  if (prevBoard) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        oldValues[getCellKey(r, c)] = prevBoard[r][c];
      }
    }
  }

  boardEl.innerHTML = '';
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      const value = currentBoard[r][c];
      const key = getCellKey(r, c);
      const oldVal = oldValues[key] || 0;

      if (value !== 0) {
        // Check if this cell had the same value before the move
        const valueUnchanged = !initial && prevBoard && oldVal === value;

        if (valueUnchanged && cellStyles[key]) {
          // Reuse previous styles if the value didn't change
          const prev = cellStyles[key];
          cell.style.backgroundColor = prev.bgColor;
          cell.style.color = prev.textColor;
          cell.style.fontSize = prev.fontSize;

          const textSpan = document.createElement('span');
          textSpan.textContent = value;
          textSpan.style.display = 'inline-block';
          textSpan.style.transform = `rotate(${prev.rotation}deg)`;
          cell.appendChild(textSpan);
        } else {
          // Generate new random styles
          const bgColor = randomColor();
          const textColor = randomColor();
          const baseSize = value >= 1024 ? 22 : value >= 128 ? 28 : 32;
          const variation = Math.floor(Math.random() * 8) - 3; // -3 to +4 (7px range)
          const fontSize = `${baseSize + variation}px`;
          const rotation = Math.floor(Math.random() * 361); // 0-360 degrees

          // Store styles for this cell
          cellStyles[key] = {
            bgColor,
            textColor,
            fontSize,
            rotation: `${rotation}`,
          };

          cell.style.backgroundColor = bgColor;
          cell.style.color = textColor;
          cell.style.fontSize = fontSize;

          const textSpan = document.createElement('span');
          textSpan.textContent = value;
          textSpan.style.display = 'inline-block';
          textSpan.style.transform = `rotate(${rotation}deg)`;
          cell.appendChild(textSpan);
        }

        if (!initial && prevBoard) {
          // New tile appeared
          if (oldVal === 0) {
            cell.classList.add('new-tile');
          }
          // Tile merged (value doubled)
          else if (oldVal !== 0 && value === oldVal * 2) {
            cell.classList.add('explode');
            setTimeout(() => cell.classList.add('pop'), 50);
          }
          // Tile slid from another position
          else if (oldVal === 0 && value !== 0) {
            if (prevDirection) {
              cell.classList.add(`slide-${prevDirection}`);
            }
          }
        }
      } else {
        cell.classList.add('empty');
        // Remove stored styles for empty cells
        delete cellStyles[key];
      }
      boardEl.appendChild(cell);
    }
  }
}

function updateScore() {
  scoreEl.textContent = currentScore;
}

// Keyboard controls
document.addEventListener('keydown', (e) => {
  const keyMap = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
  };
  const direction = keyMap[e.key];
  if (direction) {
    e.preventDefault();
    makeMove(direction);
  }
});

// Touch / swipe controls
let touchStartX = 0;
let touchStartY = 0;

document.addEventListener('touchstart', (e) => {
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
});

document.addEventListener('touchend', (e) => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  const dy = e.changedTouches[0].clientY - touchStartY;
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);

  if (Math.max(absDx, absDy) < 30) return;

  if (absDx > absDy) {
    makeMove(dx > 0 ? 'right' : 'left');
  } else {
    makeMove(dy > 0 ? 'down' : 'up');
  }
});

// Button handlers
document.getElementById('new-game-btn').addEventListener('click', initGame);
document.getElementById('restart-btn').addEventListener('click', initGame);
document.getElementById('restart-win-btn').addEventListener('click', initGame);
document.getElementById('continue-btn').addEventListener('click', () => {
  winOverlay.classList.add('hidden');
});

// Start the game on load
initGame();