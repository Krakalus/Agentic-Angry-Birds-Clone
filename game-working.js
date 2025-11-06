// Working game implementation - EXACT FROM SIMPLE TEST
let engine, world, canvas, ctx;
let birds = [], blocks = [], pigs = [];
let isAiming = false, aimStart = null, currentBird = null;
let gameRunning = false;
let birdLaunched = false;
let gameInitialized = false;
let lastLaunchTime = 0;

// Game state
let currentLevel = 1;
let availableBirds = [];
let birdsRemaining = 0;
let currentScore = 0;

// Bird types
const BIRD_TYPES = {
    red: { color: '#DC143C', ability: 'none' },
    blue: { color: '#4169E1', ability: 'split' },
    yellow: { color: '#FFD700', ability: 'speed' },
    black: { color: '#2F2F2F', ability: 'explode' }
};

function initializeGame() {
    try {
        // Check Matter.js
        if (typeof Matter === 'undefined') {
            throw new Error('Matter.js not loaded');
        }
        
        console.log('Matter.js loaded successfully');
        
        // Get canvas and context
        canvas = document.getElementById('game-canvas');
        ctx = canvas.getContext('2d');
        
        // Create physics engine
        engine = Matter.Engine.create();
        world = engine.world;
        
        // Set gravity
        engine.world.gravity.y = 0.8;
        
        // Add collision detection - EXACT FROM SIMPLE TEST
        Matter.Events.on(engine, 'collisionStart', function(event) {
            const pairs = event.pairs;
            
            for (let i = 0; i < pairs.length; i++) {
                const pair = pairs[i];
                const { bodyA, bodyB } = pair;
                
                // Check if bird hit a pig
                if ((bodyA === currentBird && pigs.includes(bodyB)) || 
                    (bodyB === currentBird && pigs.includes(bodyA))) {
                    
                    const pig = bodyA === currentBird ? bodyB : bodyA;
                    const pigIndex = pigs.indexOf(pig);
                    
                    if (pigIndex > -1) {
                        // Remove pig from world and array
                        Matter.World.remove(world, pig);
                        pigs.splice(pigIndex, 1);
                        
                        console.log(`Pig destroyed! ${pigs.length} pigs remaining`);
                        updateScore(1000);
                        
                        // Check win condition immediately
                        if (pigs.length === 0) {
                            setTimeout(() => {
                                console.log('Level Complete! All pigs destroyed!');
                                showLevelComplete();
                            }, 500);
                        }
                    }
                }
            }
        });
        
        // Create ground
        const ground = Matter.Bodies.rectangle(400, 580, 800, 40, { 
            isStatic: true,
            render: { fillStyle: '#8B4513' }
        });
        Matter.World.add(world, ground);
        
        // Create slingshot structure - EXACT FROM SIMPLE TEST
        createSlingshotStructure();
        
        console.log('Game initialized successfully!');
        
        // Set up event listeners
        setupEventListeners();
        
        // Create initial level
        generateLevel(currentLevel);
        
        // Start render loop
        startRenderLoop();
        
        gameInitialized = true;
        
    } catch (error) {
        console.error('Initialization failed:', error);
    }
}

function createSlingshotStructure() {
    // EXACT FROM SIMPLE TEST
    const slingshotBase = Matter.Bodies.rectangle(100, 550, 60, 30, { 
        isStatic: true,
        render: { fillStyle: '#654321' }
    });
    
    const slingshotStem = Matter.Bodies.rectangle(100, 530, 8, 40, { 
        isStatic: true,
        render: { fillStyle: '#8B4513' },
        angle: -0.1
    });
    
    const leftPost = Matter.Bodies.rectangle(85, 495, 8, 35, { 
        isStatic: true,
        render: { fillStyle: '#8B4513' },
        angle: -0.5
    });
    const rightPost = Matter.Bodies.rectangle(115, 495, 8, 35, { 
        isStatic: true,
        render: { fillStyle: '#8B4513' },
        angle: 0.5
    });
    
    Matter.World.add(world, [slingshotBase, slingshotStem, leftPost, rightPost]);
}

function generateLevel(levelNum) {
    // Clear existing entities
    birds = [];
    blocks = [];
    pigs = [];
    
    // Generate birds for this level
    availableBirds = generateBirdsForLevel(levelNum);
    birdsRemaining = availableBirds.length;
    
    // Create structures
    createStructures(levelNum);
    
    // Create pigs
    createPigs(levelNum);
    
    // Create first bird
    createBird();
    
    console.log(`Level ${levelNum} loaded`);
    updateBirdsCount(birdsRemaining);
    updateLevelDisplay(levelNum);
}

function generateBirdsForLevel(levelNum) {
    const birdTypes = ['red', 'red']; // Always start with 2 red birds
    
    if (levelNum >= 2) birdTypes.push('blue');
    if (levelNum >= 3) birdTypes.push('yellow');
    if (levelNum >= 5) birdTypes.push('black');
    if (levelNum >= 4) birdTypes.push('red');
    
    return birdTypes;
}

function createStructures(levelNum) {
    const numStructures = Math.min(1 + Math.floor(levelNum / 2), 3);
    
    for (let i = 0; i < numStructures; i++) {
        const x = 500 + (i * 150) + (Math.random() * 100 - 50);
        const height = 3 + Math.floor(Math.random() * 3);
        
        for (let j = 0; j < height; j++) {
            const block = Matter.Bodies.rectangle(x, 560 - (j * 25), 50, 20, {
                render: { fillStyle: '#8B4513' }
            });
            blocks.push(block);
            Matter.World.add(world, block);
        }
    }
}

function createPigs(levelNum) {
    const numPigs = Math.min(2 + Math.floor(levelNum / 2), 6);
    
    for (let i = 0; i < numPigs; i++) {
        const x = 500 + (Math.random() * 250);
        const y = 500 + (Math.random() * 60);
        
        const pig = Matter.Bodies.circle(x, y, 15, {
            render: { fillStyle: '#90EE90' },
            restitution: 0.3,
            friction: 0.8
        });
        
        pigs.push(pig);
        Matter.World.add(world, pig);
    }
}

function createBird() {
    if (currentBird || availableBirds.length === 0) return;
    
    const birdType = availableBirds.shift();
    birdsRemaining = availableBirds.length;
    
    const birdProps = BIRD_TYPES[birdType];
    
    currentBird = Matter.Bodies.circle(100, 505, 12, {
        render: { fillStyle: birdProps.color },
        restitution: 0.8,
        frictionAir: 0.01,
        density: 0.001,
        birdType: birdType
    });
    
    Matter.World.add(world, currentBird);
    birds.push(currentBird);
    birdLaunched = false;
    
    updateBirdsCount(birdsRemaining + 1);
    console.log(`${birdType} bird ready!`);
}

function setupEventListeners() {
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    
    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove);
    canvas.addEventListener('touchend', handleTouchEnd);
}

// EXACT MOUSE HANDLING FROM SIMPLE TEST
function handleMouseDown(event) {
    if (!currentBird || birdLaunched) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    const birdPos = currentBird.position;
    const distance = Math.sqrt((x - birdPos.x) ** 2 + (y - birdPos.y) ** 2);
    
    if (distance < 50) {
        isAiming = true;
        aimStart = { x, y };
        Matter.Body.setStatic(currentBird, true);
        console.log('Aim and release to launch the bird!');
    }
}

function handleMouseMove(event) {
    if (!isAiming || !currentBird || birdLaunched) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    const slingshotX = 100;
    const slingshotY = 505;
    
    let pullX = x - slingshotX;
    let pullY = y - slingshotY;
    
    const maxPull = 100;
    const pullDistance = Math.sqrt(pullX * pullX + pullY * pullY);
    
    if (pullDistance > maxPull) {
        pullX = (pullX / pullDistance) * maxPull;
        pullY = (pullY / pullDistance) * maxPull;
    }
    
    if (pullX > 50) pullX = 50;
    
    try {
        Matter.Body.setPosition(currentBird, {
            x: slingshotX + pullX,
            y: slingshotY + pullY
        });
    } catch (error) {
        console.warn('Error updating bird position:', error);
    }
}

function handleMouseUp(event) {
    if (!isAiming || !currentBird || birdLaunched) return;
    
    const currentTime = Date.now();
    if (currentTime - lastLaunchTime < 500) return;
    
    const slingshotX = 100;
    const slingshotY = 505;
    
    const birdPos = currentBird.position;
    let pullX = birdPos.x - slingshotX;
    let pullY = birdPos.y - slingshotY;
    
    const forceMultiplier = 0.0008;
    const launchForceX = -pullX * forceMultiplier;
    const launchForceY = -pullY * forceMultiplier;
    
    const pullDistance = Math.sqrt(pullX ** 2 + pullY ** 2);
    if (pullDistance > 10) {
        try {
            Matter.Body.setStatic(currentBird, false);
            
            Matter.Body.setVelocity(currentBird, {
                x: launchForceX * 1000,
                y: launchForceY * 1000
            });
            
            birdLaunched = true;
            lastLaunchTime = currentTime;
            console.log('Bird launched!');
            
            setTimeout(() => {
                if (checkWinCondition()) {
                    console.log('Level Complete!');
                    showLevelComplete();
                } else {
                    currentBird = null;
                    if (availableBirds.length > 0) {
                        createBird();
                    } else {
                        setTimeout(() => {
                            if (pigs.length > 0) {
                                console.log('Game Over!');
                                showGameOver();
                            }
                        }, 2000);
                    }
                }
            }, 3000);
        } catch (error) {
            console.error('Error launching bird:', error);
        }
    } else {
        try {
            Matter.Body.setPosition(currentBird, { x: slingshotX, y: slingshotY });
            Matter.Body.setStatic(currentBird, false);
            console.log('Pull back further!');
        } catch (error) {
            console.error('Error resetting bird position:', error);
        }
    }
    
    isAiming = false;
    aimStart = null;
}

// Touch handlers
function handleTouchStart(event) {
    event.preventDefault();
    if (event.touches && event.touches.length > 0) {
        const touch = event.touches[0];
        handleMouseDown({ clientX: touch.clientX, clientY: touch.clientY });
    }
}

function handleTouchMove(event) {
    event.preventDefault();
    if (event.touches && event.touches.length > 0) {
        const touch = event.touches[0];
        handleMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
    }
}

function handleTouchEnd(event) {
    event.preventDefault();
    if (isAiming && currentBird) {
        handleMouseUp({ clientX: 0, clientY: 0 });
    }
}

function checkWinCondition() {
    return pigs.length === 0;
}

function startRenderLoop() {
    function render() {
        Matter.Engine.update(engine);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw background
        drawLevelBackground();
        
        // Draw all bodies
        const allBodies = Matter.Composite.allBodies(world);
        allBodies.forEach(body => {
            drawBody(body);
        });
        
        // Draw slingshot bands
        if (currentBird && !birdLaunched) {
            const birdPos = currentBird.position;
            const leftPostX = 85, leftPostY = 478;
            const rightPostX = 115, rightPostY = 478;
            
            ctx.strokeStyle = '#654321';
            ctx.lineWidth = 3;
            
            ctx.beginPath();
            ctx.moveTo(leftPostX, leftPostY);
            ctx.lineTo(birdPos.x, birdPos.y);
            ctx.stroke();
            
            ctx.beginPath();
            ctx.moveTo(rightPostX, rightPostY);
            ctx.lineTo(birdPos.x, birdPos.y);
            ctx.stroke();
            
            // Draw trajectory preview
            if (isAiming) {
                const slingshotX = 100, slingshotY = 505;
                let pullX = birdPos.x - slingshotX;
                let pullY = birdPos.y - slingshotY;
                
                const trajectoryScale = 4;
                const trajectoryX = -pullX * trajectoryScale;
                const trajectoryY = -pullY * trajectoryScale;
                
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.lineWidth = 2;
                ctx.setLineDash([6, 6]);
                ctx.beginPath();
                ctx.moveTo(birdPos.x, birdPos.y);
                
                for (let i = 1; i <= 15; i++) {
                    const t = i * 0.05;
                    const x = birdPos.x + trajectoryX * t;
                    const y = birdPos.y + trajectoryY * t + (0.8 * t * t * 300);
                    ctx.lineTo(x, y);
                }
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }
        
        requestAnimationFrame(render);
    }
    
    render();
}

function drawLevelBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    
    switch (currentLevel % 4) {
        case 1:
            gradient.addColorStop(0, '#87CEEB');
            gradient.addColorStop(1, '#98FB98');
            break;
        case 2:
            gradient.addColorStop(0, '#FFB6C1');
            gradient.addColorStop(1, '#FFA07A');
            break;
        case 3:
            gradient.addColorStop(0, '#E6E6FA');
            gradient.addColorStop(1, '#DDA0DD');
            break;
        case 0:
            gradient.addColorStop(0, '#F0E68C');
            gradient.addColorStop(1, '#BDB76B');
            break;
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function drawBody(body) {
    const pos = body.position;
    const angle = body.angle;
    
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);
    
    if (body.circleRadius) {
        ctx.beginPath();
        ctx.arc(0, 0, body.circleRadius, 0, Math.PI * 2);
        ctx.fillStyle = body.render.fillStyle || '#999';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Add bird/pig details
        if (body.render.fillStyle === '#DC143C' || body.render.fillStyle === '#4169E1' || 
            body.render.fillStyle === '#FFD700' || body.render.fillStyle === '#2F2F2F') {
            // Bird eye and beak
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(3, -2, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(4, -2, 1, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#FFA500';
            ctx.beginPath();
            ctx.moveTo(8, 0);
            ctx.lineTo(12, -1);
            ctx.lineTo(12, 1);
            ctx.closePath();
            ctx.fill();
        } else if (body.render.fillStyle === '#90EE90') {
            // Pig details
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(-3, -3, 2, 0, Math.PI * 2);
            ctx.arc(3, -3, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(-3, -3, 1, 0, Math.PI * 2);
            ctx.arc(3, -3, 1, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#FFB6C1';
            ctx.beginPath();
            ctx.ellipse(0, 3, 4, 3, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(-1, 3, 0.5, 0, Math.PI * 2);
            ctx.arc(1, 3, 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
    } else {
        // Draw rectangle
        const vertices = body.vertices;
        if (vertices.length > 0) {
            ctx.beginPath();
            ctx.moveTo(vertices[0].x - pos.x, vertices[0].y - pos.y);
            for (let i = 1; i < vertices.length; i++) {
                ctx.lineTo(vertices[i].x - pos.x, vertices[i].y - pos.y);
            }
            ctx.closePath();
            ctx.fillStyle = body.render.fillStyle || '#999';
            ctx.fill();
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }
    
    ctx.restore();
}

// UI Helper functions
function updateScore(points) {
    currentScore += points;
    const scoreElement = document.getElementById('current-score');
    if (scoreElement) {
        scoreElement.textContent = currentScore.toLocaleString();
    }
}

function updateBirdsCount(count) {
    const birdsElement = document.getElementById('birds-count');
    if (birdsElement) {
        birdsElement.textContent = count.toString();
    }
}

function updateLevelDisplay(level) {
    const levelElement = document.getElementById('current-level');
    if (levelElement) {
        levelElement.textContent = level.toString();
    }
}

function showLevelComplete() {
    const gameOverScreen = document.getElementById('game-over-screen');
    const gameOverTitle = document.getElementById('game-over-title');
    const gameOverMessage = document.getElementById('game-over-message');
    const nextLevelBtn = document.getElementById('next-level-btn');
    
    if (gameOverScreen && gameOverTitle && gameOverMessage) {
        gameOverTitle.textContent = 'Level Complete!';
        gameOverMessage.textContent = `Level ${currentLevel} completed! Score: ${currentScore.toLocaleString()}`;
        
        if (nextLevelBtn) {
            nextLevelBtn.classList.remove('hidden');
        }
        
        gameOverScreen.classList.remove('hidden');
    }
}

function showGameOver() {
    const gameOverScreen = document.getElementById('game-over-screen');
    const gameOverTitle = document.getElementById('game-over-title');
    const gameOverMessage = document.getElementById('game-over-message');
    const nextLevelBtn = document.getElementById('next-level-btn');
    
    if (gameOverScreen && gameOverTitle && gameOverMessage) {
        gameOverTitle.textContent = 'Game Over!';
        gameOverMessage.textContent = `Level ${currentLevel} failed. Try again!`;
        
        if (nextLevelBtn) {
            nextLevelBtn.classList.add('hidden');
        }
        
        gameOverScreen.classList.remove('hidden');
    }
}

function nextLevel() {
    currentLevel++;
    console.log(`Advancing to level ${currentLevel}`);
    resetGame();
}

function resetGame() {
    // Clear world
    Matter.World.clear(world);
    
    // Recreate ground and slingshot
    const ground = Matter.Bodies.rectangle(400, 580, 800, 40, { 
        isStatic: true,
        render: { fillStyle: '#8B4513' }
    });
    Matter.World.add(world, ground);
    createSlingshotStructure();
    
    // Reset variables
    currentBird = null;
    isAiming = false;
    aimStart = null;
    birdLaunched = false;
    
    // Generate new level
    generateLevel(currentLevel);
    
    console.log(`Level ${currentLevel} ready!`);
}

// Initialize when page loads
window.addEventListener('load', () => {
    setTimeout(initializeGame, 500);
});