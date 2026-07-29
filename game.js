const canvas = document.getElementById('tetris');
const context = canvas.getContext('2d');
const nextCanvas = document.getElementById('nextPiece');
const nextCtx = nextCanvas.getContext('2d');

context.scale(20, 20);
nextCtx.scale(20, 20);

const palettes = {
    cyber: [null, '#ff00ff', '#00ffff', '#00ff00', '#ffff00', '#ff0000', '#9d00ff', '#ff8000'],
    retro: [null, '#8bac0f', '#8bac0f', '#306230', '#306230', '#0f380f', '#0f380f', '#306230'],
    volcano: [null, '#ff4500', '#ff8c00', '#ff0000', '#8b0000', '#ffd700', '#ff6347', '#ff7f50']
};
let currentPalette = palettes.cyber;

function createPiece(type) {
    if (type === 'I') return [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]];
    if (type === 'L') return [[0, 2, 0], [0, 2, 0], [0, 2, 2]];
    if (type === 'J') return [[0, 3, 0], [0, 3, 0], [3, 3, 0]];
    if (type === 'O') return [[4, 4], [4, 4]];
    if (type === 'Z') return [[5, 5, 0], [0, 5, 5], [0, 0, 0]];
    if (type === 'S') return [[0, 6, 6], [6, 6, 0], [0, 0, 0]];
    if (type === 'T') return [[0, 7, 0], [7, 7, 7], [0, 0, 0]];
}

function draw() {
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawMatrix(arena, {x: 0, y: 0}, context);
    drawMatrix(player.matrix, player.pos, context);
}

function drawMatrix(matrix, offset, ctx) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                ctx.fillStyle = currentPalette[value];
                ctx.fillRect(x + offset.x, y + offset.y, 1, 1);
                ctx.lineWidth = 0.05;
                ctx.strokeStyle = 'white';
                ctx.strokeRect(x + offset.x, y + offset.y, 1, 1);
            }
        });
    });
}

const arena = Array.from({length: 24}, () => Array(12).fill(0));
const player = { pos: {x: 0, y: 0}, matrix: null, score: 0 };
let nextPiece = createPiece('T');

function playerDrop() {
    player.pos.y++;
    if (collide(arena, player)) {
        player.pos.y--;
        merge(arena, player);
        playerReset();
        arenaSweep();
    }
    dropCounter = 0;
}

function playerMove(dir) {
    player.pos.x += dir;
    if (collide(arena, player)) player.pos.x -= dir;
}

function playerRotate(dir) {
    const pos = player.pos.x;
    let offset = 1;
    rotate(player.matrix, dir);
    while (collide(arena, player)) {
        player.pos.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (offset > player.matrix[0].length) {
            rotate(player.matrix, -dir);
            player.pos.x = pos;
            return;
        }
    }
}

function rotate(matrix, dir) {
    for (let y = 0; y < matrix.length; ++y) {
        for (let x = 0; x < y; ++x) {
            [matrix[x][y], matrix[y][x]] = [matrix[y][x], matrix[x][y]];
        }
    }
    if (dir > 0) matrix.forEach(row => row.reverse()); else matrix.reverse();
}

function collide(arena, player) {
    const [m, o] = [player.matrix, player.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 && (arena[y + o.y] && arena[y + o.y][x + o.x]) !== 0) return true;
        }
    }
    return false;
}

function merge(arena, player) {
    player.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) arena[y + player.pos.y][x + player.pos.x] = value;
        });
    });
}

function arenaSweep() {
    outer: for (let y = arena.length - 1; y > 0; --y) {
        for (let x = 0; x < arena[y].length; ++x) {
            if (arena[y][x] === 0) continue outer;
        }
        const row = arena.splice(y, 1)[0].fill(0);
        arena.unshift(row);
        player.score += 10;
    }
    document.getElementById('score').innerText = player.score;
}

function playerReset() {
    const pieces = 'ILJOTSZ';
    player.matrix = nextPiece;
    nextPiece = createPiece(pieces[pieces.length * Math.random() | 0]);
    player.pos.y = 0;
    player.pos.x = 4;
    if (collide(arena, player)) arena.forEach(row => row.fill(0));
    drawNext();
}

function drawNext() {
    nextCtx.fillStyle = '#000';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    drawMatrix(nextPiece, {x: 1, y: 1}, nextCtx);
}

let dropCounter = 0;
let dropInterval = 600;
let lastTime = 0;
function update(time = 0) {
    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) playerDrop();
    draw();
    requestAnimationFrame(update);
}

// Tiempo
let timeLeft = 120;
setInterval(() => {
    if (timeLeft > 0) {
        timeLeft--;
        const mins = Math.floor(timeLeft / 60);
        const secs = timeLeft % 60;
        document.getElementById('timer').innerText = `${mins}:${secs < 10 ? '0'+secs : secs}`;
    }
}, 1000);

document.addEventListener('keydown', e => {
    if (e.keyCode === 37) playerMove(-1);
    if (e.keyCode === 39) playerMove(1);
    if (e.keyCode === 40) playerDrop();
    if (e.keyCode === 38 || e.keyCode === 90) playerRotate(1);
    if (e.keyCode === 32) { while(!collide(arena, player)) player.pos.y++; player.pos.y--; playerDrop(); }
});

document.getElementById('difficulty').addEventListener('change', (e) => dropInterval = parseInt(e.target.value));
document.getElementById('palette').addEventListener('change', (e) => currentPalette = palettes[e.target.value]);
document.getElementById('start-btn').addEventListener('click', () => { arena.forEach(r => r.fill(0)); player.score=0; playerReset(); });

playerReset();
update();