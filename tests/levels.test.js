/**
 * Unit Tests for Level System
 * Tests JSON parsing, validation, pig count matching, and procedural generation consistency
 */

// Mock Matter.js for testing environment (reuse from physics tests)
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
        },
        setVelocity: (body, velocity) => {
            body.velocity = velocity;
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

// Import the required classes
import { LevelManager, SeededRandom } from '../js/levels.js';
import { PhysicsManager } from '../js/physics.js';

/**
 * Test Suite for SeededRandom
 */
describe('SeededRandom', () => {
    describe('initialization and basic functionality', () => {
        test('should initialize with seed', () => {
            const random = new SeededRandom(12345);
            expect(random.seed).toBe(12345);
        });

        test('should generate consistent sequences with same seed', () => {
            const random1 = new SeededRandom(12345);
            const random2 = new SeededRandom(12345);
            
            const sequence1 = [];
            const sequence2 = [];
            
            for (let i = 0; i < 10; i++) {
                sequence1.push(random1.next());
                sequence2.push(random2.next());
            }
            
            expect(sequence1).toEqual(sequence2);
        });

        test('should generate different sequences with different seeds', () => {
            const random1 = new SeededRandom(12345);
            const random2 = new SeededRandom(54321);
            
            const value1 = random1.next();
            const value2 = random2.next();
            
            expect(value1).not.toBe(value2);
        });

        test('should generate numbers between 0 and 1', () => {
            const random = new SeededRandom(12345);
            
            for (let i = 0; i < 100; i++) {
                const value = random.next();
                expect(value).toBeGreaterThanOrEqual(0);
                expect(value).toBeLessThan(1);
            }
        });
    });

    describe('integer generation', () => {
        test('should generate integers within specified range', () => {
            const random = new SeededRandom(12345);
            
            for (let i = 0; i < 100; i++) {
                const value = random.nextInt(5, 15);
                expect(value).toBeGreaterThanOrEqual(5);
                expect(value).toBeLessThanOrEqual(15);
                expect(Number.isInteger(value)).toBe(true);
            }
        });

        test('should handle single value range', () => {
            const random = new SeededRandom(12345);
            const value = random.nextInt(7, 7);
            expect(value).toBe(7);
        });

        test('should generate consistent integer sequences', () => {
            const random1 = new SeededRandom(12345);
            const random2 = new SeededRandom(12345);
            
            for (let i = 0; i < 10; i++) {
                const value1 = random1.nextInt(1, 100);
                const value2 = random2.nextInt(1, 100);
                expect(value1).toBe(value2);
            }
        });
    });

    describe('float generation', () => {
        test('should generate floats within specified range', () => {
            const random = new SeededRandom(12345);
            
            for (let i = 0; i < 100; i++) {
                const value = random.nextFloat(2.5, 7.8);
                expect(value).toBeGreaterThanOrEqual(2.5);
                expect(value).toBeLessThan(7.8);
            }
        });

        test('should generate consistent float sequences', () => {
            const random1 = new SeededRandom(12345);
            const random2 = new SeededRandom(12345);
            
            for (let i = 0; i < 10; i++) {
                const value1 = random1.nextFloat(-10, 10);
                const value2 = random2.nextFloat(-10, 10);
                expect(value1).toBeCloseTo(value2, 10);
            }
        });
    });
});

/**
 * Test Suite for LevelManager
 */
describe('LevelManager', () => {
    let levelManager;
    let mockPhysicsManager;
    let mockCanvas;

    beforeEach(() => {
        levelManager = new LevelManager();
        mockCanvas = { width: 800, height: 600 };
        mockPhysicsManager = new PhysicsManager(mockCanvas);
    });

    describe('initialization', () => {
        test('should initialize with predefined levels', () => {
            expect(levelManager.getLevelCount()).toBe(3);
            expect(levelManager.currentLevelIndex).toBe(0);
        });

        test('should have valid level configurations', () => {
            for (let i = 0; i < levelManager.getLevelCount(); i++) {
                const level = levelManager.getLevel(i);
                expect(level).toBeDefined();
                expect(level.levelId).toBe(i + 1);
                expect(level.targetPigs).toBeGreaterThan(0);
                expect(Array.isArray(level.birdsAvailable)).toBe(true);
                expect(Array.isArray(level.structures)).toBe(true);
                expect(Array.isArray(level.pigs)).toBe(true);
            }
        });
    });

    describe('level access and navigation', () => {
        test('should get level by index', () => {
            const level1 = levelManager.getLevel(0);
            expect(level1.levelId).toBe(1);
            expect(level1.name).toBe("First Strike");
            
            const level2 = levelManager.getLevel(1);
            expect(level2.levelId).toBe(2);
            expect(level2.name).toBe("Ice Fortress");
        });

        test('should return null for invalid level index', () => {
            expect(levelManager.getLevel(-1)).toBeNull();
            expect(levelManager.getLevel(999)).toBeNull();
        });

        test('should get current level', () => {
            const currentLevel = levelManager.getCurrentLevel();
            expect(currentLevel.levelId).toBe(1);
        });

        test('should set current level', () => {
            expect(levelManager.setCurrentLevel(1)).toBe(true);
            expect(levelManager.currentLevelIndex).toBe(1);
            expect(levelManager.getCurrentLevel().levelId).toBe(2);
            
            expect(levelManager.setCurrentLevel(-1)).toBe(false);
            expect(levelManager.setCurrentLevel(999)).toBe(false);
        });

        test('should advance to next level', () => {
            expect(levelManager.nextLevel()).toBe(true);
            expect(levelManager.currentLevelIndex).toBe(1);
            
            expect(levelManager.nextLevel()).toBe(true);
            expect(levelManager.currentLevelIndex).toBe(2);
            
            // At last level
            expect(levelManager.nextLevel()).toBe(false);
            expect(levelManager.currentLevelIndex).toBe(2);
        });
    });

    describe('level loading', () => {
        test('should load level and create entities', () => {
            const result = levelManager.loadLevel(mockPhysicsManager, 0);
            
            expect(result.levelId).toBe(1);
            expect(result.name).toBe("First Strike");
            expect(result.targetPigs).toBe(3);
            
            // Check entities were created
            expect(result.entities.birds.length).toBe(3); // 3 red birds
            expect(result.entities.pigs.length).toBe(3);
            expect(result.entities.blocks.length).toBe(4); // 4 wood blocks
            
            // Check validation
            expect(result.validation.pigCountMatch).toBe(true);
            expect(result.validation.structuresPlaced).toBe(1);
            expect(result.validation.totalBlocks).toBe(4);
        });

        test('should load level with mixed bird types', () => {
            const result = levelManager.loadLevel(mockPhysicsManager, 1);
            
            expect(result.levelId).toBe(2);
            expect(result.entities.birds.length).toBe(3); // 2 red + 1 blue
            expect(result.entities.pigs.length).toBe(4);
            
            // Check bird types
            const birdTypes = result.entities.birds.map(bird => bird.birdType);
            expect(birdTypes.filter(type => type === 'red').length).toBe(2);
            expect(birdTypes.filter(type => type === 'blue').length).toBe(1);
        });

        test('should load complex level with all bird types', () => {
            const result = levelManager.loadLevel(mockPhysicsManager, 2);
            
            expect(result.levelId).toBe(3);
            expect(result.entities.birds.length).toBe(4); // 2 red + 1 blue + 1 yellow
            expect(result.entities.pigs.length).toBe(5);
            
            // Check bird types
            const birdTypes = result.entities.birds.map(bird => bird.birdType);
            expect(birdTypes.filter(type => type === 'red').length).toBe(2);
            expect(birdTypes.filter(type => type === 'blue').length).toBe(1);
            expect(birdTypes.filter(type => type === 'yellow').length).toBe(1);
        });

        test('should throw error for invalid level index', () => {
            expect(() => {
                levelManager.loadLevel(mockPhysicsManager, 999);
            }).toThrow('Level 999 not found');
        });

        test('should reset physics world before loading', () => {
            // Create some entities first
            mockPhysicsManager.createBird('red', { x: 100, y: 100 });
            expect(mockPhysicsManager.getEntitiesByType('bird').length).toBe(1);
            
            // Load level should reset and create new entities
            const result = levelManager.loadLevel(mockPhysicsManager, 0);
            expect(result.entities.birds.length).toBe(3);
        });

        test('should validate pig count matches configuration', () => {
            const result = levelManager.loadLevel(mockPhysicsManager, 0);
            
            expect(result.validation.pigCountMatch).toBe(true);
            expect(result.entities.pigs.length).toBe(result.targetPigs);
        });
    });

    describe('procedural generation', () => {
        test('should generate consistent results with same seed', () => {
            const result1 = levelManager.loadLevel(mockPhysicsManager, 0);
            const pigPositions1 = result1.entities.pigs.map(pig => ({ 
                x: pig.body.position.x, 
                y: pig.body.position.y 
            }));
            
            const result2 = levelManager.loadLevel(mockPhysicsManager, 0);
            const pigPositions2 = result2.entities.pigs.map(pig => ({ 
                x: pig.body.position.x, 
                y: pig.body.position.y 
            }));
            
            // Positions should be identical due to same seed
            expect(pigPositions1).toEqual(pigPositions2);
        });

        test('should apply position variations within reasonable bounds', () => {
            const originalLevel = levelManager.getLevel(0);
            const originalPigPositions = originalLevel.pigs.map(pig => ({ ...pig.position }));
            
            const result = levelManager.loadLevel(mockPhysicsManager, 0);
            const generatedPositions = result.entities.pigs.map(pig => pig.body.position);
            
            // Check that positions are close to original but not identical
            generatedPositions.forEach((pos, index) => {
                const original = originalPigPositions[index];
                const deltaX = Math.abs(pos.x - original.x);
                const deltaY = Math.abs(pos.y - original.y);
                
                // Should be within procedural generation bounds (±10 for X, ±5 for Y)
                expect(deltaX).toBeLessThanOrEqual(10);
                expect(deltaY).toBeLessThanOrEqual(5);
            });
        });
    });

    describe('level validation', () => {
        test('should validate correct level configuration', () => {
            const validLevel = {
                levelId: 99,
                targetPigs: 2,
                birdsAvailable: [
                    { type: "red", count: 2 }
                ],
                structures: [
                    {
                        type: "test",
                        position: { x: 500, y: 400 },
                        blocks: [
                            { material: "wood", shape: "rectangle", size: { w: 50, h: 20 }, position: { x: 0, y: 0 } }
                        ]
                    }
                ],
                pigs: [
                    { position: { x: 500, y: 350 } },
                    { position: { x: 520, y: 350 } }
                ]
            };
            
            const validation = levelManager.validateLevelConfig(validLevel);
            expect(validation.valid).toBe(true);
            expect(validation.errors.length).toBe(0);
        });

        test('should detect missing required fields', () => {
            const invalidLevel = {
                levelId: 99
                // Missing other required fields
            };
            
            const validation = levelManager.validateLevelConfig(invalidLevel);
            expect(validation.valid).toBe(false);
            expect(validation.errors.length).toBeGreaterThan(0);
            expect(validation.errors.some(error => error.includes('targetPigs'))).toBe(true);
        });

        test('should detect pig count mismatch', () => {
            const invalidLevel = {
                levelId: 99,
                targetPigs: 3,
                birdsAvailable: [{ type: "red", count: 1 }],
                structures: [],
                pigs: [
                    { position: { x: 500, y: 350 } }
                    // Only 1 pig, but targetPigs is 3
                ]
            };
            
            const validation = levelManager.validateLevelConfig(invalidLevel);
            expect(validation.valid).toBe(false);
            expect(validation.errors.some(error => error.includes('Pig count mismatch'))).toBe(true);
        });

        test('should detect invalid bird types', () => {
            const invalidLevel = {
                levelId: 99,
                targetPigs: 1,
                birdsAvailable: [
                    { type: "purple", count: 1 } // Invalid bird type
                ],
                structures: [],
                pigs: [{ position: { x: 500, y: 350 } }]
            };
            
            const validation = levelManager.validateLevelConfig(invalidLevel);
            expect(validation.valid).toBe(false);
            expect(validation.errors.some(error => error.includes('Invalid bird type'))).toBe(true);
        });

        test('should detect invalid block materials', () => {
            const invalidLevel = {
                levelId: 99,
                targetPigs: 1,
                birdsAvailable: [{ type: "red", count: 1 }],
                structures: [
                    {
                        type: "test",
                        position: { x: 500, y: 400 },
                        blocks: [
                            { material: "diamond", shape: "rectangle", size: { w: 50, h: 20 }, position: { x: 0, y: 0 } }
                        ]
                    }
                ],
                pigs: [{ position: { x: 500, y: 350 } }]
            };
            
            const validation = levelManager.validateLevelConfig(invalidLevel);
            expect(validation.valid).toBe(false);
            expect(validation.errors.some(error => error.includes('Invalid block material'))).toBe(true);
        });

        test('should generate performance warnings', () => {
            const heavyLevel = {
                levelId: 99,
                targetPigs: 1,
                birdsAvailable: [{ type: "red", count: 15 }], // Too many birds
                structures: [
                    {
                        type: "test",
                        position: { x: 500, y: 400 },
                        blocks: Array(60).fill().map((_, i) => ({ // Too many blocks
                            material: "wood", 
                            shape: "rectangle", 
                            size: { w: 10, h: 10 }, 
                            position: { x: i * 10, y: 0 }
                        }))
                    }
                ],
                pigs: [{ position: { x: 500, y: 350 } }]
            };
            
            const validation = levelManager.validateLevelConfig(heavyLevel);
            expect(validation.warnings.length).toBeGreaterThan(0);
            expect(validation.warnings.some(warning => warning.includes('High block count'))).toBe(true);
            expect(validation.warnings.some(warning => warning.includes('High bird count'))).toBe(true);
        });
    });

    describe('level statistics', () => {
        test('should calculate level statistics correctly', () => {
            const stats = levelManager.getLevelStats(0);
            
            expect(stats.levelId).toBe(1);
            expect(stats.name).toBe("First Strike");
            expect(stats.totalBirds).toBe(3);
            expect(stats.totalBlocks).toBe(4);
            expect(stats.targetPigs).toBe(3);
            expect(stats.structures).toBe(1);
            expect(stats.materialCounts.wood).toBe(4);
            expect(stats.birdTypeCounts.red).toBe(3);
            expect(stats.hasSeed).toBe(true);
        });

        test('should calculate difficulty correctly', () => {
            const stats1 = levelManager.getLevelStats(0); // Simple level
            const stats3 = levelManager.getLevelStats(2); // Complex level
            
            expect(stats1.difficulty).toBeLessThan(stats3.difficulty);
            expect(stats1.difficulty).toBeGreaterThanOrEqual(1);
            expect(stats1.difficulty).toBeLessThanOrEqual(10);
            expect(stats3.difficulty).toBeGreaterThanOrEqual(1);
            expect(stats3.difficulty).toBeLessThanOrEqual(10);
        });

        test('should return null for invalid level index', () => {
            const stats = levelManager.getLevelStats(999);
            expect(stats).toBeNull();
        });
    });

    describe('import and export', () => {
        test('should export level as JSON', () => {
            const jsonString = levelManager.exportLevel(0);
            const parsed = JSON.parse(jsonString);
            
            expect(parsed.levelId).toBe(1);
            expect(parsed.name).toBe("First Strike");
            expect(parsed.targetPigs).toBe(3);
        });

        test('should throw error for invalid export index', () => {
            expect(() => {
                levelManager.exportLevel(999);
            }).toThrow('Level 999 not found');
        });

        test('should import valid level JSON', () => {
            const validLevel = {
                levelId: 100,
                name: "Test Level",
                targetPigs: 1,
                birdsAvailable: [{ type: "red", count: 1 }],
                structures: [],
                pigs: [{ position: { x: 500, y: 350 } }]
            };
            
            const initialCount = levelManager.getLevelCount();
            const result = levelManager.importLevel(JSON.stringify(validLevel));
            
            expect(result).toBe(true);
            expect(levelManager.getLevelCount()).toBe(initialCount + 1);
        });

        test('should reject invalid level JSON', () => {
            const invalidLevel = {
                levelId: 100,
                targetPigs: 2,
                pigs: [{ position: { x: 500, y: 350 } }] // Missing required fields
            };
            
            const initialCount = levelManager.getLevelCount();
            const result = levelManager.importLevel(JSON.stringify(invalidLevel));
            
            expect(result).toBe(false);
            expect(levelManager.getLevelCount()).toBe(initialCount);
        });

        test('should handle malformed JSON', () => {
            const result = levelManager.importLevel('{ invalid json }');
            expect(result).toBe(false);
        });
    });
});

// Simple test runner for browser environment
if (typeof window !== 'undefined') {
    window.runLevelTests = () => {
        console.log('Running Level Tests...');
        
        const tests = [
            () => {
                const random = new SeededRandom(12345);
                const value1 = random.next();
                const random2 = new SeededRandom(12345);
                const value2 = random2.next();
                console.assert(value1 === value2, 'Seeded random consistency test failed');
                console.log('✓ Seeded random consistency test passed');
            },
            
            () => {
                const levelManager = new LevelManager();
                console.assert(levelManager.getLevelCount() === 3, 'Level manager initialization test failed');
                console.assert(levelManager.getCurrentLevel().levelId === 1, 'Current level test failed');
                console.log('✓ Level manager initialization test passed');
            },
            
            () => {
                const levelManager = new LevelManager();
                const mockCanvas = { width: 800, height: 600 };
                const mockPhysicsManager = new PhysicsManager(mockCanvas);
                
                const result = levelManager.loadLevel(mockPhysicsManager, 0);
                console.assert(result.entities.birds.length === 3, 'Level loading test failed');
                console.assert(result.entities.pigs.length === 3, 'Level loading test failed');
                console.assert(result.validation.pigCountMatch === true, 'Pig count validation test failed');
                console.log('✓ Level loading test passed');
            }
        ];
        
        tests.forEach((test, index) => {
            try {
                test();
            } catch (error) {
                console.error(`Level Test ${index + 1} failed:`, error);
            }
        });
        
        console.log('Level tests completed!');
    };
}