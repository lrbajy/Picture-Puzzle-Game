// Variables
let imageURL = null;
let size = 4;

let tiles = [];
let emptyIndex;

let moveCount = 0;
let timerInterval = null;
let elapsed = 0;

let gameActive = false;
let bestTimes = {};


// Elements
const board = document.getElementById('board');
const noImgMsg = document.getElementById('no-img-msg');

const statsRow = document.getElementById('stats-row');
const statMoves = document.getElementById('stat-moves');
const statTime = document.getElementById('stat-time');
const statBest = document.getElementById('stat-best');

const winBanner = document.getElementById('win-banner');
const winMsg = document.getElementById('win-msg');
const winDetail = document.getElementById('win-detail');

const previewToggle = document.getElementById('preview-toggle');
const previewOverlay = document.getElementById('preview-overlay');
const previewImg = document.getElementById('preview-img');

const shuffleBtn = document.getElementById('shuffle-btn');

const numToggle = document.getElementById('num-toggle');
const hintToggle = document.getElementById('hint-toggle');


// Upload image
document.getElementById('upload').addEventListener('change', function () {

  if (this.files[0]) {

    document.getElementById('fname').textContent =
      this.files[0].name.slice(0, 22);

  }

});


// Change grid size
document.getElementById('size-group').addEventListener('click', function (e) {

  const btn = e.target.closest('.size-btn');

  if (!btn) return;

  size = parseInt(btn.dataset.size);

  document.querySelectorAll('.size-btn').forEach(button => {

    button.classList.toggle('active', button === btn);

  });

});


// Show numbers
numToggle.addEventListener('change', function () {

  document.querySelectorAll('.tile .num').forEach(num => {

    num.style.display = this.checked ? 'block' : 'none';

  });

});


// Show hints
hintToggle.addEventListener('change', renderBoard);


// Start game
function startGame() {

  const file = document.getElementById('upload').files[0];

  if (!file) {

    noImgMsg.innerHTML = `
      <i 
        class="ti ti-alert-circle"
        aria-hidden="true"
        style="font-size:28px;color:var(--accent)"
      ></i>

      <span>please choose an image first</span>
    `;

    return;
  }

  // Remove old image
  if (imageURL) {

    URL.revokeObjectURL(imageURL);

  }

  imageURL = URL.createObjectURL(file);

  previewImg.src = imageURL;

  createPuzzle();

}


// Create puzzle
function createPuzzle() {

  winBanner.classList.remove('show');

  moveCount = 0;
  elapsed = 0;

  clearInterval(timerInterval);

  statMoves.textContent = '0';
  statTime.textContent = '0:00';

  // Create tiles
  tiles = Array.from(
    { length: size * size },
    (_, i) => i
  );

  // Shuffle tiles
  do {

    shuffle(tiles);

  } while (!isSolvable(tiles));

  emptyIndex = tiles.indexOf(size * size - 1);

  gameActive = true;

  noImgMsg.style.display = 'none';
  board.style.display = 'grid';

  statsRow.style.display = 'flex';

  previewToggle.style.display = 'block';
  previewOverlay.style.display = 'block';

  shuffleBtn.style.display = 'inline-flex';

  const tileSize = Math.min(
    100,
    Math.floor(360 / size)
  );

  document.documentElement.style.setProperty(
    '--tile-size',
    tileSize + 'px'
  );

  board.style.gridTemplateColumns =
    `repeat(${size}, ${tileSize}px)`;

  renderBoard();

  // Start timer
  timerInterval = setInterval(() => {

    if (!gameActive) return;

    elapsed++;

    const m = Math.floor(elapsed / 60);
    const s = elapsed % 60;

    statTime.textContent =
      m + ':' + String(s).padStart(2, '0');

  }, 1000);

}


// Draw board
function renderBoard() {

  board.innerHTML = '';

  const tileSize = parseInt(
    getComputedStyle(document.documentElement)
      .getPropertyValue('--tile-size')
  );

  const showHints = hintToggle.checked;
  const showNums = numToggle.checked;

  const movable = getMovable();

  tiles.forEach((num, index) => {

    const tile = document.createElement('div');

    tile.className =
      'tile' +
      (num === size * size - 1 ? ' empty' : '') +
      (showHints && movable.has(index)
        ? ' can-move'
        : '');

    tile.style.width = tileSize + 'px';
    tile.style.height = tileSize + 'px';

    // Skip empty tile
    if (num !== size * size - 1) {

      const col = num % size;
      const row = Math.floor(num / size);

      tile.style.backgroundImage = `url(${imageURL})`;

      tile.style.backgroundSize =
        `${tileSize * size}px ${tileSize * size}px`;

      tile.style.backgroundPosition =
        `${-col * tileSize}px ${-row * tileSize}px`;

      // Tile number
      const numEl = document.createElement('span');

      numEl.className = 'num';
      numEl.textContent = num + 1;

      numEl.style.display =
        showNums ? 'block' : 'none';

      tile.appendChild(numEl);

      // Move tile
      tile.addEventListener('click', () => {

        moveTile(index);

      });

    }

    board.appendChild(tile);

  });

}


// Get movable tiles
function getMovable() {

  const set = new Set();

  const er = Math.floor(emptyIndex / size);
  const ec = emptyIndex % size;

  tiles.forEach((_, i) => {

    const r = Math.floor(i / size);
    const c = i % size;

    const isAdjacent =
      (
        r === er &&
        Math.abs(c - ec) === 1
      ) ||
      (
        c === ec &&
        Math.abs(r - er) === 1
      );

    if (isAdjacent) {

      set.add(i);

    }

  });

  return set;

}


// Move tile
function moveTile(index) {

  if (!gameActive) return;

  const movable = getMovable();

  if (!movable.has(index)) return;

  // Swap tiles
  [tiles[index], tiles[emptyIndex]] = [
    tiles[emptyIndex],
    tiles[index]
  ];

  emptyIndex = index;

  moveCount++;

  statMoves.textContent = moveCount;

  renderBoard();

  if (checkWin()) {

    handleWin();

  }

}


// Check win
function checkWin() {

  return tiles.every((value, index) => {

    return value === index;

  });

}


// Win game
function handleWin() {

  gameActive = false;

  clearInterval(timerInterval);

  const key = size;
  const prev = bestTimes[key];

  // Save best time
  if (!prev || elapsed < prev) {

    bestTimes[key] = elapsed;

    statBest.textContent =
      formatTime(elapsed);

  }

  const m = Math.floor(elapsed / 60);
  const s = elapsed % 60;

  winMsg.textContent =
    `puzzle solved in ${moveCount} moves!`;

  winDetail.textContent =
    `time: ${m}:${String(s).padStart(2, '0')} · grid: ${size}×${size}`;

  winBanner.classList.add('show');

}


// Format timer
function formatTime(t) {

  return (
    Math.floor(t / 60) +
    ':' +
    String(t % 60).padStart(2, '0')
  );

}


// Shuffle board
function shuffleBoard() {

  do {

    shuffle(tiles);

  } while (!isSolvable(tiles));

  emptyIndex =
    tiles.indexOf(size * size - 1);

  renderBoard();

}


// Shuffle array
function shuffle(arr) {

  for (let i = arr.length - 1; i > 0; i--) {

    const j = Math.floor(
      Math.random() * (i + 1)
    );

    [arr[i], arr[j]] = [arr[j], arr[i]];

  }

}


// Check solvable
function isSolvable(arr) {

  let inv = 0;

  const n = size;

  for (let i = 0; i < arr.length - 1; i++) {

    for (let j = i + 1; j < arr.length; j++) {

      if (
        arr[i] !== n * n - 1 &&
        arr[j] !== n * n - 1 &&
        arr[i] > arr[j]
      ) {

        inv++;

      }

    }

  }

  const emptyRow =
    Math.floor(arr.indexOf(n * n - 1) / n);

  // Odd grid
  if (n % 2 === 1) {

    return inv % 2 === 0;

  }

  // Even grid
  return (inv + emptyRow) % 2 === 1;

}


// Show preview
function showPreview(show) {

  previewOverlay.classList.toggle(
    'show',
    show
  );

}