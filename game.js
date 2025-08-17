const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Player properties
const player = {
    x: 50,
    y: 300,
    width: 40,
    height: 40,
    color: '#ff5050',
    dx: 0,
    dy: 0,
    speed: 0.5, // acceleration per frame
    maxSpeed: 4,
    friction: 0.85,
    jumpPower: 12,
    onGround: false,
    jumpHeld: false,
    jumpTime: 0,
    maxJumpTime: 12,
    scaleY: 1,
    scaleX: 1
};

// Gravity
const gravity = 0.7;
const fallGravity = 1.1;

// Platforms
const platforms = [
    { x: 0, y: 360, width: 800, height: 40 },
    { x: 200, y: 280, width: 120, height: 20 },
    { x: 400, y: 220, width: 120, height: 20 },
    { x: 600, y: 160, width: 120, height: 20 }
];

// Controls
const keys = {};
document.addEventListener('keydown', e => keys[e.code] = true);
document.addEventListener('keyup', e => keys[e.code] = false);

// Parallax background layers
const clouds = Array.from({length: 6}, (_, i) => ({
    x: Math.random() * 800,
    y: 40 + Math.random() * 80,
    speed: 0.1 + Math.random() * 0.1,
    size: 40 + Math.random() * 40
}));
const mountains = [
    {x: 0, y: 320, w: 200, h: 80},
    {x: 180, y: 300, w: 180, h: 100},
    {x: 400, y: 330, w: 220, h: 70},
    {x: 650, y: 310, w: 180, h: 90}
];
let timeOfDay = 0;

// Soccer game variables
const ball = {
    x: 400,
    y: 200,
    radius: 16,
    dx: 0,
    dy: 0,
    color: '#fff',
    onGround: false
};
const goals = [
    {x: 0, y: 320, w: 24, h: 80, color: '#e0e0e0'}, // left
    {x: 776, y: 320, w: 24, h: 80, color: '#e0e0e0'} // right
];
let score = [0, 0];
let lastGoal = null;
const worldCupYear = 2022;
const worldCupCountry = 'Qatar';

// --- TEAM & TOURNAMENT STRUCTURE ---
const TEAM_SIZE = 3;
const TEAMS = [
    { name: 'Brazil', color: '#f7e017', ai: false },
    { name: 'Germany', color: '#222', ai: true },
    { name: 'France', color: '#0055a4', ai: true },
    { name: 'Argentina', color: '#74acdf', ai: true },
    { name: 'England', color: '#fff', ai: true },
    { name: 'Spain', color: '#e41b17', ai: true },
    { name: 'Italy', color: '#008c45', ai: true },
    { name: 'Netherlands', color: '#ff6600', ai: true }
];
let userTeamIdx = 0;
let aiTeamIdx = 1;
let userTeam = TEAMS[userTeamIdx];
let aiTeam = TEAMS[aiTeamIdx];
let userPlayers = [];
let aiPlayers = [];
let matchTime = 90; // seconds
let timeLeft = matchTime;
let matchInterval = null;
let gameState = 'menu'; // menu, playing, goal, finished
let winner = null;

function createTeamPlayers(team, leftSide) {
    const arr = [];
    for (let i = 0; i < TEAM_SIZE; i++) {
        arr.push({
            x: leftSide ? 100 : 660,
            y: 320 + i*20,
            width: 32,
            height: 40,
            color: team.color,
            dx: 0,
            dy: 0,
            speed: 0.5,
            maxSpeed: 4,
            friction: 0.85,
            jumpPower: 12,
            onGround: false,
            jumpHeld: false,
            jumpTime: 0,
            maxJumpTime: 12,
            scaleY: 1,
            scaleX: 1,
            ai: team.ai,
            number: i+1
        });
    }
    return arr;
}

function startMatch() {
    userPlayers = createTeamPlayers(userTeam, true);
    aiPlayers = createTeamPlayers(aiTeam, false);
    score = [0, 0];
    timeLeft = matchTime;
    resetBall();
    gameState = 'playing';
    winner = null;
    if (matchInterval) clearInterval(matchInterval);
    matchInterval = setInterval(() => {
        if (gameState === 'playing') {
            timeLeft--;
            if (timeLeft <= 0) {
                gameState = 'finished';
                winner = score[0] > score[1] ? userTeam : (score[0] < score[1] ? aiTeam : null);
                clearInterval(matchInterval);
            }
        }
    }, 1000);
}

// --- PLAYER CONTROL & AI ---
let controlledIdx = 0;
function controlUserPlayers() {
    for (let i = 0; i < userPlayers.length; i++) {
        const p = userPlayers[i];
        if (i === controlledIdx) {
            // Keyboard control
            if (keys['ArrowLeft'] || keys['KeyA']) p.dx -= p.speed;
            if (keys['ArrowRight'] || keys['KeyD']) p.dx += p.speed;
            if ((keys['ArrowUp'] || keys['KeyW'] || keys['Space'])) {
                if (p.onGround && !p.jumpHeld) {
                    p.dy = -p.jumpPower;
                    p.jumpHeld = true;
                    p.jumpTime = 0;
                    p.onGround = false;
                } else if (p.jumpHeld && p.jumpTime < p.maxJumpTime) {
                    p.dy -= 0.4;
                    p.jumpTime++;
                }
            } else {
                p.jumpHeld = false;
            }
        }
        // Friction and max speed
        p.dx *= p.friction;
        if (p.dx > p.maxSpeed) p.dx = p.maxSpeed;
        if (p.dx < -p.maxSpeed) p.dx = -p.maxSpeed;
        if (Math.abs(p.dx) < 0.05) p.dx = 0;
    }
}

document.addEventListener('keydown', e => {
    if (e.code === 'Tab') {
        controlledIdx = (controlledIdx + 1) % userPlayers.length;
        e.preventDefault();
    }
});

function aiControlPlayers(players, ball, leftSide) {
    for (const p of players) {
        // Simple AI: chase ball horizontally, jump if ball is above
        if (ball.x < p.x) p.dx -= p.speed * (leftSide ? 1 : 0.7);
        if (ball.x > p.x) p.dx += p.speed * (leftSide ? 1 : 0.7);
        if (ball.y < p.y && p.onGround && Math.abs(ball.x - p.x) < 60) {
            p.dy = -p.jumpPower;
            p.onGround = false;
        }
        p.dx *= p.friction;
        if (p.dx > p.maxSpeed) p.dx = p.maxSpeed;
        if (p.dx < -p.maxSpeed) p.dx = -p.maxSpeed;
        if (Math.abs(p.dx) < 0.05) p.dx = 0;
    }
}

// --- PHYSICS & COLLISION ---
function updatePlayers(players) {
    for (const p of players) {
        // Gravity
        if (p.dy >= 0) p.dy += fallGravity; else p.dy += gravity;
        p.x += p.dx;
        p.y += p.dy;
        // Platform collision
        p.onGround = false;
        for (const plat of platforms) {
            if (
                p.x < plat.x + plat.width &&
                p.x + p.width > plat.x &&
                p.y < plat.y + plat.height &&
                p.y + p.height > plat.y
            ) {
                if (p.dy > 0 && p.y + p.height - p.dy <= plat.y) {
                    p.y = plat.y - p.height;
                    p.dy = 0;
                    p.onGround = true;
                    p.jumpTime = 0;
                } else if (p.dy < 0 && p.y >= plat.y + plat.height - 1) {
                    p.y = plat.y + plat.height;
                    p.dy = 0;
                } else if (p.dx > 0) {
                    p.x = plat.x - p.width;
                    p.dx = 0;
                } else if (p.dx < 0) {
                    p.x = plat.x + plat.width;
                    p.dx = 0;
                }
            }
        }
        // Bounds
        if (p.x < 0) p.x = 0;
        if (p.x + p.width > canvas.width) p.x = canvas.width - p.width;
        if (p.y + p.height > canvas.height) {
            p.y = canvas.height - p.height;
            p.dy = 0;
            p.onGround = true;
            p.jumpTime = 0;
        }
        // Animation
        if (!p.onGround && p.dy < 0) {
            p.scaleY = 0.85; p.scaleX = 1.15;
        } else if (!p.onGround && p.dy > 0) {
            p.scaleY = 1.15; p.scaleX = 0.85;
        } else if (Math.abs(p.dx) > 1) {
            p.scaleY = 0.95; p.scaleX = 1.05;
        } else {
            p.scaleY = 1; p.scaleX = 1;
        }
    }
}

function playerBallCollision(players, ball, teamIdx) {
    for (const p of players) {
        const px = p.x + p.width/2;
        const py = p.y + p.height/2;
        const dist = Math.hypot(ball.x - px, ball.y - py);
        if (dist < ball.radius + p.width/2) {
            const angle = Math.atan2(ball.y - py, ball.x - px);
            const force = 6 + Math.abs(p.dx) * 2 + Math.abs(p.dy);
            ball.dx = Math.cos(angle) * force;
            ball.dy = Math.sin(angle) * force;
        }
    }
}

// --- MAIN UPDATE ---
function update() {
    if (gameState === 'menu') return;
    if (gameState === 'finished') return;
    controlUserPlayers();
    aiControlPlayers(aiPlayers, ball, false);
    updatePlayers(userPlayers);
    updatePlayers(aiPlayers);
    // Ball physics
    ball.dy += 0.7;
    ball.x += ball.dx;
    ball.y += ball.dy;
    ball.dx *= 0.98;
    ball.dy *= 0.98;
    if (ball.y + ball.radius > 360) {
        ball.y = 360 - ball.radius;
        ball.dy *= -0.5;
        if (Math.abs(ball.dy) < 1) ball.dy = 0;
        if (Math.abs(ball.dx) < 0.1) ball.dx = 0;
    }
    if (ball.x - ball.radius < 0) {
        ball.x = ball.radius;
        ball.dx *= -0.7;
    }
    if (ball.x + ball.radius > 800) {
        ball.x = 800 - ball.radius;
        ball.dx *= -0.7;
    }
    playerBallCollision(userPlayers, ball, 0);
    playerBallCollision(aiPlayers, ball, 1);
    // Ball-goal detection
    for (let i = 0; i < 2; i++) {
        const g = goals[i];
        if (
            ball.x + ball.radius > g.x &&
            ball.x - ball.radius < g.x + g.w &&
            ball.y + ball.radius > g.y &&
            ball.y - ball.radius < g.y + g.h
        ) {
            if (lastGoal !== i) {
                score[i]++;
                lastGoal = i;
                resetBall();
            }
        }
    }
    if (
        ball.x + ball.radius < goals[0].x ||
        ball.x - ball.radius > goals[1].x + goals[1].w
    ) {
        lastGoal = null;
    }
    updateParticles();
}

// --- DRAWING ---
function drawPlayer(ctx, p) {
    ctx.save();
    ctx.translate(p.x + p.width / 2, p.y + p.height / 2);
    ctx.scale(p.scaleX, p.scaleY);
    const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, p.width/2);
    grad.addColorStop(0, '#fffbe0');
    grad.addColorStop(0.5, p.color);
    grad.addColorStop(1, '#222');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.width/2, p.height/2, 0, 0, 2*Math.PI);
    ctx.fill();
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.fillText(p.number, 0, 6);
    ctx.restore();
}

function draw() {
    drawBackground(ctx);
    drawSoccerField(ctx);
    for (const plat of platforms) {
        ctx.save();
        ctx.globalAlpha = 0.12;
        ctx.beginPath();
        ctx.ellipse(plat.x + plat.width/2, plat.y + plat.height + 8, plat.width*0.45, 10, 0, 0, 2*Math.PI);
        ctx.fillStyle = '#222';
        ctx.fill();
        ctx.restore();
    }
    for (const plat of platforms) {
        drawPlatform(ctx, plat);
    }
    drawParticles(ctx);
    for (const p of userPlayers) drawPlayer(ctx, p);
    for (const p of aiPlayers) drawPlayer(ctx, p);
    drawBall(ctx, ball);
    drawScoreboard(ctx);
    if (gameState === 'menu') {
        ctx.save();
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#fff';
        ctx.fillRect(180, 80, 440, 240);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#222';
        ctx.font = 'bold 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('World Cup Soccer', 400, 120);
        ctx.font = '20px sans-serif';
        ctx.fillText('Choose your team:', 400, 170);
        for (let i = 0; i < TEAMS.length; i++) {
            ctx.fillStyle = TEAMS[i].color;
            ctx.fillRect(260, 190 + i*28, 32, 24);
            ctx.fillStyle = '#222';
            ctx.fillText(TEAMS[i].name, 320, 208 + i*28);
            if (i === userTeamIdx) {
                ctx.strokeStyle = '#f00';
                ctx.lineWidth = 3;
                ctx.strokeRect(260, 190 + i*28, 32, 24);
            }
        }
        ctx.fillStyle = '#222';
        ctx.fillText('Press Enter to start', 400, 420);
        ctx.restore();
    }
    if (gameState === 'finished') {
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#fff';
        ctx.fillRect(250, 150, 300, 100);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#222';
        ctx.font = 'bold 32px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(winner ? `${winner.name} Wins!` : 'Draw!', 400, 200);
        ctx.font = '20px sans-serif';
        ctx.fillText('Press R to restart', 400, 240);
        ctx.restore();
    }
}

document.addEventListener('keydown', e => {
    if (gameState === 'menu') {
        if (e.code === 'ArrowDown') {
            userTeamIdx = (userTeamIdx + 1) % TEAMS.length;
            userTeam = TEAMS[userTeamIdx];
        }
        if (e.code === 'ArrowUp') {
            userTeamIdx = (userTeamIdx - 1 + TEAMS.length) % TEAMS.length;
            userTeam = TEAMS[userTeamIdx];
        }
        if (e.code === 'Enter') {
            // Pick a random AI team (not user's)
            do { aiTeamIdx = Math.floor(Math.random() * TEAMS.length); } while (aiTeamIdx === userTeamIdx);
            aiTeam = TEAMS[aiTeamIdx];
            startMatch();
        }
    }
    if (gameState === 'finished' && e.code === 'KeyR') {
        gameState = 'menu';
    }
});

function drawScoreboard(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = '#222';
    ctx.fillRect(250, 10, 300, 40);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${userTeam.name}  ${score[0]}  :  ${score[1]}  ${aiTeam.name}`, 400, 32);
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Time: ${timeLeft}s`, 400, 54);
    ctx.restore();
}

function resetBall() {
    ball.x = 400;
    ball.y = 200;
    ball.dx = (Math.random() - 0.5) * 2;
    ball.dy = 0;
}

function drawBackground(ctx) {
    // Day/night cycle
    timeOfDay += 0.001;
    const t = (Math.sin(timeOfDay) + 1) / 2;
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, `rgb(${180-t*80},${224-t*120},${255-t*180})`);
    sky.addColorStop(1, `rgb(${135-t*60},${206-t*100},${235-t*180})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Sun/moon
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    const sunX = 700 - t*600;
    const sunY = 80 + Math.sin(timeOfDay)*30;
    ctx.arc(sunX, sunY, 32, 0, 2*Math.PI);
    ctx.fillStyle = t > 0.5 ? '#ffe066' : '#e0e0ff';
    ctx.shadowColor = t > 0.5 ? '#ffe066' : '#e0e0ff';
    ctx.shadowBlur = 40;
    ctx.fill();
    ctx.restore();

    // Mountains
    for (const m of mountains) {
        ctx.beginPath();
        ctx.moveTo(m.x, m.y + m.h);
        ctx.lineTo(m.x + m.w/2, m.y);
        ctx.lineTo(m.x + m.w, m.y + m.h);
        ctx.closePath();
        ctx.fillStyle = '#b0b0b0';
        ctx.globalAlpha = 0.5;
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    // Clouds
    for (const c of clouds) {
        c.x += c.speed;
        if (c.x > 820) c.x = -c.size;
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y, c.size, c.size*0.5, 0, 0, 2*Math.PI);
        ctx.ellipse(c.x+20, c.y+10, c.size*0.6, c.size*0.3, 0, 0, 2*Math.PI);
        ctx.ellipse(c.x-20, c.y+10, c.size*0.6, c.size*0.3, 0, 0, 2*Math.PI);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.restore();
    }
}

function drawSoccerField(ctx) {
    // Field
    ctx.fillStyle = '#3cb371';
    ctx.fillRect(0, 360, 800, 40);
    // Center line
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(400, 360);
    ctx.lineTo(400, 400);
    ctx.stroke();
    // Center circle
    ctx.beginPath();
    ctx.arc(400, 380, 40, 0, 2*Math.PI);
    ctx.stroke();
    // Penalty boxes
    ctx.strokeRect(0, 340, 80, 60);
    ctx.strokeRect(720, 340, 80, 60);
    // Goals
    for (const g of goals) {
        ctx.fillStyle = g.color;
        ctx.fillRect(g.x, g.y, g.w, g.h);
    }
}

function drawPlayerShadow(ctx, player) {
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.ellipse(player.x + player.width/2, player.y + player.height - 4, player.width*0.5, 8, 0, 0, 2*Math.PI);
    ctx.fillStyle = '#222';
    ctx.fill();
    ctx.restore();
}

function drawBall(ctx, ball) {
    ctx.save();
    ctx.shadowColor = '#222';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, 2*Math.PI);
    ctx.fillStyle = ball.color;
    ctx.fill();
    ctx.shadowBlur = 0;
    // Simple pentagon pattern
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 2;
    for (let a = 0; a < 2*Math.PI; a += Math.PI*2/5) {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const angle = a + i * Math.PI*2/5;
            const px = ball.x + Math.cos(angle) * ball.radius * 0.6;
            const py = ball.y + Math.sin(angle) * ball.radius * 0.6;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
    }
    ctx.restore();
}

// Particle system for dust
const particles = [];
function spawnDust(x, y, dir) {
    for (let i = 0; i < 6; i++) {
        particles.push({
            x: x + Math.random()*10-5,
            y: y,
            dx: (Math.random()-0.5)*1.5 + dir*0.5,
            dy: -Math.random()*1.5,
            life: 18 + Math.random()*8
        });
    }
}
function updateParticles() {
    for (let i = particles.length-1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.dx;
        p.y += p.dy;
        p.dy += 0.1;
        p.life--;
        if (p.life <= 0) particles.splice(i, 1);
    }
}
function drawParticles(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (const p of particles) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, 2*Math.PI);
        ctx.fillStyle = '#b8860b';
        ctx.fill();
    }
    ctx.restore();
}

function drawPlatform(ctx, plat) {
    // Platform body gradient
    const grad = ctx.createLinearGradient(plat.x, plat.y, plat.x, plat.y + plat.height);
    grad.addColorStop(0, '#6b8e23'); // top (grass)
    grad.addColorStop(0.2, '#8fbc8f');
    grad.addColorStop(0.21, '#b8860b'); // start dirt
    grad.addColorStop(1, '#8b5a2b'); // bottom (dirt)
    ctx.fillStyle = grad;
    ctx.fillRect(plat.x, plat.y, plat.width, plat.height);

    // Grass blades
    ctx.strokeStyle = '#228b22';
    for (let i = 0; i < plat.width; i += 8) {
        ctx.beginPath();
        ctx.moveTo(plat.x + i, plat.y + 2);
        ctx.lineTo(plat.x + i + 3, plat.y - 4 + Math.random() * 4);
        ctx.stroke();
    }

    // Stones (randomized for effect)
    for (let i = 0; i < plat.width / 20; i++) {
        ctx.fillStyle = '#a0522d';
        ctx.beginPath();
        const rx = plat.x + 8 + Math.random() * (plat.width - 16);
        const ry = plat.y + plat.height - 8 - Math.random() * 8;
        ctx.ellipse(rx, ry, 4, 2, 0, 0, 2 * Math.PI);
        ctx.fill();
    }
}

function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

gameLoop();
