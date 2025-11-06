/**
 * Node.js test runner for physics system
 * This runs the core physics tests without requiring a browser
 */

// Mock Matter.js for Node.js environment
const mockMatter = {
    Engine: {
        create: () => ({
            world: { gravity: { x: 0, y: 0.8 }, bodies: [] },
            enableSleeping: true,
            broadphase: { controller: null },
            timing: { timeScale: 1, timestamp: 0 }
        }),
        update: (engine, delta) => {}
    },
    World: {
        add: (world, bodies) => {
            if (Array.isArray(bodies)) {
                world.bodies.push(...bodies);
            } else {
                world.bodies.push(bodies);
            }
        },
        remove: (world, bodies) => {
            if (Array.isArray(bodies)) {
                bodies.forEach(body => {
                    const index = world.bodies.indexOf(body);
                    if (index > -1) world.bodies.splice(index, 1);
                });
            } else {
                const index = world.bodies.indexOf(bodies);
                if (index > -1) world.bodies.splice(index, 1);
            }
        }
    },
    Bodies: {
        circle: (x, y, radius, options = {}) => ({
            position: { x, y },
            velocity: { x: 0, y: 0 },
            isStatic: options.isStatic || false,
            label: options.label || 'circle',
            gameEntity: null,
            ...options
        }),
        rectangle: (x, y, width, height, options = {}) => ({
            position: { x, y },
            velocity: { x: 0, y: 0 },
            isStatic: options.isStatic || false,
            label: options.label || 'rectangle',
            gameEntity: null,
            ...options
        })
    },
    Body: {
        applyForce: (body, position, force) => {
            body.velocity.x += force.x;
            body.velocity.y += force.y;
        }
    },
    Events: {
        on: (engine, eventName, callback) => {
            // Mock event system
        }
    },
    Vector: {
        magnitude: (vector) => Math.sqrt(vector.x * vector.x + vector.y * vector.y),
        sub: (vectorA, vectorB) => ({ x: vectorA.x - vectorB.x, y: vectorA.y - vectorB.y }),
        normalise: (vector) => {
            const mag = Math.sqrt(vector.x * vector.x + vector.y * vector.y);
            return mag > 0 ? { x: vector.x / mag, y: vector.y / mag } : { x: 0, y: 0 };
        },
        mult: (vector, scalar) => ({ x: vector.x * scalar, y: vector.y * scalar })
    },
    Grid: {}
};

// Make Matter available globally
global.Matter = mockMatter;

// Simple test framework
class TestRunner {
    constructor() {
        this.testsPassed = 0;
        this.testsTotal = 0;
        this.currentSuite = '';
    }

    describe(suiteName, testFn) {
        this.currentSuite = suiteName;
        console.log(`\n=== ${suiteName} ===`);
        testFn();
    }

    test(testName, testFn) {
        this.testsTotal++;
        try {
            testFn();
            this.testsPassed++;
            console.log(`✓ ${testName}`);
        } catch (error) {
            console.log(`✗ ${testName}: ${error.message}`);
        }
    }

    expect(actual) {
        return {
            toBe: (expected) => {
                if (actual !== expected) {
                    throw new Error(`Expected ${expected}, got ${actual}`);
                }
            },
            toBeGreaterThan: (expected) => {
                if (actual <= expected) {
                    throw new Error(`Expected ${actual} to be greater than ${expected}`);
                }
            },
            toBeGreaterThanOrEqual: (expected) => {
                if (actual < expected) {
                    throw new Error(`Expected ${actual} to be greater than or equal to ${expected}`);
                }
            },
            toBeLessThanOrEqual: (expected) => {
                if (actual > expected) {
                    throw new Error(`Expected ${actual} to be less than or equal to ${expected}`);
                }
            },
            toContain: (expected) => {
                if (!actual.includes(expected)) {
                    throw new Error(`Expected array to contain ${expected}`);
                }
            },
            not: {
                toBe: (expected) => {
                    if (actual === expected) {
                        throw new Error(`Expected ${actual} not to be ${expected}`);
                    }
                },
                toContain: (expected) => {
                    if (actual.includes(expected)) {
                        throw new Error(`Expected array not to contain ${expected}`);
                    }
                }
            }
        };
    }

    summary() {
        console.log(`\n=== Test Summary ===`);
        console.log(`Tests passed: ${this.testsPassed}/${this.testsTotal}`);
        if (this.testsPassed === this.testsTotal) {
            console.log('🎉 All tests passed!');
        } else {
            console.log(`❌ ${this.testsTotal - this.testsPassed} tests failed`);
        }
    }
}

// Load physics classes (simulate import)
const fs = require('fs');
const path = require('path');

// Read and evaluate the physics module
const physicsCode = fs.readFileSync(path.join(__dirname, 'js', 'physics.js'), 'utf8');

// Remove ES6 import/export syntax and evaluate
const modifiedCode = physicsCode
    .replace(/export\s*{\s*PhysicsManager,\s*CollisionHandler\s*};?/, '')
    .replace(/const\s*{\s*[^}]+\s*}\s*=\s*Matter;/, '');

eval(modifiedCode);

// Run tests
const runner = new TestRunner();

runner.describe('CollisionHandler', () => {
    let collisionHandler;

    // Setup
    collisionHandler = new CollisionHandler();

    runner.test('should calculate damage based on collision force and velocity', () => {
        const collision = {
            bodyA: { velocity: { x: 10, y: 5 } },
            bodyB: { velocity: { x: -5, y: 0 } },
            collision: { normal: { x: 1, y: 0 } }
        };

        const damage = collisionHandler.calculateDamage(collision);
        
        runner.expect(damage).toBeGreaterThan(0);
        runner.expect(typeof damage).toBe('number');
    });

    runner.test('should handle zero velocity collisions', () => {
        const collision = {
            bodyA: { velocity: { x: 0, y: 0 } },
            bodyB: { velocity: { x: 0, y: 0 } },
            collision: { normal: { x: 0, y: 0 } }
        };

        const damage = collisionHandler.calculateDamage(collision);
        runner.expect(damage).toBe(0);
    });

    runner.test('should destroy pigs on any contact', () => {
        const pigBody = {
            gameEntity: { type: 'pig', material: null }
        };

        const shouldDestroy = collisionHandler.applyDestruction(pigBody, 1);
        runner.expect(shouldDestroy).toBe(true);
    });

    runner.test('should destroy wood blocks when damage exceeds threshold', () => {
        const woodBlock = {
            gameEntity: { type: 'block', material: 'wood' }
        };

        runner.expect(collisionHandler.applyDestruction(woodBlock, 30)).toBe(false);
        runner.expect(collisionHandler.applyDestruction(woodBlock, 50)).toBe(true);
        runner.expect(collisionHandler.applyDestruction(woodBlock, 100)).toBe(true);
    });

    runner.test('should not destroy bodies without game entities', () => {
        const bodyWithoutEntity = {};
        const shouldDestroy = collisionHandler.applyDestruction(bodyWithoutEntity, 1000);
        runner.expect(shouldDestroy).toBe(false);
    });
});

runner.describe('PhysicsManager', () => {
    let physicsManager;
    let mockCanvas;

    // Setup
    mockCanvas = { width: 800, height: 600 };
    physicsManager = new PhysicsManager(mockCanvas);

    runner.test('should initialize Matter.js engine with correct settings', () => {
        const engine = physicsManager.getEngine();
        
        runner.expect(engine).not.toBe(null);
        runner.expect(engine.world.gravity.y).toBe(0.8);
        runner.expect(engine.world.gravity.x).toBe(0);
        runner.expect(engine.enableSleeping).toBe(true);
    });

    runner.test('should create world boundaries', () => {
        const world = physicsManager.getWorld();
        const staticBodies = world.bodies.filter(body => body.isStatic);
        runner.expect(staticBodies.length).toBe(3);
    });

    runner.test('should create bird entities with correct properties', () => {
        const position = { x: 100, y: 200 };
        const bird = physicsManager.createBird('red', position);

        runner.expect(bird.type).toBe('bird');
        runner.expect(bird.birdType).toBe('red');
        runner.expect(bird.body.position.x).toBe(position.x);
        runner.expect(bird.body.position.y).toBe(position.y);
        runner.expect(bird.launched).toBe(false);
        runner.expect(bird.specialUsed).toBe(false);
        runner.expect(bird.destroyed).toBe(false);
        runner.expect(bird.body.gameEntity).toBe(bird);
    });

    runner.test('should create block entities with material-specific properties', () => {
        const position = { x: 300, y: 400 };
        const dimensions = { width: 50, height: 100 };
        
        const woodBlock = physicsManager.createBlock('wood', position, dimensions);
        const iceBlock = physicsManager.createBlock('ice', position, dimensions);
        const stoneBlock = physicsManager.createBlock('stone', position, dimensions);

        runner.expect(woodBlock.type).toBe('block');
        runner.expect(woodBlock.material).toBe('wood');
        runner.expect(woodBlock.health).toBe(100);

        runner.expect(iceBlock.material).toBe('ice');
        runner.expect(iceBlock.health).toBe(60);

        runner.expect(stoneBlock.material).toBe('stone');
        runner.expect(stoneBlock.health).toBe(200);
    });

    runner.test('should create pig entities with correct properties', () => {
        const position = { x: 500, y: 300 };
        const pig = physicsManager.createPig(position);

        runner.expect(pig.type).toBe('pig');
        runner.expect(pig.points).toBe(1000);
        runner.expect(pig.body.position.x).toBe(position.x);
        runner.expect(pig.body.position.y).toBe(position.y);
        runner.expect(pig.destroyed).toBe(false);
        runner.expect(pig.body.gameEntity).toBe(pig);
    });

    runner.test('should track created entities', () => {
        const bird = physicsManager.createBird('blue', { x: 100, y: 100 });
        const block = physicsManager.createBlock('wood', { x: 200, y: 200 }, { width: 50, height: 50 });
        const pig = physicsManager.createPig({ x: 300, y: 300 });

        runner.expect(physicsManager.getEntity(bird.id)).toBe(bird);
        runner.expect(physicsManager.getEntity(block.id)).toBe(block);
        runner.expect(physicsManager.getEntity(pig.id)).toBe(pig);
    });

    runner.test('should generate unique IDs for entities', () => {
        const bird1 = physicsManager.createBird('red', { x: 100, y: 100 });
        const bird2 = physicsManager.createBird('red', { x: 100, y: 100 });

        runner.expect(bird1.id).not.toBe(bird2.id);
        runner.expect(typeof bird1.id).toBe('string');
    });

    runner.test('should get max health for materials', () => {
        runner.expect(physicsManager.getMaxHealth('wood')).toBe(100);
        runner.expect(physicsManager.getMaxHealth('ice')).toBe(60);
        runner.expect(physicsManager.getMaxHealth('stone')).toBe(200);
        runner.expect(physicsManager.getMaxHealth('unknown')).toBe(100);
    });
});

runner.summary();