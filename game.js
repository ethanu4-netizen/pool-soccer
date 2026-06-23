// Pool Soccer Game Logic

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Canvas sizing
function resizeCanvas() {
    canvas.width = Math.min(window.innerWidth * 0.9, 1200);
    canvas.height = Math.min(window.innerHeight * 0.9, 675);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// Game state
let gameState = {
    mode: null, // 'timed', 'scoreLimit'
    gameType: null, // 'freePlay', 'twoPlayer', 'career'
    difficulty: 5,
    timeLimit: 5 * 60, // seconds
    scoreLimit: 5,
    timeRemaining: 5 * 60,
    blueScore: 0,
    redScore: 0,
    isRunning: false,
    currentPlayer: 0, // Blue team player index
    selectedTeam: 'blue'
};

// Player class
class Player extends PhysicsObject {
    constructor(x, y, team, playerNum) {
        super(x, y, 15);
        this.team = team; // 'blue' or 'red'
        this.playerNum = playerNum;
        this.isSelected = false;
        this.friction = 0.96;
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = this.team === 'blue' ? '#00ffff' : '#ff6b6b';
        ctx.strokeStyle = this.isSelected ? '#ffff00' : '#ffffff';
        ctx.lineWidth = this.isSelected ? 4 : 2;
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Player number
        ctx.fillStyle = '#000';
        ctx.font = 'bold 12px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.playerNum + 1, this.pos.x, this.pos.y);
        ctx.restore();
    }
}

// Ball class
class Ball extends PhysicsObject {
    constructor(x, y) {
        super(x, y, 12);
        this.friction = 0.94; // Less friction than players
    }

    draw(ctx) {
        ctx.save();
        ctx.fillStyle = '#FFD700';
        ctx.strokeStyle = '#FFA500';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.pos.x, this.pos.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}

// Game initialization
let players = [];
let ball;

function initializeGame() {
    players = [];

    // Blue team (left side)
    const bluePositions = [
        { x: 100, y: canvas.height / 2 - 50 },
        { x: 100, y: canvas.height / 2 + 50 },
        { x: 150, y: canvas.height / 2 - 80 },
        { x: 150, y: canvas.height / 2 + 80 }
    ];

    bluePositions.forEach((pos, i) => {
        players.push(new Player(pos.x, pos.y, 'blue', i));
    });

    // Red team (right side)
    const redPositions = [
        { x: canvas.width - 100, y: canvas.height / 2 - 50 },
        { x: canvas.width - 100, y: canvas.height / 2 + 50 },
        { x: canvas.width - 150, y: canvas.height / 2 - 80 },
        { x: canvas.width - 150, y: canvas.height / 2 + 80 }
    ];

    redPositions.forEach((pos, i) => {
        players.push(new Player(pos.x, pos.y, 'red', i + 4));
    });

    // Initialize ball
    ball = new Ball(canvas.width / 2, canvas.height / 2);

    // Select first player
    players[0].isSelected = true;
    gameState.currentPlayer = 0;
    gameState.blueScore = 0;
    gameState.redScore = 0;
    gameState.timeRemaining = gameState.timeLimit;
}

// Input handling
let isDragging = false;
let dragStart = { x: 0, y: 0 };
let dragEnd = { x: 0, y: 0 };

canvas.addEventListener('mousedown', (e) => {
    if (!gameState.isRunning) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Check if clicking on selected player
    const selectedPlayer = players[gameState.currentPlayer];
    const distance = Math.sqrt(
        Math.pow(mouseX - selectedPlayer.pos.x, 2) +
        Math.pow(mouseY - selectedPlayer.pos.y, 2)
    );

    if (distance < selectedPlayer.radius + 20) {
        isDragging = true;
        dragStart = { x: mouseX, y: mouseY };
    }
});

canvas.addEventListener('mousemove', (e) => {
    if (!isDragging) return;

    const rect = canvas.getBoundingClientRect();
    dragEnd = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
});

canvas.addEventListener('mouseup', (e) => {
    if (!isDragging) return;
    isDragging = false;

    const selectedPlayer = players[gameState.currentPlayer];
    const force = new Vector2(
        (dragEnd.x - dragStart.x) * 0.15,
        (dragEnd.y - dragStart.y) * 0.15
    );

    selectedPlayer.applyForce(force);
    nextPlayer();
});

// Keyboard controls
document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm') {
        pauseGame();
    }
    if (e.key >= '1' && e.key <= '4' && gameState.isRunning) {
        selectPlayer(parseInt(e.key) - 1);
    }
});

function nextPlayer() {
    players[gameState.currentPlayer].isSelected = false;

    // For now, switch between teams
    const currentTeam = players[gameState.currentPlayer].team;
    if (currentTeam === 'blue') {
        gameState.currentPlayer = Math.floor(Math.random() * 4) + 4; // Random red player
    } else {
        gameState.currentPlayer = Math.floor(Math.random() * 4); // Random blue player
    }

    players[gameState.currentPlayer].isSelected = true;
    updatePlayerInfo();
}

function selectPlayer(playerIndex) {
    players[gameState.currentPlayer].isSelected = false;

    const teamOffset = gameState.selectedTeam === 'blue' ? 0 : 4;
    gameState.currentPlayer = teamOffset + playerIndex;

    players[gameState.currentPlayer].isSelected = true;
    updatePlayerInfo();
}

function updatePlayerInfo() {
    const selectedPlayer = players[gameState.currentPlayer];
    document.getElementById('selectedPlayerInfo').textContent =
        `Selected: ${selectedPlayer.team.toUpperCase()} Player ${selectedPlayer.playerNum - (selectedPlayer.team === 'blue' ? 0 : 4) + 1}`;
}

// Game loop
let lastTime = Date.now();

function update() {
    const now = Date.now();
    const deltaTime = (now - lastTime) / 1000 * (parseFloat(document.getElementById('speedSlider').value) || 1);
    lastTime = now;

    if (!gameState.isRunning) return;

    // Update physics
    players.forEach(player => player.update(deltaTime));
    ball.update(deltaTime);

    // Collision detection
    players.forEach(player => {
        ball.collideWithObject(player);
    });

    // Boundary collisions
    players.forEach(player => player.collideBounds(canvas.width, canvas.height));
    ball.collideBounds(canvas.width, canvas.height);

    // Check for goals
    const blueNetX = canvas.width - 80;
    const blueNetY = canvas.height / 2 - 40;
    const netWidth = 60;
    const netHeight = 80;

    const redNetX = 20;
    const redNetY = canvas.height / 2 - 40;

    if (isInNet(ball, redNetX, redNetY, netWidth, netHeight)) {
        gameState.blueScore++;
        document.getElementById('blueScore').textContent = gameState.blueScore;
        resetBall();
        checkGameOver();
    }

    if (isInNet(ball, blueNetX, blueNetY, netWidth, netHeight)) {
        gameState.redScore++;
        document.getElementById('redScore').textContent = gameState.redScore;
        resetBall();
        checkGameOver();
    }

    // Update timer
    gameState.timeRemaining -= deltaTime;
    updateTimer();

    if (gameState.timeRemaining <= 0) {
        gameState.timeRemaining = 0;
        endGame();
    }
}

function resetBall() {
    ball.pos.x = canvas.width / 2;
    ball.pos.y = canvas.height / 2;
    ball.vel.x = 0;
    ball.vel.y = 0;
}

function updateTimer() {
    const minutes = Math.floor(gameState.timeRemaining / 60);
    const seconds = Math.floor(gameState.timeRemaining % 60);
    document.getElementById('timer').textContent =
        `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function checkGameOver() {
    if (gameState.scoreLimit && gameState.blueScore >= gameState.scoreLimit) {
        endGame();
    }
    if (gameState.scoreLimit && gameState.redScore >= gameState.scoreLimit) {
        endGame();
    }
}

function render() {
    // Clear canvas
    ctx.fillStyle = 'rgba(33, 150, 243, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw field lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0);
    ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.stroke();

    // Draw center circle
    ctx.beginPath();
    ctx.arc(canvas.width / 2, canvas.height / 2, 50, 0, Math.PI * 2);
    ctx.stroke();

    // Draw nets
    ctx.fillStyle = 'rgba(255, 0, 0, 0.2)';
    ctx.fillRect(canvas.width - 80, canvas.height / 2 - 40, 60, 80);
    ctx.fillStyle = 'rgba(0, 0, 255, 0.2)';
    ctx.fillRect(20, canvas.height / 2 - 40, 60, 80);

    // Draw players and ball
    players.forEach(player => player.draw(ctx));
    ball.draw(ctx);

    // Draw drag preview
    if (isDragging) {
        ctx.strokeStyle = 'rgba(255, 255, 0, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(dragStart.x, dragStart.y);
        ctx.lineTo(dragEnd.x, dragEnd.y);
        ctx.stroke();
        ctx.setLineDash([]);
    }
}

function gameLoop() {
    update();
    render();
    requestAnimationFrame(gameLoop);
}

gameLoop();

// Menu functions
function startGameMode(mode) {
    gameState.gameType = mode;

    if (mode === 'career') {
        alert('Career Mode coming soon!');
        return;
    }

    const modeButtons = document.getElementById('modeButtons');
    modeButtons.innerHTML = '';

    let buttons = [];

    if (mode === 'freePlay' || mode === 'twoPlayer') {
        // Difficulty selection
        for (let i = 1; i <= 10; i++) {
            buttons.push(`<button class="menu-btn" onclick="startGameWithSettings('timed', 5, ${i})">⭐ ${i} Star Difficulty - 5 Min</button>`);
        }
    }

    modeButtons.innerHTML = buttons.join('');
    document.getElementById('modeTitle').textContent = mode === 'freePlay' ? 'Free Play' : '2 Player';
    showMenu('gameModeSelect');
}

function startGameWithSettings(mode, timeLimit, difficulty) {
    gameState.mode = mode;
    gameState.timeLimit = timeLimit * 60;
    gameState.difficulty = difficulty;
    gameState.scoreLimit = null;
    gameState.isRunning = true;

    hideAllMenus();
    document.getElementById('gameArea').classList.remove('hidden');

    initializeGame();
    updatePlayerInfo();
}

function pauseGame() {
    gameState.isRunning = false;
    showMenu('mainMenu');
}

function playAgain() {
    hideAllMenus();
    document.getElementById('gameArea').classList.remove('hidden');
    initializeGame();
    gameState.isRunning = true;
}

function endGame() {
    gameState.isRunning = false;

    const winner = gameState.blueScore > gameState.redScore ? 'BLUE' : gameState.redScore > gameState.blueScore ? 'RED' : 'TIE';
    const stats = `
        <div>Blue Team: ${gameState.blueScore}</div>
        <div>Red Team: ${gameState.redScore}</div>
        <div>Winner: ${winner}</div>
    `;

    document.getElementById('gameOverStats').innerHTML = stats;
    showMenu('gameOverScreen');
}

function openSettings() {
    showMenu('settingsMenu');
}

function closeSettings() {
    showMenu('mainMenu');
}

function goBackToMainMenu() {
    hideAllMenus();
    document.getElementById('mainMenu').classList.remove('hidden');
    gameState.isRunning = false;
}

function showMenu(menuId) {
    hideAllMenus();
    document.getElementById(menuId).classList.remove('hidden');
}

function hideAllMenus() {
    document.querySelectorAll('.menu').forEach(menu => {
        menu.classList.add('hidden');
    });
}

// Initialize
hideAllMenus();
document.getElementById('mainMenu').classList.remove('hidden');
