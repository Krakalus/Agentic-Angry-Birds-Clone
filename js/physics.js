/**
 * Physics System Module - Matter.js integration and entity management
 * Handles physics simulation, collision detection, and entity lifecycle
 */

// Check if Matter.js is available
if (typeof Matter === 'undefined') {
    throw new Error('Matter.js is required but not loaded. Please include Matter.js before this module.');
}

// Destructure Matter.js components for easier access
const { Engine, Render, World, Bodies, Body, Events, Constraint, Vector } = Matter;

/**
 * Manages collision detection and damage calculations
 */
class CollisionHandler {
    constructor() {
        this.damageThresholds = {
            wood: 50,
            ice: 30,
            stone: 100
        };
    }

    /**
     * Calculate damage based on collision force
     * @param {Object} collision - Matter.js collision event data
     * @returns {number} Calculated damage value
     */
    calculateDamage(collision) {
        const { bodyA, bodyB } = collision;
        
        // Get collision force magnitude
        const force = Vector.magnitude(collision.collision.normal);
        const speed = Math.max(
            Vector.magnitude(bodyA.velocity || { x: 0, y: 0 }),
            Vector.magnitude(bodyB.velocity || { x: 0, y: 0 })
        );
        
        // Calculate damage based on force and speed
        const damage = force * speed * 10; // Scale factor for realistic damage
        return Math.max(0, damage);
    }

    /**
     * Apply destruction logic to a body based on damage
     * @param {Matter.Body} body - Physics body to potentially destroy
     * @param {number} damage - Damage amount to apply
     * @returns {boolean} True if body should be destroyed
     */
    applyDestruction(body, damage) {
        if (!body.gameEntity) return false;
        
        const entity = body.gameEntity;
        const threshold = this.damageThresholds[entity.material] || 0;
        
        // Pigs are destroyed on any contact with birds or blocks
        if (entity.type === 'pig') {
            return true;
        }
        
        // Blocks are destroyed if damage exceeds threshold
        if (entity.type === 'block' && damage >= threshold) {
            return true;
        }
        
        return false;
    }

    /**
     * Trigger chain reaction effects from destruction epicenter
     * @param {Object} epicenter - Position of destruction
     * @param {Array} nearbyBodies - Bodies within explosion radius
     */
    triggerChainReaction(epicenter, nearbyBodies) {
        const explosionForce = 0.02;
        const explosionRadius = 100;
        
        nearbyBodies.forEach(body => {
            const distance = Vector.magnitude(Vector.sub(body.position, epicenter));
            if (distance < explosionRadius && distance > 0) {
                const force = explosionForce * (1 - distance / explosionRadius);
                const direction = Vector.normalise(Vector.sub(body.position, epicenter));
                const impulse = Vector.mult(direction, force);
                
                Body.applyForce(body, body.position, impulse);
            }
        });
    }
}

/**
 * Bird entity class with special abilities
 */
class Bird {
    constructor(type, position, body) {
        this.id = this.generateId();
        this.type = 'bird';
        this.birdType = type; // 'red', 'blue', 'yellow', 'black'
        this.body = body;
        this.position = position;
        this.launched = false;
        this.specialUsed = false;
        this.destroyed = false;
        this.splitBirds = []; // For blue bird split ability
        
        // Bird type properties
        this.abilities = {
            red: { color: '#DC143C', ability: 'none', description: 'Basic bird' },
            blue: { color: '#4169E1', ability: 'split', description: 'Splits into 3 birds' },
            yellow: { color: '#FFD700', ability: 'speed', description: 'Speed boost' },
            black: { color: '#2F2F2F', ability: 'explode', description: 'Explodes on impact' }
        };
    }
    
    /**
     * Generate unique ID for bird
     * @returns {string} Unique identifier
     */
    generateId() {
        return 'bird_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Activate bird's special ability
     * @param {PhysicsManager} physicsManager - Physics manager instance for creating new entities
     * @returns {Array|boolean} Array of new birds for split ability, or true/false for other abilities
     */
    activateSpecial(physicsManager) {
        if (this.specialUsed || !this.launched) {
            return false;
        }

        this.specialUsed = true;

        switch (this.birdType) {
            case 'blue':
                return this.split(physicsManager);
            case 'yellow':
                return this.accelerate();
            case 'black':
                return this.explode(physicsManager);
            case 'red':
            default:
                return false; // Red bird has no special ability
        }
    }

    /**
     * Blue bird split ability - creates three separate birds
     * @param {PhysicsManager} physicsManager - Physics manager for creating new birds
     * @returns {Array} Array of newly created bird entities
     */
    split(physicsManager) {
        if (!this.body || this.destroyed) {
            return [];
        }

        const currentVelocity = this.body.velocity;
        const currentPosition = this.body.position;
        const splitCount = 3;
        const spreadAngle = Math.PI / 6; // 30 degrees spread
        const velocityMagnitude = Vector.magnitude(currentVelocity);
        
        // Calculate base angle from current velocity
        const baseAngle = Math.atan2(currentVelocity.y, currentVelocity.x);
        
        const newBirds = [];
        
        for (let i = 0; i < splitCount; i++) {
            // Calculate spread angles: -15°, 0°, +15°
            const angleOffset = (i - 1) * (spreadAngle / 2);
            const newAngle = baseAngle + angleOffset;
            
            // Calculate new velocity with slight speed variation
            const speedMultiplier = 0.8 + (Math.random() * 0.4); // 0.8 to 1.2
            const newVelocity = {
                x: Math.cos(newAngle) * velocityMagnitude * speedMultiplier,
                y: Math.sin(newAngle) * velocityMagnitude * speedMultiplier
            };
            
            // Create new bird slightly offset from original position
            const offsetDistance = 10;
            const offsetAngle = (i - 1) * (Math.PI / 3); // 120° apart
            const newPosition = {
                x: currentPosition.x + Math.cos(offsetAngle) * offsetDistance,
                y: currentPosition.y + Math.sin(offsetAngle) * offsetDistance
            };
            
            // Create new blue bird
            const newBird = physicsManager.createBird('blue', newPosition);
            newBird.launched = true;
            newBird.specialUsed = true; // Split birds cannot split again
            
            // Apply velocity to new bird
            Body.setVelocity(newBird.body, newVelocity);
            
            newBirds.push(newBird);
            this.splitBirds.push(newBird);
        }
        
        // Mark original bird for destruction
        physicsManager.markForDestruction(this.body);
        
        return newBirds;
    }

    /**
     * Yellow bird acceleration ability
     * @returns {boolean} True if acceleration was applied
     */
    accelerate() {
        if (!this.body || this.destroyed) {
            return false;
        }

        const currentVelocity = this.body.velocity;
        const accelerationMultiplier = 1.5; // 50% speed boost
        
        // Calculate acceleration force in direction of current movement
        const velocityMagnitude = Vector.magnitude(currentVelocity);
        
        if (velocityMagnitude > 0) {
            const normalizedVelocity = Vector.normalise(currentVelocity);
            const accelerationForce = Vector.mult(normalizedVelocity, velocityMagnitude * (accelerationMultiplier - 1));
            
            // Apply acceleration force
            Body.applyForce(this.body, this.body.position, accelerationForce);
            
            return true;
        }
        
        return false;
    }

    /**
     * Black bird explosion ability
     * @param {PhysicsManager} physicsManager - Physics manager for accessing world bodies
     * @returns {boolean} True if explosion was triggered
     */
    explode(physicsManager) {
        if (!this.body || this.destroyed) {
            return false;
        }

        const position = this.body.position;
        const explosionRadius = 80;
        
        // Find nearby objects and apply explosion force
        const allBodies = physicsManager.getWorld().bodies;
        allBodies.forEach(body => {
            if (body === this.body || body.isStatic) return;
            
            const distance = Vector.magnitude(Vector.sub(body.position, position));
            
            if (distance < explosionRadius) {
                const force = (explosionRadius - distance) / explosionRadius * 0.02;
                const direction = Vector.normalise(Vector.sub(body.position, position));
                const impulse = Vector.mult(direction, force);
                
                Body.applyForce(body, body.position, impulse);
                
                // Mark blocks for destruction if they're close enough
                if (body.gameEntity && body.gameEntity.type === 'block' && distance < explosionRadius * 0.6) {
                    physicsManager.markForDestruction(body);
                }
            }
        });
        
        console.log('Black bird exploded!');
        return true;
    }

    /**
     * Generate unique ID for bird
     * @returns {string} Unique identifier
     */
    generateId() {
        return 'bird_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
    }

    /**
     * Check if bird is still active (not destroyed and in bounds)
     * @param {Object} worldBounds - World boundary limits
     * @returns {boolean} True if bird is active
     */
    isActive(worldBounds = { minX: -100, maxX: 1000, minY: -100, maxY: 700 }) {
        if (this.destroyed || !this.body) {
            return false;
        }

        const pos = this.body.position;
        const vel = this.body.velocity;
        const speed = Vector.magnitude(vel);
        
        // Bird is inactive if it's out of bounds or moving very slowly
        const outOfBounds = pos.x < worldBounds.minX || pos.x > worldBounds.maxX || 
                           pos.y < worldBounds.minY || pos.y > worldBounds.maxY;
        const almostStopped = speed < 0.5 && pos.y > 500; // On ground and barely moving
        
        return !outOfBounds && !almostStopped;
    }

    /**
     * Get bird status for UI display
     * @returns {Object} Bird status information
     */
    getStatus() {
        return {
            id: this.id,
            type: this.birdType,
            launched: this.launched,
            specialUsed: this.specialUsed,
            destroyed: this.destroyed,
            position: this.body ? { x: this.body.position.x, y: this.body.position.y } : null,
            velocity: this.body ? { x: this.body.velocity.x, y: this.body.velocity.y } : null,
            splitBirds: this.splitBirds.map(bird => bird.id)
        };
    }
}

/**
 * Main physics manager class handling Matter.js engine and entity management
 */
class PhysicsManager {
    constructor(canvas) {
        this.canvas = canvas;
        this.entities = new Map(); // Track all game entities
        this.collisionHandler = new CollisionHandler();
        this.bodiesToDestroy = new Set(); // Bodies marked for destruction
        this.audioCallback = null; // Callback for audio events
        
        this.initializeEngine();
        this.setupCollisionDetection();
        this.createWorldBounds();
    }

    /**
     * Initialize Matter.js engine with optimized settings
     */
    initializeEngine() {
        // Create engine with optimized settings
        this.engine = Engine.create();
        this.world = this.engine.world;
        
        // Configure engine settings for performance
        this.engine.world.gravity.y = 0.8; // Realistic gravity
        this.engine.world.gravity.x = 0;
        
        // Enable optimizations
        this.engine.enableSleeping = true;
        this.engine.broadphase.controller = Matter.Grid; // Use grid broadphase for better performance
        
        // Timing settings
        this.engine.timing.timeScale = 1;
        this.engine.timing.timestamp = 0;
        
        // Performance optimization settings
        this.optimizationSettings = {
            enableSleeping: true,
            broadphase: 'grid',
            constraintIterations: 2,
            positionIterations: 6,
            reducedAccuracy: false
        };
        
        console.log('Physics engine initialized successfully');
    }

    /**
     * Set up collision detection and event handling
     */
    setupCollisionDetection() {
        Events.on(this.engine, 'collisionStart', (event) => {
            this.handleCollision(event);
        });
        
        Events.on(this.engine, 'beforeUpdate', () => {
            this.cleanupDestroyedBodies();
        });
    }

    /**
     * Create invisible world boundaries
     */
    createWorldBounds() {
        const thickness = 50;
        const width = this.canvas.width;
        const height = this.canvas.height;
        
        // Ground - position it properly visible in the game area
        const ground = Bodies.rectangle(width / 2, 580, width, 40, {
            isStatic: true,
            label: 'ground',
            render: { fillStyle: '#8B4513' }
        });
        
        // Left wall
        const leftWall = Bodies.rectangle(-thickness / 2, height / 2, thickness, height, {
            isStatic: true,
            label: 'leftWall'
        });
        
        // Right wall  
        const rightWall = Bodies.rectangle(width + thickness / 2, height / 2, thickness, height, {
            isStatic: true,
            label: 'rightWall'
        });
        
        World.add(this.world, [ground, leftWall, rightWall]);
        
        // Create slingshot structure (like in test version)
        this.createSlingshotStructure();
    }

    /**
     * Create slingshot structure with angled posts
     */
    createSlingshotStructure() {
        // Create angled slingshot structure for clear bird path (from test version)
        const slingshotBase = Bodies.rectangle(100, 550, 60, 30, { 
            isStatic: true,
            render: { fillStyle: '#654321' },
            label: 'slingshotBase'
        });
        
        // Create stem (angled slightly back to give bird clear shot)
        const slingshotStem = Bodies.rectangle(100, 530, 8, 40, { 
            isStatic: true,
            render: { fillStyle: '#8B4513' },
            angle: -0.1, // Slight backward angle
            label: 'slingshotStem'
        });
        
        // Create Y-shaped posts that angle outward from the stem
        const leftPost = Bodies.rectangle(85, 495, 8, 35, { 
            isStatic: true,
            render: { fillStyle: '#8B4513' },
            angle: -0.5, // Angle outward more
            label: 'slingshotLeftPost'
        });
        const rightPost = Bodies.rectangle(115, 495, 8, 35, { 
            isStatic: true,
            render: { fillStyle: '#8B4513' },
            angle: 0.5, // Angle outward more
            label: 'slingshotRightPost'
        });
        
        World.add(this.world, [slingshotBase, slingshotStem, leftPost, rightPost]);
    }

    /**
     * Create a bird entity with physics body
     * @param {string} type - Bird type ('red', 'blue', 'yellow')
     * @param {Object} position - {x, y} position
     * @returns {Bird} Created bird entity
     */
    createBird(type, position) {
        const birdRadius = 12; // Match test version
        
        // Bird type colors
        const birdColors = {
            red: '#DC143C',
            blue: '#4169E1', 
            yellow: '#FFD700',
            black: '#2F2F2F'
        };
        
        const birdOptions = {
            density: 0.001, // Match test version - lighter for better physics
            friction: 0.8,
            frictionAir: 0.01,
            restitution: 0.8, // Match test version
            label: `bird-${type}`,
            render: { fillStyle: birdColors[type] || birdColors.red }
        };
        
        const body = Bodies.circle(position.x, position.y, birdRadius, birdOptions);
        
        // Create Bird instance
        const bird = new Bird(type, position, body);
        
        // Link entity to physics body
        body.gameEntity = bird;
        
        // Store entity
        this.entities.set(bird.id, bird);
        
        // Add to physics world
        World.add(this.world, body);
        
        return bird;
    }

    /**
     * Create a block entity with physics body
     * @param {string} material - Block material ('wood', 'ice', 'stone')
     * @param {Object} position - {x, y} position
     * @param {Object} dimensions - {width, height} dimensions
     * @returns {Object} Created block entity
     */
    createBlock(material, position, dimensions) {
        const materialProperties = {
            wood: { density: 0.0008, friction: 0.4, restitution: 0.2 },
            ice: { density: 0.0006, friction: 0.1, restitution: 0.8 },
            stone: { density: 0.002, friction: 0.6, restitution: 0.1 }
        };
        
        const props = materialProperties[material] || materialProperties.wood;
        const blockOptions = {
            ...props,
            label: `block-${material}`
        };
        
        const body = Bodies.rectangle(
            position.x, 
            position.y, 
            dimensions.width, 
            dimensions.height, 
            blockOptions
        );
        
        const entity = {
            id: this.generateId(),
            type: 'block',
            material: material,
            body: body,
            health: this.getMaxHealth(material),
            destroyed: false
        };
        
        // Link entity to physics body
        body.gameEntity = entity;
        
        // Store entity
        this.entities.set(entity.id, entity);
        
        // Add to physics world
        World.add(this.world, body);
        
        return entity;
    }

    /**
     * Create a pig entity with physics body
     * @param {Object} position - {x, y} position
     * @returns {Object} Created pig entity
     */
    createPig(position) {
        const pigRadius = 20;
        const pigOptions = {
            density: 0.0005,
            friction: 0.3,
            frictionAir: 0.02,
            restitution: 0.4,
            label: 'pig'
        };
        
        const body = Bodies.circle(position.x, position.y, pigRadius, pigOptions);
        
        const entity = {
            id: this.generateId(),
            type: 'pig',
            body: body,
            points: 1000,
            destroyed: false
        };
        
        // Link entity to physics body
        body.gameEntity = entity;
        
        // Store entity
        this.entities.set(entity.id, entity);
        
        // Add to physics world
        World.add(this.world, body);
        
        return entity;
    }

    /**
     * Handle collision events
     * @param {Object} event - Matter.js collision event
     */
    handleCollision(event) {
        event.pairs.forEach(pair => {
            const { bodyA, bodyB } = pair;
            
            // Skip if either body is static (ground, walls)
            if (bodyA.isStatic || bodyB.isStatic) return;
            
            // Skip if either body doesn't have a game entity
            if (!bodyA.gameEntity || !bodyB.gameEntity) return;
            
            // Get entities
            const entityA = bodyA.gameEntity;
            const entityB = bodyB.gameEntity;
            
            // Check for bird-pig collision (immediate pig destruction like in test version)
            if ((entityA.type === 'bird' && entityB.type === 'pig') || 
                (entityB.type === 'bird' && entityA.type === 'pig')) {
                
                const pig = entityA.type === 'pig' ? bodyA : bodyB;
                const bird = entityA.type === 'bird' ? bodyA : bodyB;
                
                // Immediately destroy pig on bird contact
                if (!pig.gameEntity.destroyed) {
                    this.markForDestruction(pig);
                    
                    // Play collision sound
                    if (this.audioCallback) {
                        this.audioCallback('collision', 0.8);
                    }
                    
                    console.log('Pig destroyed by bird collision!');
                }
            }
            
            // Calculate collision damage for blocks
            const damage = this.collisionHandler.calculateDamage(pair);
            
            // Play collision sound based on impact intensity
            if (this.audioCallback && damage > 0) {
                const intensity = Math.min(damage / 50, 1); // Normalize to 0-1
                this.audioCallback('collision', intensity);
            }
            
            // Check if blocks should be destroyed (but not pigs - they're handled above)
            if (entityA.type === 'block') {
                const destroyA = this.collisionHandler.applyDestruction(bodyA, damage);
                if (destroyA) {
                    this.markForDestruction(bodyA);
                }
            }
            
            if (entityB.type === 'block') {
                const destroyB = this.collisionHandler.applyDestruction(bodyB, damage);
                if (destroyB) {
                    this.markForDestruction(bodyB);
                }
            }
            
            // Trigger chain reaction if something was destroyed
            if (entityA.destroyed || entityB.destroyed) {
                const epicenter = pair.collision.supports[0] || bodyA.position;
                const nearbyBodies = this.getBodiesInRadius(epicenter, 100);
                this.collisionHandler.triggerChainReaction(epicenter, nearbyBodies);
            }
        });
    }

    /**
     * Set audio callback for collision events
     * @param {Function} callback - Audio callback function
     */
    setAudioCallback(callback) {
        this.audioCallback = callback;
    }

    /**
     * Mark a body for destruction (will be removed on next update)
     * @param {Matter.Body} body - Body to destroy
     */
    markForDestruction(body) {
        if (body.gameEntity) {
            body.gameEntity.destroyed = true;
            this.bodiesToDestroy.add(body);
        }
    }

    /**
     * Clean up bodies marked for destruction
     */
    cleanupDestroyedBodies() {
        this.bodiesToDestroy.forEach(body => {
            if (body.gameEntity) {
                // Remove from entities map
                this.entities.delete(body.gameEntity.id);
                
                // Remove from physics world
                World.remove(this.world, body);
            }
        });
        
        // Clear the destruction queue
        this.bodiesToDestroy.clear();
    }

    /**
     * Get all physics bodies within a radius of a point
     * @param {Object} center - {x, y} center point
     * @param {number} radius - Search radius
     * @returns {Array} Array of bodies within radius
     */
    getBodiesInRadius(center, radius) {
        return this.world.bodies.filter(body => {
            if (body.isStatic) return false;
            const distance = Vector.magnitude(Vector.sub(body.position, center));
            return distance <= radius;
        });
    }

    /**
     * Get maximum health for a material type
     * @param {string} material - Material type
     * @returns {number} Maximum health value
     */
    getMaxHealth(material) {
        const healthMap = {
            wood: 100,
            ice: 60,
            stone: 200
        };
        return healthMap[material] || 100;
    }

    /**
     * Generate unique ID for entities
     * @returns {string} Unique identifier
     */
    generateId() {
        return 'entity_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Step the physics simulation forward
     * @param {number} deltaTime - Time step in milliseconds
     */
    step(deltaTime) {
        // Ensure deltaTime is reasonable (cap at 50ms to prevent large jumps)
        const cappedDelta = Math.min(deltaTime, 50);
        
        // Update engine
        Engine.update(this.engine, cappedDelta);
    }

    /**
     * Get all entities of a specific type
     * @param {string} type - Entity type to filter by
     * @returns {Array} Array of entities of the specified type
     */
    getEntitiesByType(type) {
        return Array.from(this.entities.values()).filter(entity => entity.type === type);
    }

    /**
     * Get entity by ID
     * @param {string} id - Entity ID
     * @returns {Object|null} Entity or null if not found
     */
    getEntity(id) {
        return this.entities.get(id) || null;
    }

    /**
     * Remove all entities and reset the physics world
     */
    reset() {
        // Clear all entities
        this.entities.clear();
        this.bodiesToDestroy.clear();
        
        // Remove all non-static bodies from world
        const bodiesToRemove = this.world.bodies.filter(body => !body.isStatic);
        World.remove(this.world, bodiesToRemove);
        
        console.log('Physics world reset');
    }

    /**
     * Get physics engine for external access (e.g., rendering)
     * @returns {Matter.Engine} The Matter.js engine
     */
    getEngine() {
        return this.engine;
    }

    /**
     * Get physics world for external access
     * @returns {Matter.World} The Matter.js world
     */
    getWorld() {
        return this.world;
    }

    /**
     * Launch a bird with given velocity
     * @param {Bird} bird - Bird to launch
     * @param {Object} velocity - Launch velocity {x, y}
     */
    launchBird(bird, velocity) {
        if (!bird || !bird.body || bird.launched) {
            console.log('Launch failed - invalid bird or already launched');
            return false;
        }

        try {
            // EXACT PHYSICS FROM SIMPLE TEST - Make bird dynamic again for launch
            Body.setStatic(bird.body, false);
            
            // EXACT PHYSICS FROM SIMPLE TEST - Apply velocity directly
            Body.setVelocity(bird.body, {
                x: velocity.x,
                y: velocity.y
            });
            
            bird.launched = true;
            console.log(`Physics: Bird launched with velocity:`, velocity);
            console.log(`Physics: Bird body velocity after launch:`, bird.body.velocity);
            return true;
        } catch (error) {
            console.error('Physics: Error launching bird:', error);
            return false;
        }
    }

    /**
     * Activate special ability for a bird
     * @param {Bird} bird - Bird to activate special ability for
     * @returns {Array|boolean} Result of special ability activation
     */
    activateBirdSpecial(bird) {
        if (!bird || !(bird instanceof Bird)) {
            return false;
        }

        return bird.activateSpecial(this);
    }

    /**
     * Get all active birds (launched and still in play)
     * @returns {Array} Array of active bird entities
     */
    getActiveBirds() {
        return this.getEntitiesByType('bird').filter(bird => 
            bird instanceof Bird && bird.launched && bird.isActive()
        );
    }

    /**
     * Get all birds that haven't been launched yet
     * @returns {Array} Array of unlaunched bird entities
     */
    getUnlaunchedBirds() {
        return this.getEntitiesByType('bird').filter(bird => 
            bird instanceof Bird && !bird.launched && !bird.destroyed
        );
    }

    /**
     * Check if any birds are still active in the level
     * @returns {boolean} True if there are active birds
     */
    hasActiveBirds() {
        return this.getActiveBirds().length > 0;
    }

    /**
     * Get bird count by type
     * @param {string} type - Bird type ('red', 'blue', 'yellow')
     * @returns {number} Count of birds of specified type
     */
    getBirdCountByType(type) {
        return this.getEntitiesByType('bird').filter(bird => 
            bird instanceof Bird && bird.birdType === type && !bird.destroyed
        ).length;
    }

    /**
     * Get total remaining bird count (unlaunched)
     * @returns {number} Number of birds available to launch
     */
    getRemainingBirdCount() {
        return this.getUnlaunchedBirds().length;
    }

    /**
     * Apply performance optimizations to the physics engine
     * @param {Object} optimizations - Optimization settings
     */
    applyOptimizations(optimizations) {
        try {
            if (optimizations.enableSleeping !== undefined) {
                this.engine.enableSleeping = optimizations.enableSleeping;
            }
            
            if (optimizations.broadphase === 'grid') {
                this.engine.broadphase.controller = Matter.Grid;
            }
            
            if (optimizations.constraintIterations !== undefined) {
                this.engine.constraintIterations = optimizations.constraintIterations;
            }
            
            if (optimizations.positionIterations !== undefined) {
                this.engine.positionIterations = optimizations.positionIterations;
            }
            
            if (optimizations.reducedAccuracy) {
                // Reduce physics accuracy for better performance
                this.engine.timing.timeScale = 0.9;
                this.engine.velocityIterations = 4;
                this.engine.positionIterations = 3;
            }
            
            this.optimizationSettings = { ...this.optimizationSettings, ...optimizations };
            
        } catch (error) {
            console.warn('Failed to apply physics optimizations:', error);
        }
    }

    /**
     * Get current optimization settings
     * @returns {Object} Current optimization settings
     */
    getOptimizationSettings() {
        return { ...this.optimizationSettings };
    }

    /**
     * Force cleanup of destroyed bodies (enhanced version)
     */
    forceCleanup() {
        try {
            // Clean up destroyed bodies
            this.cleanupDestroyedBodies();
            
            // Remove sleeping bodies that are out of bounds
            const outOfBoundsBodies = this.world.bodies.filter(body => {
                if (body.isStatic) return false;
                
                const pos = body.position;
                const bounds = { minX: -200, maxX: 1200, minY: -200, maxY: 800 };
                
                return pos.x < bounds.minX || pos.x > bounds.maxX || 
                       pos.y < bounds.minY || pos.y > bounds.maxY;
            });
            
            outOfBoundsBodies.forEach(body => {
                if (body.gameEntity) {
                    body.gameEntity.destroyed = true;
                    this.entities.delete(body.gameEntity.id);
                }
                World.remove(this.world, body);
            });
            
            if (outOfBoundsBodies.length > 0) {
                console.log(`Cleaned up ${outOfBoundsBodies.length} out-of-bounds bodies`);
            }
            
        } catch (error) {
            console.warn('Error during force cleanup:', error);
        }
    }

    /**
     * Get performance metrics for the physics system
     * @returns {Object} Performance metrics
     */
    getPerformanceMetrics() {
        return {
            totalBodies: this.world.bodies.length,
            activeBodies: this.world.bodies.filter(body => !body.isSleeping && !body.isStatic).length,
            sleepingBodies: this.world.bodies.filter(body => body.isSleeping).length,
            staticBodies: this.world.bodies.filter(body => body.isStatic).length,
            totalEntities: this.entities.size,
            bodiesToDestroy: this.bodiesToDestroy.size,
            optimizationSettings: this.getOptimizationSettings()
        };
    }

    /**
     * Enable body sleeping for performance optimization
     */
    enableBodySleeping() {
        this.engine.enableSleeping = true;
        
        // Force sleeping on slow-moving bodies
        this.world.bodies.forEach(body => {
            if (!body.isStatic && !body.isSleeping) {
                const speed = Vector.magnitude(body.velocity);
                const angularSpeed = Math.abs(body.angularVelocity);
                
                if (speed < 0.5 && angularSpeed < 0.1) {
                    Matter.Sleeping.set(body, true);
                }
            }
        });
    }

    /**
     * Optimize collision detection for better performance
     */
    optimizeCollisionDetection() {
        try {
            // Use grid broadphase for better performance with many bodies
            this.engine.broadphase.controller = Matter.Grid;
            
            // Reduce collision detection accuracy slightly for performance
            this.engine.detector = Matter.Detector.create({
                bodies: [],
                pairs: null
            });
            
        } catch (error) {
            console.warn('Failed to optimize collision detection:', error);
        }
    }
}

// Classes are now available globally (no exports needed for script tags)