// 3D Soccer Game Demo using Three.js
// This is a minimal 3D soccer field, ball, and two players

let scene, camera, renderer, field, ball, player1, player2, light;
let keys = {};
let controls = { jump: false };
let ballVel = { x: 0, y: 0, z: 0 };
let gravity = -0.15;
let player1Vel = { x: 0, y: 0, z: 0 };
let player2Vel = { x: 0, y: 0, z: 0 };
let onGround1 = true, onGround2 = true;
let score = [0, 0];

init();
animate();

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87ceeb);

    camera = new THREE.PerspectiveCamera(60, window.innerWidth/window.innerHeight, 0.1, 1000);
    camera.position.set(0, 40, 80);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({antialias: true});
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);

    // Field
    const fieldGeo = new THREE.PlaneGeometry(80, 40);
    const fieldMat = new THREE.MeshLambertMaterial({color: 0x228B22});
    field = new THREE.Mesh(fieldGeo, fieldMat);
    field.rotation.x = -Math.PI/2;
    scene.add(field);

    // Ball
    const ballGeo = new THREE.SphereGeometry(2, 32, 32);
    const ballMat = new THREE.MeshStandardMaterial({color: 0xffffff});
    ball = new THREE.Mesh(ballGeo, ballMat);
    ball.position.set(0, 2, 0);
    scene.add(ball);

    // Players
    const playerGeo = new THREE.CylinderGeometry(1.5, 1.5, 6, 32);
    const mat1 = new THREE.MeshStandardMaterial({color: 0xf7e017}); // yellow
    const mat2 = new THREE.MeshStandardMaterial({color: 0x2222ff}); // blue
    player1 = new THREE.Mesh(playerGeo, mat1);
    player2 = new THREE.Mesh(playerGeo, mat2);
    player1.position.set(-20, 3, 0);
    player2.position.set(20, 3, 0);
    scene.add(player1);
    scene.add(player2);

    // Goals
    const goalGeo = new THREE.BoxGeometry(1, 10, 10);
    const goalMat = new THREE.MeshLambertMaterial({color: 0xffffff});
    const goal1 = new THREE.Mesh(goalGeo, goalMat);
    const goal2 = new THREE.Mesh(goalGeo, goalMat);
    goal1.position.set(-40, 5, 0);
    goal2.position.set(40, 5, 0);
    scene.add(goal1);
    scene.add(goal2);

    // Lighting
    light = new THREE.DirectionalLight(0xffffff, 1.2);
    light.position.set(30, 50, 30);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.4));

    // Controls
    window.addEventListener('keydown', e => keys[e.code] = true);
    window.addEventListener('keyup', e => keys[e.code] = false);
    window.addEventListener('resize', onWindowResize);

    addFieldLines();
    addBallPattern(ball);
    addShadows();
}

function addFieldLines() {
    // Center line
    const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff });
    const points = [
        new THREE.Vector3(0, 0.01, -20),
        new THREE.Vector3(0, 0.01, 20)
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(lineGeo, lineMat);
    scene.add(line);
    // Center circle
    const circGeo = new THREE.RingGeometry(7.5, 8, 64);
    const circMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const circ = new THREE.Mesh(circGeo, circMat);
    circ.position.y = 0.02;
    scene.add(circ);
}

function addBallPattern(ball) {
    // Add pentagon pattern using black circles
    const dotGeo = new THREE.SphereGeometry(0.3, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    for (let i = 0; i < 12; i++) {
        let phi = Math.acos(-1 + (2 * i) / 12);
        let theta = Math.PI * (1 + Math.sqrt(5)) * i;
        let x = Math.cos(theta) * Math.sin(phi) * 2;
        let y = Math.sin(theta) * Math.sin(phi) * 2;
        let z = Math.cos(phi) * 2;
        let dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.set(x, y, z);
        ball.add(dot);
    }
}

function addShadows() {
    renderer.shadowMap.enabled = true;
    light.castShadow = true;
    field.receiveShadow = true;
    ball.castShadow = true;
    player1.castShadow = true;
    player2.castShadow = true;
}

function improvedAI() {
    // Player2 (AI) chases ball and tries to block goal
    let dx = ball.position.x - player2.position.x;
    let dz = ball.position.z - player2.position.z;
    let dist = Math.sqrt(dx*dx + dz*dz);
    let speed = 0.5;
    if (dist > 2) {
        player2Vel.x = dx/dist * speed;
        player2Vel.z = dz/dist * speed;
    } else {
        player2Vel.x = 0;
        player2Vel.z = 0;
    }
    // AI jump if ball is high
    if (ball.position.y > 3 && onGround2) {
        player2Vel.y = 1.5;
        onGround2 = false;
    }
}

function animate() {
    requestAnimationFrame(animate);
    update();
    renderer.render(scene, camera);
}

function update() {
    // Player1 movement (WASD + Space)
    let speed = 0.7;
    if (keys['KeyW']) player1Vel.z = -speed;
    else if (keys['KeyS']) player1Vel.z = speed;
    else player1Vel.z = 0;
    if (keys['KeyA']) player1Vel.x = -speed;
    else if (keys['KeyD']) player1Vel.x = speed;
    else player1Vel.x = 0;
    if (keys['Space'] && onGround1) {
        player1Vel.y = 1.5;
        onGround1 = false;
    }
    // Apply gravity
    player1Vel.y += gravity;
    player2Vel.y += gravity;
    // Move players
    player1.position.x += player1Vel.x;
    player1.position.z += player1Vel.z;
    player1.position.y += player1Vel.y;
    player2.position.x += player2Vel.x;
    player2.position.z += player2Vel.z;
    player2.position.y += player2Vel.y;
    // Ground collision
    if (player1.position.y < 3) { player1.position.y = 3; player1Vel.y = 0; onGround1 = true; }
    if (player2.position.y < 3) { player2.position.y = 3; player2Vel.y = 0; onGround2 = true; }
    // Field bounds
    player1.position.x = Math.max(-38, Math.min(38, player1.position.x));
    player1.position.z = Math.max(-18, Math.min(18, player1.position.z));
    player2.position.x = Math.max(-38, Math.min(38, player2.position.x));
    player2.position.z = Math.max(-18, Math.min(18, player2.position.z));
    // Ball physics
    ballVel.y += gravity;
    ball.position.x += ballVel.x;
    ball.position.y += ballVel.y;
    ball.position.z += ballVel.z;
    // Ball ground
    if (ball.position.y < 2) { ball.position.y = 2; ballVel.y *= -0.5; if (Math.abs(ballVel.y) < 0.05) ballVel.y = 0; }
    // Ball bounds
    ball.position.x = Math.max(-38, Math.min(38, ball.position.x));
    ball.position.z = Math.max(-18, Math.min(18, ball.position.z));
    // Ball friction
    ballVel.x *= 0.98; ballVel.z *= 0.98;
    // Ball-player collision
    for (let p of [player1, player2]) {
        let dx = ball.position.x - p.position.x;
        let dy = ball.position.y - p.position.y;
        let dz = ball.position.z - p.position.z;
        let dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
        if (dist < 4) {
            let len = dist || 1;
            ballVel.x += dx/len*0.5;
            ballVel.y += dy/len*0.2;
            ballVel.z += dz/len*0.5;
        }
    }
    // AI
    improvedAI();
    // Camera follow
    camera.position.x += (player1.position.x - camera.position.x) * 0.08;
    camera.position.z += (player1.position.z + 40 - camera.position.z) * 0.08;
    camera.lookAt(player1.position.x, 0, player1.position.z);
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}
