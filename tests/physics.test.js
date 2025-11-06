/**
 * Unit Tests for Physics System
 * Tests collision damage calculations, entity lifecycle, and Matter.js configuration
 */

// Mock Matter.js for testing environment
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

// Make Matter available globally for the physics module
global.Matter = mockMatter;

// Import the physics classes
import { PhysicsManager, CollisionHandler, Bird } from '../js/physics.js';

// Import error handler for testing
import { ErrorHandler } from '../js/game.js';

/**
 * Test Suite for CollisionHandler
 */
describe('CollisionHandler', () => {
    let collisionHandler;

    beforeEach(() => {
        collisionHandler = new CollisionHandler();
    });

    describe('calculateDamage', () => {
        test('should calculate damage based on collision force and velocity', () => {
            const collision = {
                bodyA: { velocity: { x: 10, y: 5 } },
                bodyB: { velocity: { x: -5, y: 0 } },
                collision: { normal: { x: 1, y: 0 } }
            };

            const damage = collisionHandler.calculateDamage(collision);
            
            // Should return a positive damage value
            expect(damage).toBeGreaterThan(0);
            expect(typeof damage).toBe('number');
        });

        test('should handle zero velocity collisions', () => {
            const collision = {
                bodyA: { velocity: { x: 0, y: 0 } },
                bodyB: { velocity: { x: 0, y: 0 } },
                collision: { normal: { x: 0, y: 0 } }
            };

            const damage = collisionHandler.calculateDamage(collision);
            
            expect(damage).toBe(0);
        });

        test('should handle missing velocity properties', () => {
            const collision = {
                bodyA: {},
                bodyB: {},
                collision: { normal: { x: 1, y: 1 } }
            };

            const damage = collisionHandler.calculateDamage(collision);
            
            expect(damage).toBeGreaterThanOrEqual(0);
        });
    });

    describe('applyDestruction', () => {
        test('should destroy pigs on any contact', () => {
            const pigBody = {
                gameEntity: { type: 'pig', material: null }
            };

            const shouldDestroy = collisionHandler.applyDestruction(pigBody, 1);
            
            expect(shouldDestroy).toBe(true);
        });

        test('should destroy wood blocks when damage exceeds threshold', () => {
            const woodBlock = {
                gameEntity: { type: 'block', material: 'wood' }
            };

            // Damage below threshold
            expect(collisionHandler.applyDestruction(woodBlock, 30)).toBe(false);
            
            // Damage at threshold
            expect(collisionHandler.applyDestruction(woodBlock, 50)).toBe(true);
            
            // Damage above threshold
            expect(collisionHandler.applyDestruction(woodBlock, 100)).toBe(true);
        });

        test('should destroy ice blocks when damage exceeds threshold', () => {
            const iceBlock = {
                gameEntity: { type: 'block', material: 'ice' }
            };

            expect(collisionHandler.applyDestruction(iceBlock, 20)).toBe(false);
            expect(collisionHandler.applyDestruction(iceBlock, 30)).toBe(true);
            expect(collisionHandler.applyDestruction(iceBlock, 50)).toBe(true);
        });

        test('should destroy stone blocks when damage exceeds threshold', () => {
            const stoneBlock = {
                gameEntity: { type: 'block', material: 'stone' }
            };

            expect(collisionHandler.applyDestruction(stoneBlock, 80)).toBe(false);
            expect(collisionHandler.applyDestruction(stoneBlock, 100)).toBe(true);
            expect(collisionHandler.applyDestruction(stoneBlock, 150)).toBe(true);
        });

        test('should not destroy bodies without game entities', () => {
            const bodyWithoutEntity = {};
            
            const shouldDestroy = collisionHandler.applyDestruction(bodyWithoutEntity, 1000);
            
            expect(shouldDestroy).toBe(false);
        });
    });

    describe('triggerChainReaction', () => {
        test('should apply forces to nearby bodies', () => {
            const epicenter = { x: 100, y: 100 };
            const nearbyBodies = [
                { position: { x: 120, y: 100 }, velocity: { x: 0, y: 0 } },
                { position: { x: 80, y: 120 }, velocity: { x: 0, y: 0 } }
            ];

            // Mock Body.applyForce to track calls
            const originalApplyForce = mockMatter.Body.applyForce;
            const applyForceCalls = [];
            mockMatter.Body.applyForce = (body, position, force) => {
                applyForceCalls.push({ body, position, force });
                originalApplyForce(body, position, force);
            };

            collisionHandler.triggerChainReaction(epicenter, nearbyBodies);

            expect(applyForceCalls.length).toBe(2);
            
            // Restore original function
            mockMatter.Body.applyForce = originalApplyForce;
        });

        test('should not affect bodies outside explosion radius', () => {
            const epicenter = { x: 100, y: 100 };
            const distantBodies = [
                { position: { x: 300, y: 300 }, velocity: { x: 0, y: 0 } }
            ];

            const originalApplyForce = mockMatter.Body.applyForce;
            const applyForceCalls = [];
            mockMatter.Body.applyForce = (body, position, force) => {
                applyForceCalls.push({ body, position, force });
            };

            collisionHandler.triggerChainReaction(epicenter, distantBodies);

            expect(applyForceCalls.length).toBe(0);
            
            mockMatter.Body.applyForce = originalApplyForce;
        });
    });
});

/**
 * Test Suite for PhysicsManager
 */
describe('PhysicsManager', () => {
    let physicsManager;
    let mockCanvas;

    beforeEach(() => {
        mockCanvas = { width: 800, height: 600 };
        physicsManager = new PhysicsManager(mockCanvas);
    });

    describe('initialization', () => {
        test('should initialize Matter.js engine with correct settings', () => {
            const engine = physicsManager.getEngine();
            
            expect(engine).toBeDefined();
            expect(engine.world.gravity.y).toBe(0.8);
            expect(engine.world.gravity.x).toBe(0);
            expect(engine.enableSleeping).toBe(true);
        });

        test('should create world boundaries', () => {
            const world = physicsManager.getWorld();
            
            // Should have ground, left wall, and right wall
            const staticBodies = world.bodies.filter(body => body.isStatic);
            expect(staticBodies.length).toBe(3);
        });
    });

    describe('entity creation', () => {
        test('should create bird entities with correct properties', () => {
            const position = { x: 100, y: 200 };
            const bird = physicsManager.createBird('red', position);

            expect(bird.type).toBe('bird');
            expect(bird.birdType).toBe('red');
            expect(bird.body.position.x).toBe(position.x);
            expect(bird.body.position.y).toBe(position.y);
            expect(bird.launched).toBe(false);
            expect(bird.specialUsed).toBe(false);
            expect(bird.destroyed).toBe(false);
            expect(bird.body.gameEntity).toBe(bird);
        });

        test('should create block entities with material-specific properties', () => {
            const position = { x: 300, y: 400 };
            const dimensions = { width: 50, height: 100 };
            
            const woodBlock = physicsManager.createBlock('wood', position, dimensions);
            const iceBlock = physicsManager.createBlock('ice', position, dimensions);
            const stoneBlock = physicsManager.createBlock('stone', position, dimensions);

            expect(woodBlock.type).toBe('block');
            expect(woodBlock.material).toBe('wood');
            expect(woodBlock.health).toBe(100);

            expect(iceBlock.material).toBe('ice');
            expect(iceBlock.health).toBe(60);

            expect(stoneBlock.material).toBe('stone');
            expect(stoneBlock.health).toBe(200);
        });

        test('should create pig entities with correct properties', () => {
            const position = { x: 500, y: 300 };
            const pig = physicsManager.createPig(position);

            expect(pig.type).toBe('pig');
            expect(pig.points).toBe(1000);
            expect(pig.body.position.x).toBe(position.x);
            expect(pig.body.position.y).toBe(position.y);
            expect(pig.destroyed).toBe(false);
            expect(pig.body.gameEntity).toBe(pig);
        });
    });

    describe('entity management', () => {
        test('should track created entities', () => {
            const bird = physicsManager.createBird('blue', { x: 100, y: 100 });
            const block = physicsManager.createBlock('wood', { x: 200, y: 200 }, { width: 50, height: 50 });
            const pig = physicsManager.createPig({ x: 300, y: 300 });

            expect(physicsManager.getEntity(bird.id)).toBe(bird);
            expect(physicsManager.getEntity(block.id)).toBe(block);
            expect(physicsManager.getEntity(pig.id)).toBe(pig);
        });

        test('should filter entities by type', () => {
            physicsManager.createBird('red', { x: 100, y: 100 });
            physicsManager.createBird('blue', { x: 150, y: 100 });
            physicsManager.createBlock('wood', { x: 200, y: 200 }, { width: 50, height: 50 });
            physicsManager.createPig({ x: 300, y: 300 });

            const birds = physicsManager.getEntitiesByType('bird');
            const blocks = physicsManager.getEntitiesByType('block');
            const pigs = physicsManager.getEntitiesByType('pig');

            expect(birds.length).toBe(2);
            expect(blocks.length).toBe(1);
            expect(pigs.length).toBe(1);
        });

        test('should generate unique IDs for entities', () => {
            const bird1 = physicsManager.createBird('red', { x: 100, y: 100 });
            const bird2 = physicsManager.createBird('red', { x: 100, y: 100 });

            expect(bird1.id).not.toBe(bird2.id);
            expect(typeof bird1.id).toBe('string');
            expect(bird1.id.startsWith('entity_')).toBe(true);
        });
    });

    describe('physics simulation', () => {
        test('should step physics simulation', () => {
            const originalUpdate = mockMatter.Engine.update;
            let updateCalled = false;
            mockMatter.Engine.update = (engine, delta) => {
                updateCalled = true;
                expect(delta).toBeLessThanOrEqual(50); // Should cap delta time
            };

            physicsManager.step(16.67); // ~60 FPS
            expect(updateCalled).toBe(true);

            // Test delta capping
            physicsManager.step(100); // Large delta should be capped
            
            mockMatter.Engine.update = originalUpdate;
        });

        test('should reset physics world', () => {
            // Create some entities
            physicsManager.createBird('red', { x: 100, y: 100 });
            physicsManager.createBlock('wood', { x: 200, y: 200 }, { width: 50, height: 50 });
            
            expect(physicsManager.getEntitiesByType('bird').length).toBe(1);
            expect(physicsManager.getEntitiesByType('block').length).toBe(1);

            physicsManager.reset();

            expect(physicsManager.getEntitiesByType('bird').length).toBe(0);
            expect(physicsManager.getEntitiesByType('block').length).toBe(0);
        });
    });

    describe('utility methods', () => {
        test('should get bodies within radius', () => {
            const center = { x: 100, y: 100 };
            
            // Add some bodies to the world
            const nearBody = mockMatter.Bodies.circle(110, 110, 10);
            const farBody = mockMatter.Bodies.circle(300, 300, 10);
            
            physicsManager.getWorld().bodies.push(nearBody, farBody);
            
            const nearbyBodies = physicsManager.getBodiesInRadius(center, 50);
            
            expect(nearbyBodies).toContain(nearBody);
            expect(nearbyBodies).not.toContain(farBody);
        });

        test('should get max health for materials', () => {
            expect(physicsManager.getMaxHealth('wood')).toBe(100);
            expect(physicsManager.getMaxHealth('ice')).toBe(60);
            expect(physicsManager.getMaxHealth('stone')).toBe(200);
            expect(physicsManager.getMaxHealth('unknown')).toBe(100); // Default
        });
    });
});

// Simple test runner for browser environment
if (typeof window !== 'undefined') {
    // Browser test runner
    window.runPhysicsTests = () => {
        console.log('Running Physics Tests...');
        
        // This is a simplified test runner for browser environment
        // In a real project, you'd use Jest, Mocha, or similar
        const tests = [
            () => {
                const handler = new CollisionHandler();
                const collision = {
                    bodyA: { velocity: { x: 10, y: 5 } },
                    bodyB: { velocity: { x: -5, y: 0 } },
                    collision: { normal: { x: 1, y: 0 } }
                };
                const damage = handler.calculateDamage(collision);
                console.assert(damage > 0, 'Damage calculation test failed');
                console.log('✓ Damage calculation test passed');
            },
            
            () => {
                const mockCanvas = { width: 800, height: 600 };
                const manager = new PhysicsManager(mockCanvas);
                const bird = manager.createBird('red', { x: 100, y: 100 });
                console.assert(bird.type === 'bird', 'Bird creation test failed');
                console.assert(bird.birdType === 'red', 'Bird type test failed');
                console.log('✓ Bird creation test passed');
            },
            
            () => {
                const mockCanvas = { width: 800, height: 600 };
                const manager = new PhysicsManager(mockCanvas);
                const engine = manager.getEngine();
                console.assert(engine.world.gravity.y === 0.8, 'Engine gravity test failed');
                console.log('✓ Engine configuration test passed');
            }
        ];
        
        tests.forEach((test, index) => {
            try {
                test();
            } catch (error) {
                console.error(`Test ${index + 1} failed:`, error);
            }
        });
        
        console.log('Physics tests completed!');
    };
}

/**
 * Test Suite for Performance Optimizations
 */
describe('Performance Optimizations', () => {
    let physicsManager;
    let mockCanvas;

    beforeEach(() => {
        mockCanvas = { width: 800, height: 600 };
        physicsManager = new PhysicsManager(mockCanvas);
    });

    describe('Physics optimizations', () => {
        test('should apply performance optimizations correctly', () => {
            const optimizations = {
                enableSleeping: true,
                broadphase: 'grid',
                constraintIterations: 1,
                positionIterations: 4,
                reducedAccuracy: true
            };

            physicsManager.applyOptimizations(optimizations);
            const settings = physicsManager.getOptimizationSettings();

            expect(settings.enableSleeping).toBe(true);
            expect(settings.broadphase).toBe('grid');
            expect(settings.constraintIterations).toBe(1);
            expect(settings.positionIterations).toBe(4);
            expect(settings.reducedAccuracy).toBe(true);
        });

        test('should handle maximum entity load without crashing', () => {
            // Create maximum number of entities
            const maxEntities = 60;
            const entities = [];

            for (let i = 0; i < maxEntities; i++) {
                if (i % 3 === 0) {
                    entities.push(physicsManager.createBird('red', { x: i * 10, y: 100 }));
                } else if (i % 3 === 1) {
                    entities.push(physicsManager.createBlock('wood', { x: i * 10, y: 200 }, { width: 50, height: 20 }));
                } else {
                    entities.push(physicsManager.createPig({ x: i * 10, y: 300 }));
                }
            }

            expect(entities.length).toBe(maxEntities);
            expect(physicsManager.getWorld().bodies.length).toBeGreaterThan(maxEntities);

            // Test physics step with many entities
            expect(() => {
                for (let i = 0; i < 10; i++) {
                    physicsManager.step(16.67);
                }
            }).not.toThrow();
        });

        test('should clean up out-of-bounds bodies', () => {
            // Create entities
            const bird = physicsManager.createBird('red', { x: 100, y: 100 });
            const block = physicsManager.createBlock('wood', { x: 200, y: 200 }, { width: 50, height: 20 });

            // Move entities out of bounds
            bird.body.position = { x: -500, y: 100 };
            block.body.position = { x: 2000, y: 200 };

            const initialBodyCount = physicsManager.getWorld().bodies.length;

            // Force cleanup
            physicsManager.forceCleanup();

            const finalBodyCount = physicsManager.getWorld().bodies.length;
            expect(finalBodyCount).toBeLessThan(initialBodyCount);
        });

        test('should enable body sleeping for performance', () => {
            const bird = physicsManager.createBird('red', { x: 100, y: 100 });
            
            // Set low velocity to trigger sleeping
            bird.body.velocity = { x: 0.1, y: 0.1 };
            bird.body.angularVelocity = 0.05;

            physicsManager.enableBodySleeping();

            // Body should be marked for sleeping due to low velocity
            expect(physicsManager.getEngine().enableSleeping).toBe(true);
        });

        test('should provide performance metrics', () => {
            // Create some entities
            physicsManager.createBird('red', { x: 100, y: 100 });
            physicsManager.createBlock('wood', { x: 200, y: 200 }, { width: 50, height: 20 });
            physicsManager.createPig({ x: 300, y: 300 });

            const metrics = physicsManager.getPerformanceMetrics();

            expect(metrics).toHaveProperty('totalBodies');
            expect(metrics).toHaveProperty('activeBodies');
            expect(metrics).toHaveProperty('sleepingBodies');
            expect(metrics).toHaveProperty('staticBodies');
            expect(metrics).toHaveProperty('totalEntities');
            expect(metrics).toHaveProperty('optimizationSettings');

            expect(metrics.totalBodies).toBeGreaterThan(0);
            expect(metrics.totalEntities).toBe(3);
        });
    });

    describe('Error handling', () => {
        test('should handle physics engine errors gracefully', () => {
            const error = new Error('Physics simulation failed');
            const fallbackConfig = ErrorHandler.handlePhysicsError(error);

            expect(fallbackConfig).toHaveProperty('enableSleeping');
            expect(fallbackConfig).toHaveProperty('broadphase');
            expect(fallbackConfig).toHaveProperty('simplifiedCollision');
            expect(fallbackConfig).toHaveProperty('reducedAccuracy');
            expect(fallbackConfig.simplifiedCollision).toBe(true);
        });

        test('should handle rendering errors with fallback', () => {
            const error = new Error('Canvas rendering failed');
            const fallbackConfig = ErrorHandler.handleRenderError(error);

            expect(fallbackConfig).toHaveProperty('particlesEnabled');
            expect(fallbackConfig).toHaveProperty('effectsReduced');
            expect(fallbackConfig).toHaveProperty('lowQualityMode');
            expect(fallbackConfig).toHaveProperty('skipAnimations');
            expect(fallbackConfig.particlesEnabled).toBe(false);
            expect(fallbackConfig.lowQualityMode).toBe(true);
        });

        test('should handle input errors with keyboard fallback', () => {
            const error = new Error('Touch input failed');
            const fallbackConfig = ErrorHandler.handleInputError(error);

            expect(fallbackConfig).toHaveProperty('touchDisabled');
            expect(fallbackConfig).toHaveProperty('keyboardOnly');
            expect(fallbackConfig).toHaveProperty('reducedPrecision');
            expect(fallbackConfig.touchDisabled).toBe(true);
            expect(fallbackConfig.keyboardOnly).toBe(true);
        });

        test('should handle audio errors with silent mode', () => {
            const error = new Error('Web Audio API not supported');
            const fallbackConfig = ErrorHandler.handleAudioError(error);

            expect(fallbackConfig).toHaveProperty('silentMode');
            expect(fallbackConfig).toHaveProperty('visualFeedbackOnly');
            expect(fallbackConfig).toHaveProperty('hapticDisabled');
            expect(fallbackConfig.silentMode).toBe(true);
            expect(fallbackConfig.visualFeedbackOnly).toBe(true);
        });
    });
});

/**
 * Test Suite for Bird Special Abilities
 */
describe('Bird Special Abilities', () => {
    let physicsManager;
    let mockCanvas;

    beforeEach(() => {
        mockCanvas = { width: 800, height: 600 };
        physicsManager = new PhysicsManager(mockCanvas);
    });

    describe('Bird class', () => {
        test('should create bird with correct properties', () => {
            const position = { x: 100, y: 200 };
            const bird = physicsManager.createBird('red', position);

            expect(bird).toBeInstanceOf(Bird);
            expect(bird.type).toBe('bird');
            expect(bird.birdType).toBe('red');
            expect(bird.launched).toBe(false);
            expect(bird.specialUsed).toBe(false);
            expect(bird.destroyed).toBe(false);
            expect(bird.splitBirds).toEqual([]);
        });

        test('should generate unique IDs', () => {
            const bird1 = physicsManager.createBird('red', { x: 100, y: 100 });
            const bird2 = physicsManager.createBird('blue', { x: 200, y: 200 });

            expect(bird1.id).not.toBe(bird2.id);
            expect(bird1.id.startsWith('bird_')).toBe(true);
            expect(bird2.id.startsWith('bird_')).toBe(true);
        });

        test('should track bird status correctly', () => {
            const bird = physicsManager.createBird('yellow', { x: 100, y: 100 });
            const status = bird.getStatus();

            expect(status.id).toBe(bird.id);
            expect(status.type).toBe('yellow');
            expect(status.launched).toBe(false);
            expect(status.specialUsed).toBe(false);
            expect(status.destroyed).toBe(false);
            expect(status.position).toEqual({ x: 100, y: 100 });
            expect(status.splitBirds).toEqual([]);
        });
    });

    describe('Blue bird split ability', () => {
        test('should split into three birds when activated', () => {
            const bird = physicsManager.createBird('blue', { x: 300, y: 200 });
            
            // Launch the bird first
            physicsManager.launchBird(bird, { x: 10, y: -5 });
            expect(bird.launched).toBe(true);

            // Activate split ability
            const splitBirds = bird.activateSpecial(physicsManager);

            expect(Array.isArray(splitBirds)).toBe(true);
            expect(splitBirds.length).toBe(3);
            expect(bird.specialUsed).toBe(true);
            
            // Check that all split birds are blue and have special used
            splitBirds.forEach(splitBird => {
                expect(splitBird.birdType).toBe('blue');
                expect(splitBird.launched).toBe(true);
                expect(splitBird.specialUsed).toBe(true);
            });
        });

        test('should not split if not launched', () => {
            const bird = physicsManager.createBird('blue', { x: 300, y: 200 });
            
            const result = bird.activateSpecial(physicsManager);
            
            expect(result).toBe(false);
            expect(bird.specialUsed).toBe(false);
        });

        test('should not split if already used special', () => {
            const bird = physicsManager.createBird('blue', { x: 300, y: 200 });
            physicsManager.launchBird(bird, { x: 10, y: -5 });
            
            // Use special once
            bird.activateSpecial(physicsManager);
            expect(bird.specialUsed).toBe(true);
            
            // Try to use again
            const result = bird.activateSpecial(physicsManager);
            expect(result).toBe(false);
        });

        test('should calculate divergent trajectories for split birds', () => {
            const bird = physicsManager.createBird('blue', { x: 300, y: 200 });
            
            // Set specific velocity for predictable test
            bird.body.velocity = { x: 10, y: -5 };
            physicsManager.launchBird(bird, bird.body.velocity);
            
            const splitBirds = bird.activateSpecial(physicsManager);
            
            expect(splitBirds.length).toBe(3);
            
            // Check that birds have different velocities (divergent paths)
            const velocities = splitBirds.map(b => b.body.velocity);
            expect(velocities[0].x).not.toBe(velocities[1].x);
            expect(velocities[1].x).not.toBe(velocities[2].x);
        });
    });

    describe('Yellow bird acceleration ability', () => {
        test('should accelerate when special is activated', () => {
            const bird = physicsManager.createBird('yellow', { x: 300, y: 200 });
            
            // Launch with initial velocity
            const initialVelocity = { x: 8, y: -3 };
            physicsManager.launchBird(bird, initialVelocity);
            
            // Store initial speed
            const initialSpeed = mockMatter.Vector.magnitude(bird.body.velocity);
            
            // Activate acceleration
            const result = bird.activateSpecial(physicsManager);
            
            expect(result).toBe(true);
            expect(bird.specialUsed).toBe(true);
            
            // Speed should be increased (force was applied)
            // Note: In real physics, this would increase over time, but we can check the force was applied
            const finalSpeed = mockMatter.Vector.magnitude(bird.body.velocity);
            expect(finalSpeed).toBeGreaterThan(initialSpeed);
        });

        test('should not accelerate if not moving', () => {
            const bird = physicsManager.createBird('yellow', { x: 300, y: 200 });
            
            // Launch with zero velocity
            physicsManager.launchBird(bird, { x: 0, y: 0 });
            
            const result = bird.activateSpecial(physicsManager);
            
            expect(result).toBe(false);
            expect(bird.specialUsed).toBe(true); // Special is still marked as used
        });

        test('should not accelerate if not launched', () => {
            const bird = physicsManager.createBird('yellow', { x: 300, y: 200 });
            
            const result = bird.activateSpecial(physicsManager);
            
            expect(result).toBe(false);
            expect(bird.specialUsed).toBe(false);
        });
    });

    describe('Red bird (no special ability)', () => {
        test('should return false when trying to activate special', () => {
            const bird = physicsManager.createBird('red', { x: 300, y: 200 });
            physicsManager.launchBird(bird, { x: 10, y: -5 });
            
            const result = bird.activateSpecial(physicsManager);
            
            expect(result).toBe(false);
            expect(bird.specialUsed).toBe(true); // Still marked as used to prevent multiple attempts
        });
    });

    describe('Bird management methods', () => {
        test('should track bird counts by type', () => {
            physicsManager.createBird('red', { x: 100, y: 100 });
            physicsManager.createBird('red', { x: 150, y: 100 });
            physicsManager.createBird('blue', { x: 200, y: 100 });
            physicsManager.createBird('yellow', { x: 250, y: 100 });

            expect(physicsManager.getBirdCountByType('red')).toBe(2);
            expect(physicsManager.getBirdCountByType('blue')).toBe(1);
            expect(physicsManager.getBirdCountByType('yellow')).toBe(1);
        });

        test('should track remaining bird count', () => {
            const bird1 = physicsManager.createBird('red', { x: 100, y: 100 });
            const bird2 = physicsManager.createBird('blue', { x: 150, y: 100 });
            const bird3 = physicsManager.createBird('yellow', { x: 200, y: 100 });

            expect(physicsManager.getRemainingBirdCount()).toBe(3);

            // Launch one bird
            physicsManager.launchBird(bird1, { x: 10, y: -5 });
            expect(physicsManager.getRemainingBirdCount()).toBe(2);

            // Launch another
            physicsManager.launchBird(bird2, { x: 8, y: -3 });
            expect(physicsManager.getRemainingBirdCount()).toBe(1);
        });

        test('should identify active birds', () => {
            const bird1 = physicsManager.createBird('red', { x: 100, y: 100 });
            const bird2 = physicsManager.createBird('blue', { x: 150, y: 100 });

            expect(physicsManager.hasActiveBirds()).toBe(false);

            // Launch one bird
            physicsManager.launchBird(bird1, { x: 10, y: -5 });
            expect(physicsManager.getActiveBirds().length).toBe(1);
            expect(physicsManager.hasActiveBirds()).toBe(true);
        });

        test('should handle bird launching', () => {
            const bird = physicsManager.createBird('red', { x: 100, y: 100 });
            const velocity = { x: 15, y: -8 };

            expect(bird.launched).toBe(false);

            const result = physicsManager.launchBird(bird, velocity);

            expect(result).toBe(true);
            expect(bird.launched).toBe(true);
            expect(bird.body.velocity).toEqual(velocity);
        });

        test('should not launch already launched bird', () => {
            const bird = physicsManager.createBird('red', { x: 100, y: 100 });
            
            // Launch first time
            physicsManager.launchBird(bird, { x: 10, y: -5 });
            expect(bird.launched).toBe(true);

            // Try to launch again
            const result = physicsManager.launchBird(bird, { x: 20, y: -10 });
            expect(result).toBe(false);
        });
    });

    describe('Bird activity detection', () => {
        test('should detect when bird is active', () => {
            const bird = physicsManager.createBird('red', { x: 300, y: 200 });
            
            // Not active when not launched
            expect(bird.isActive()).toBe(false);
            
            // Launch bird
            physicsManager.launchBird(bird, { x: 10, y: -5 });
            
            // Should be active when launched and in bounds with good velocity
            bird.body.velocity = { x: 5, y: 2 };
            expect(bird.isActive()).toBe(true);
        });

        test('should detect when bird is out of bounds', () => {
            const bird = physicsManager.createBird('red', { x: 300, y: 200 });
            physicsManager.launchBird(bird, { x: 10, y: -5 });
            
            // Move bird out of bounds
            bird.body.position = { x: -200, y: 100 };
            expect(bird.isActive()).toBe(false);
            
            // Move bird far to the right
            bird.body.position = { x: 1500, y: 100 };
            expect(bird.isActive()).toBe(false);
        });

        test('should detect when bird has stopped moving', () => {
            const bird = physicsManager.createBird('red', { x: 300, y: 500 });
            physicsManager.launchBird(bird, { x: 10, y: -5 });
            
            // Bird on ground with very low velocity should be inactive
            bird.body.velocity = { x: 0.1, y: 0.1 };
            bird.body.position = { x: 400, y: 550 };
            expect(bird.isActive()).toBe(false);
        });
    });
});