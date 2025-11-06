// Simplified game implementation based on working test version
let engine, world, canvas, ctx;
let birds = [], blocks = [], pigs = [];
let isAiming = false, aimStart = null, currentBird = null;
let gameRunning = false;
let birdLaunched = false;
let gameInitialized = false;
let lastLaunchTime = 0;

// Game state management
let currentLevel = 1;
let availableBirds = [];
let birdsRemaining = 0;
let gameOver = false;

// Bird types with abilities
const BIRD_TYPES = {
    red: { color: '#DC143C', ability: 'none', description: 'Basic bird' },
    blue: { color: '#4169E1', ability: 'split', description: 'Splits into 3 birds' },
    yellow: { color: '#FFD700', ability: 'speed', description: 'Speed boost' },
    black: { color: '#2F2F2F', ability: 'explode', description: 'Explodes on impact' }
};

// Block types with different durability
const BLOCK_TYPES = {
    wood: { color: '#8B4513', durability: 1, points: 100 },
    ice: { color: '#87CEEB', durability: 0.5, points: 150 },
    stone: { color: '#696969', durability: 2, points: 200 }
};

function updateStatus(message, type = 'info') {
    const scoreElement = document.getElementById('current-score');
    if (scoreElement) {
        // Update score display instead of status for main UI
        console.log(`Status: ${message}`);
    }
}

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
        
        // Add collision detection with improved block damage
        Matter.Events.on(engine, 'collisionStart', function(event) {
            const pairs = event.pairs;
            
            for (let i = 0; i < pairs.length; i++) {
                const pair = pairs[i];
                const { bodyA, bodyB } = pair;
                
                // Skip static bodies (ground, slingshot)
                if (bodyA.isStatic && bodyB.isStatic) continue;
                
                // Calculate collision force
                const velocity = Math.max(
                    Math.sqrt(bodyA.velocity.x ** 2 + bodyA.velocity.y ** 2),
                    Math.sqrt(bodyB.velocity.x ** 2 + bodyB.velocity.y ** 2)
                );
                
                // Check if bird hit a pig
                if ((bodyA.isPig && birds.includes(bodyB)) || 
                    (bodyB.isPig && birds.includes(bodyA))) {
                    
                    const pig = bodyA.isPig ? bodyA : bodyB;
                    const pigIndex = pigs.indexOf(pig);
                    
                    if (pigIndex > -1) {
                        // Remove pig from world and array
                        Matter.World.remove(world, pig);
                        pigs.splice(pigIndex, 1);
                        
                        console.log(`Pig destroyed! ${pigs.length} pigs remaining`);
                        updateScore(1000); // Add score for pig
                        
                        // Check win condition immediately
                        if (pigs.length === 0) {
                            setTimeout(() => {
                                console.log('Level Complete! All pigs destroyed!');
                                showLevelComplete();
                            }, 500);
                        }
                    }
                }
                
                // Check block damage
                [bodyA, bodyB].forEach(body => {
                    if (body.blockType && velocity > 2) {
                        body.durability = (body.durability || BLOCK_TYPES[body.blockType].durability) - velocity * 0.1;
                        
                        if (body.durability <= 0) {
                            // Destroy block
                            Matter.World.remove(world, body);
                            const blockIndex = blocks.indexOf(body);
                            if (blockIndex > -1) {
                                blocks.splice(blockIndex, 1);
                                updateScore(body.points || 100);
                                console.log(`${body.blockType} block destroyed!`);
                            }
                        } else {
                            // Damage block (change color to show damage)
                            const damageRatio = body.durability / BLOCK_TYPES[body.blockType].durability;
                            const originalColor = BLOCK_TYPES[body.blockType].color;
                            body.render.fillStyle = darkenColor(originalColor, damageRatio);
                        }
                    }
                });
            }
        });
        
        // Create ground
        const ground = Matter.Bodies.rectangle(400, 580, 800, 40, { 
            isStatic: true,
            render: { fillStyle: '#8B4513' }
        });
        Matter.World.add(world, ground);
        
        // Create slingshot structure
        createSlingshotStructure();
        
        console.log('Game initialized successfully!');
        
        // Set up event listeners
        setupEventListeners();
        setupAbilityActivation();
        
        // Generate initial level
        generateLevel(currentLevel);
        
        // Start render loop
        startRenderLoop();
        
        gameInitialized = true;
        
    } catch (error) {
        console.error('Initialization failed:', error);
        showError(`Error: ${error.message}`);
    }
}

function createSlingshotStructure() {
    // Create better looking slingshot structure
    const slingshotBase = Matter.Bodies.rectangle(100, 550, 80, 25, { 
        isStatic: true,
        render: { fillStyle: '#654321' },
        label: 'slingshot'
    });
    
    // Create main support post
    const mainPost = Matter.Bodies.rectangle(100, 520, 12, 60, { 
        isStatic: true,
        render: { fillStyle: '#8B4513' },
        label: 'slingshot'
    });
    
    // Create Y-shaped arms that extend outward
    const leftArm = Matter.Bodies.rectangle(85, 490, 8, 30, { 
        isStatic: true,
        render: { fillStyle: '#8B4513' },
        angle: -0.3,
        label: 'slingshot'
    });
    const rightArm = Matter.Bodies.rectangle(115, 490, 8, 30, { 
        isStatic: true,
        render: { fillStyle: '#8B4513' },
        angle: 0.3,
        label: 'slingshot'
    });
    
    Matter.World.add(world, [slingshotBase, mainPost, leftArm, rightArm]);
}

function setupEventListeners() {
    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    
    // Touch events for mobile
    canvas.addEventListener('touchstart', handleTouchStart);
    canvas.addEventListener('touchmove', handleTouchMove);
    canvas.addEventListener('touchend', handleTouchEnd);
}

function generateLevel(levelNum) {
    // Clear existing entities
    birds = [];
    blocks = [];
    pigs = [];
    gameOver = false;
    
    // Level-based randomization seed
    const seed = levelNum * 12345;
    Math.seedrandom = function(seed) {
        const m = 0x80000000; // 2**31
        const a = 1103515245;
        const c = 12345;
        let state = seed ? seed : Math.floor(Math.random() * (m - 1));
        return function() {
            state = (a * state + c) % m;
            return state / (m - 1);
        };
    };
    const random = Math.seedrandom(seed);
    
    // Level difficulty scaling
    const numPigs = Math.min(2 + Math.floor(levelNum / 2), 6);
    const numStructures = Math.min(1 + Math.floor(levelNum / 3), 3);
    
    // Generate birds for this level
    availableBirds = generateBirdsForLevel(levelNum);
    birdsRemaining = availableBirds.length;
    
    // Generate structures with blocks
    generateStructures(numStructures, random);
    
    // Generate pigs
    generatePigs(numPigs, random);
    
    // Create first bird
    createNextBird();
    
    console.log(`Level ${levelNum} loaded - ${numPigs} pigs, ${birdsRemaining} birds available`);
    updateBirdsCount(birdsRemaining);
    updateLevelDisplay(levelNum);
}

function generateBirdsForLevel(levelNum) {
    const birdTypes = ['red', 'red']; // Always start with 2 red birds
    
    if (levelNum >= 2) birdTypes.push('blue'); // Add blue bird from level 2
    if (levelNum >= 3) birdTypes.push('yellow'); // Add yellow bird from level 3
    if (levelNum >= 5) birdTypes.push('black'); // Add black bird from level 5
    if (levelNum >= 4) birdTypes.push('red'); // Extra red bird for harder levels
    
    return birdTypes;
}

function generateStructures(numStructures, random) {
    const structureTypes = ['tower', 'wall', 'pyramid'];
    const blockTypes = Object.keys(BLOCK_TYPES);
    
    for (let i = 0; i < numStructures; i++) {
        const x = 500 + (i * 150) + (random() * 100 - 50);
        const structureType = structureTypes[Math.floor(random() * structureTypes.length)];
        const blockType = blockTypes[Math.floor(random() * blockTypes.length)];
        
        switch (structureType) {
            case 'tower':
                createTower(x, blockType, random);
                break;
            case 'wall':
                createWall(x, blockType, random);
                break;
            case 'pyramid':
                createPyramid(x, blockType, random);
                break;
        }
    }
}

function createTower(x, blockType, random) {
    const height = 3 + Math.floor(random() * 3);
    const blockProps = BLOCK_TYPES[blockType];
    
    for (let i = 0; i < height; i++) {
        const block = Matter.Bodies.rectangle(x, 560 - (i * 25), 50, 20, {
            render: { fillStyle: blockProps.color },
            blockType: blockType,
            durability: blockProps.durability,
            points: blockProps.points
        });
        blocks.push(block);
        Matter.World.add(world, block);
    }
}

function createWall(x, blockType, random) {
    const width = 2 + Math.floor(random() * 2);
    const height = 2 + Math.floor(random() * 2);
    const blockProps = BLOCK_TYPES[blockType];
    
    for (let i = 0; i < width; i++) {
        for (let j = 0; j < height; j++) {
            const block = Matter.Bodies.rectangle(x + (i * 30), 560 - (j * 25), 25, 20, {
                render: { fillStyle: blockProps.color },
                blockType: blockType,
                durability: blockProps.durability,
                points: blockProps.points
            });
            blocks.push(block);
            Matter.World.add(world, block);
        }
    }
}

function createPyramid(x, blockType, random) {
    const levels = 2 + Math.floor(random() * 2);
    const blockProps = BLOCK_TYPES[blockType];
    
    for (let level = 0; level < levels; level++) {
        const blocksInLevel = levels - level;
        for (let i = 0; i < blocksInLevel; i++) {
            const block = Matter.Bodies.rectangle(
                x + (i - (blocksInLevel - 1) / 2) * 30, 
                560 - (level * 25), 
                25, 20, {
                render: { fillStyle: blockProps.color },
                blockType: blockType,
                durability: blockProps.durability,
                points: blockProps.points
            });
            blocks.push(block);
            Matter.World.add(world, block);
        }
    }
}

function generatePigs(numPigs, random) {
    for (let i = 0; i < numPigs; i++) {
        const x = 500 + (random() * 250);
        const y = 400 + (random() * 100);
        
        const pig = Matter.Bodies.circle(x, y, 15, {
            render: { fillStyle: '#90EE90' },
            restitution: 0.3,
            friction: 0.8,
            isPig: true
        });
        
        pigs.push(pig);
        Matter.World.add(world, pig);
    }
}

function createNextBird() {
    if (currentBird || availableBirds.length === 0) return;
    
    const birdType = availableBirds.shift(); // Get next bird type
    birdsRemaining = availableBirds.length;
    
    const birdProps = BIRD_TYPES[birdType];
    
    // Position bird in the center of the Y-shaped slingshot (between the arms)
    currentBird = Matter.Bodies.circle(100, 505, 12, {
        render: { fillStyle: birdProps.color },
        restitution: 0.8,
        frictionAir: 0.01,
        density: 0.001,
        birdType: birdType,
        abilityUsed: false
    });
    
    Matter.World.add(world, currentBird);
    birds.push(currentBird);
    birdLaunched = false;
    
    updateBirdsCount(birdsRemaining + 1); // +1 for current bird
    console.log(`${birdType} bird ready! Ability: ${birdProps.description}`);
}

function activateBirdAbility() {
    if (!currentBird || !birdLaunched || currentBird.abilityUsed) return;
    
    const birdType = currentBird.birdType;
    currentBird.abilityUsed = true;
    
    switch (birdType) {
        case 'blue':
            splitBird();
            break;
        case 'yellow':
            speedBoost();
            break;
        case 'black':
            explodeBird();
            break;
        default:
            console.log('This bird has no special ability');
    }
}

function splitBird() {
    if (!currentBird) return;
    
    const velocity = currentBird.velocity;
    const position = currentBird.position;
    
    // Create 2 additional birds (total of 3)
    for (let i = 0; i < 2; i++) {
        const angle = (i - 0.5) * 0.5; // Spread birds
        const newBird = Matter.Bodies.circle(
            position.x + (i * 20 - 10), 
            position.y + (i * 10 - 5), 
            10, {
            render: { fillStyle: '#4169E1' },
            restitution: 0.8,
            frictionAir: 0.01,
            density: 0.001
        });
        
        Matter.Body.setVelocity(newBird, {
            x: velocity.x + Math.cos(angle) * 50,
            y: velocity.y + Math.sin(angle) * 50
        });
        
        Matter.World.add(world, newBird);
        birds.push(newBird);
    }
    
    console.log('Blue bird split into 3!');
}

function speedBoost() {
    if (!currentBird) return;
    
    const currentVelocity = currentBird.velocity;
    Matter.Body.setVelocity(currentBird, {
        x: currentVelocity.x * 1.5,
        y: currentVelocity.y * 1.5
    });
    
    console.log('Yellow bird speed boost activated!');
}

function explodeBird() {
    if (!currentBird) return;
    
    const position = currentBird.position;
    const explosionRadius = 80;
    
    // Find nearby objects and apply explosion force
    const allBodies = Matter.Composite.allBodies(world);
    allBodies.forEach(body => {
        if (body === currentBird || body.isStatic) return;
        
        const distance = Math.sqrt(
            Math.pow(body.position.x - position.x, 2) + 
            Math.pow(body.position.y - position.y, 2)
        );
        
        if (distance < explosionRadius) {
            const force = (explosionRadius - distance) / explosionRadius * 0.02;
            const angle = Math.atan2(body.position.y - position.y, body.position.x - position.x);
            
            Matter.Body.applyForce(body, body.position, {
                x: Math.cos(angle) * force,
                y: Math.sin(angle) * force
            });
            
            // Destroy blocks in explosion
            if (body.blockType) {
                Matter.World.remove(world, body);
                const blockIndex = blocks.indexOf(body);
                if (blockIndex > -1) {
                    blocks.splice(blockIndex, 1);
                    updateScore(body.points || 100);
                }
            }
        }
    });
    
    console.log('Black bird exploded!');
}

// Mouse and touch event handlers (same as test version)
function handleMouseDown(event) {
    if (!currentBird || birdLaunched) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Check if clicking near bird (larger area for easier interaction)
    const birdPos = currentBird.position;
    const distance = Math.sqrt((x - birdPos.x) ** 2 + (y - birdPos.y) ** 2);
    
    if (distance < 50) { // Larger click area
        isAiming = true;
        aimStart = { x, y };
        // Make bird static while aiming to prevent physics interference
        Matter.Body.setStatic(currentBird, true);
        console.log('Aim and release to launch the bird!');
    }
}

function handleMouseMove(event) {
    if (!isAiming || !currentBird || birdLaunched) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Calculate pull from slingshot center (100, 505) - centered in Y-shaped slingshot
    const slingshotX = 100;
    const slingshotY = 505;
    
    // Calculate pull vector (how far we're pulling back) - EXACT FROM SIMPLE TEST
    let pullX = x - slingshotX;
    let pullY = y - slingshotY;
    
    // Limit pull distance to make it more realistic - EXACT FROM SIMPLE TEST
    const maxPull = 100;
    const pullDistance = Math.sqrt(pullX * pullX + pullY * pullY);
    
    if (pullDistance > maxPull) {
        pullX = (pullX / pullDistance) * maxPull;
        pullY = (pullY / pullDistance) * maxPull;
    }
    
    // Prevent bird from going too far forward (unrealistic) - EXACT FROM SIMPLE TEST
    if (pullX > 50) pullX = 50;
    
    // Update bird position (bird moves with the pull) - EXACT FROM SIMPLE TEST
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
    
    // Prevent rapid launches
    const currentTime = Date.now();
    if (currentTime - lastLaunchTime < 500) return;
    
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Calculate launch force (opposite of pull direction) - EXACT COPY FROM SIMPLE TEST
    const slingshotX = 100;
    const slingshotY = 505;
    
    // Get current bird position (where we pulled to)
    const birdPos = currentBird.position;
    let pullX = birdPos.x - slingshotX;
    let pullY = birdPos.y - slingshotY;
    
    // Launch force is opposite to pull direction (slingshot physics) - EXACT FROM TEST
    const forceMultiplier = 0.0008;
    const launchForceX = -pullX * forceMultiplier;
    const launchForceY = -pullY * forceMultiplier;
    
    // Minimum launch force check
    const pullDistance = Math.sqrt(pullX ** 2 + pullY ** 2);
    if (pullDistance > 10) { // Minimum pull distance
        try {
            // Make bird dynamic again for launch
            Matter.Body.setStatic(currentBird, false);
            
            // Launch bird with improved physics - EXACT FROM TEST VERSION
            Matter.Body.setVelocity(currentBird, {
                x: launchForceX * 1000,
                y: launchForceY * 1000
            });
            
            birdLaunched = true;
            lastLaunchTime = currentTime;
            console.log('Bird launched! Destroy the pigs!');
            
            // Create new bird after delay or check game over
            setTimeout(() => {
                if (checkWinCondition()) {
                    console.log('Level Complete! All pigs destroyed!');
                    showLevelComplete();
                } else {
                    currentBird = null;
                    if (availableBirds.length > 0) {
                        createNextBird();
                    } else {
                        // No more birds - check if game over
                        setTimeout(() => {
                            if (pigs.length > 0) {
                                console.log('Game Over! No more birds and pigs remain!');
                                showGameOver();
                            }
                        }, 2000);
                    }
                }
            }, 3000);
        } catch (error) {
            console.error('Error launching bird:', error);
            console.log('Error launching bird. Try again!');
        }
    } else {
        // Not enough force, return bird to original position
        try {
            Matter.Body.setPosition(currentBird, { x: slingshotX, y: slingshotY });
            Matter.Body.setStatic(currentBird, false);
            console.log('Pull back further to launch the bird!');
        } catch (error) {
            console.error('Error resetting bird position:', error);
        }
    }
    
    isAiming = false;
    aimStart = null;
}

// Touch event handlers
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
        // Update physics
        Matter.Engine.update(engine);
        
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw background based on level
        drawLevelBackground();
        
        // Draw all bodies
        const allBodies = Matter.Composite.allBodies(world);
        allBodies.forEach(body => {
            drawBody(body);
        });
        
        // Draw slingshot bands (only if bird hasn't been launched)
        if (currentBird && !birdLaunched) {
            const birdPos = currentBird.position;
            // Adjusted for angled Y-shaped slingshot
            const leftPostX = 85, leftPostY = 478;
            const rightPostX = 115, rightPostY = 478;
            
            // Draw elastic bands
            ctx.strokeStyle = '#654321';
            ctx.lineWidth = 3;
            
            // Left band
            ctx.beginPath();
            ctx.moveTo(leftPostX, leftPostY);
            ctx.lineTo(birdPos.x, birdPos.y);
            ctx.stroke();
            
            // Right band
            ctx.beginPath();
            ctx.moveTo(rightPostX, rightPostY);
            ctx.lineTo(birdPos.x, birdPos.y);
            ctx.stroke();
            
            // Draw trajectory preview when aiming
            if (isAiming) {
                const slingshotX = 100, slingshotY = 505;
                let pullX = birdPos.x - slingshotX;
                let pullY = birdPos.y - slingshotY;
                
                // Show trajectory (opposite direction)
                const trajectoryScale = 4;
                const trajectoryX = -pullX * trajectoryScale;
                const trajectoryY = -pullY * trajectoryScale;
                
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.lineWidth = 2;
                ctx.setLineDash([6, 6]);
                ctx.beginPath();
                ctx.moveTo(birdPos.x, birdPos.y);
                
                // Draw trajectory arc with proper physics
                for (let i = 1; i <= 15; i++) {
                    const t = i * 0.05;
                    const x = birdPos.x + trajectoryX * t;
                    const y = birdPos.y + trajectoryY * t + (0.8 * t * t * 300); // Gravity effect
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

function drawBody(body) {
    const pos = body.position;
    const angle = body.angle;
    
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);
    
    if (body.circleRadius) {
        // Draw circle
        ctx.beginPath();
        ctx.arc(0, 0, body.circleRadius, 0, Math.PI * 2);
        ctx.fillStyle = body.render.fillStyle || '#999';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Add details for birds and pigs
        if (body.render.fillStyle === '#DC143C') {
            // Bird eye and beak
            ctx.fillStyle = 'white';
            ctx.beginPath();
            ctx.arc(3, -2, 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(4, -2, 1, 0, Math.PI * 2);
            ctx.fill();
            
            // Beak
            ctx.fillStyle = '#FFA500';
            ctx.beginPath();
            ctx.moveTo(8, 0);
            ctx.lineTo(12, -1);
            ctx.lineTo(12, 1);
            ctx.closePath();
            ctx.fill();
        } else if (body.render.fillStyle === '#90EE90') {
            // Pig eyes and snout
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
            
            // Snout
            ctx.fillStyle = '#FFB6C1';
            ctx.beginPath();
            ctx.ellipse(0, 3, 4, 3, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // Nostrils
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

function drawLevelBackground() {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    
    // Different backgrounds for different levels
    switch (currentLevel % 4) {
        case 1:
            gradient.addColorStop(0, '#87CEEB'); // Sky blue
            gradient.addColorStop(1, '#98FB98'); // Pale green
            break;
        case 2:
            gradient.addColorStop(0, '#FFB6C1'); // Light pink
            gradient.addColorStop(1, '#FFA07A'); // Light salmon
            break;
        case 3:
            gradient.addColorStop(0, '#E6E6FA'); // Lavender
            gradient.addColorStop(1, '#DDA0DD'); // Plum
            break;
        case 0:
            gradient.addColorStop(0, '#F0E68C'); // Khaki
            gradient.addColorStop(1, '#BDB76B'); // Dark khaki
            break;
    }
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

// Add click handler for bird abilities
function setupAbilityActivation() {
    canvas.addEventListener('click', function(event) {
        if (birdLaunched && currentBird && !currentBird.abilityUsed) {
            activateBirdAbility();
        }
    });
    
    // Also allow spacebar for ability activation
    document.addEventListener('keydown', function(event) {
        if (event.code === 'Space' && birdLaunched && currentBird && !currentBird.abilityUsed) {
            event.preventDefault();
            activateBirdAbility();
        }
    });
}

// UI Helper functions
let currentScore = 0;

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
    gameOver = true;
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

function showError(message) {
    console.error(message);
    const gameOverScreen = document.getElementById('game-over-screen');
    const gameOverTitle = document.getElementById('game-over-title');
    const gameOverMessage = document.getElementById('game-over-message');
    
    if (gameOverScreen && gameOverTitle && gameOverMessage) {
        gameOverTitle.textContent = 'Error';
        gameOverMessage.textContent = message;
        gameOverScreen.classList.remove('hidden');
    }
}

function darkenColor(color, ratio) {
    // Convert hex to RGB, darken, and convert back
    const hex = color.replace('#', '');
    const r = Math.floor(parseInt(hex.substr(0, 2), 16) * ratio);
    const g = Math.floor(parseInt(hex.substr(2, 2), 16) * ratio);
    const b = Math.floor(parseInt(hex.substr(4, 2), 16) * ratio);
    return `rgb(${r}, ${g}, ${b})`;
}

function nextLevel() {
    currentLevel++;
    console.log(`Advancing to level ${currentLevel}`);
    resetGame();
}

// Game control functions
function startGame() {
    gameRunning = true;
    console.log('Game started! Click and drag the bird to aim! Click during flight to use special abilities!');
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
    gameOver = false;
    
    // Don't reset score and level if advancing to next level
    if (gameOver || currentLevel === 1) {
        currentScore = 0;
        currentLevel = 1;
        updateScore(0);
    }
    
    // Generate new level
    generateLevel(currentLevel);
    
    console.log(`Level ${currentLevel} ready! Use different bird abilities by clicking during flight!`);
}

// Initialize when page loads
window.addEventListener('load', () => {
    setTimeout(initializeGame, 500); // Small delay to ensure Matter.js is ready
});