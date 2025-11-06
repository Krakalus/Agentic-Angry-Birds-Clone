/**
 * Validation script for Bird special abilities
 * Tests the Bird class and special ability functionality
 */

// Simple test framework for browser environment
function createTestSuite() {
    let testsPassed = 0;
    let testsTotal = 0;
    let currentSuite = '';
    
    function describe(suiteName, testFn) {
        currentSuite = suiteName;
        console.log(`\n=== ${suiteName} ===`);
        testFn();
    }
    
    function test(testName, testFn) {
        testsTotal++;
        try {
            testFn();
            testsPassed++;
            console.log(`✓ ${testName}`);
        } catch (error) {
            console.error(`✗ ${testName}: ${error.message}`);
        }
    }
    
    function expect(actual) {
        return {
            toBe: (expected) => {
                if (actual !== expected) {
                    throw new Error(`Expected ${expected}, got ${actual}`);
                }
            },
            toEqual: (expected) => {
                if (JSON.stringify(actual) !== JSON.stringify(expected)) {
                    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
                }
            },
            toBeGreaterThan: (expected) => {
                if (actual <= expected) {
                    throw new Error(`Expected ${actual} to be greater than ${expected}`);
                }
            },
            toBeInstanceOf: (expectedClass) => {
                if (!(actual instanceof expectedClass)) {
                    throw new Error(`Expected instance of ${expectedClass.name}, got ${typeof actual}`);
                }
            },
            toContain: (expected) => {
                if (!actual.includes(expected)) {
                    throw new Error(`Expected array to contain ${expected}`);
                }
            }
        };
    }
    
    return { describe, test, expect, getResults: () => ({ passed: testsPassed, total: testsTotal }) };
}

// Run bird ability tests
function runBirdAbilityTests() {
    console.log('Starting Bird Special Abilities Tests...');
    
    const { describe, test, expect, getResults } = createTestSuite();
    
    // Mock canvas for PhysicsManager
    const mockCanvas = { width: 800, height: 600 };
    
    describe('Bird Class Creation', () => {
        test('should create birds with correct properties', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('red', { x: 100, y: 200 });
            
            expect(bird).toBeInstanceOf(Bird);
            expect(bird.type).toBe('bird');
            expect(bird.birdType).toBe('red');
            expect(bird.launched).toBe(false);
            expect(bird.specialUsed).toBe(false);
            expect(bird.destroyed).toBe(false);
        });
        
        test('should generate unique IDs', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird1 = manager.createBird('red', { x: 100, y: 100 });
            const bird2 = manager.createBird('blue', { x: 200, y: 200 });
            
            expect(bird1.id !== bird2.id).toBe(true);
        });
    });
    
    describe('Blue Bird Split Ability', () => {
        test('should split into three birds when activated', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('blue', { x: 300, y: 200 });
            
            // Launch the bird first
            manager.launchBird(bird, { x: 10, y: -5 });
            
            // Activate split ability
            const splitBirds = bird.activateSpecial(manager);
            
            expect(Array.isArray(splitBirds)).toBe(true);
            expect(splitBirds.length).toBe(3);
            expect(bird.specialUsed).toBe(true);
        });
        
        test('should not split if not launched', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('blue', { x: 300, y: 200 });
            
            const result = bird.activateSpecial(manager);
            
            expect(result).toBe(false);
            expect(bird.specialUsed).toBe(false);
        });
        
        test('should not split twice', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('blue', { x: 300, y: 200 });
            manager.launchBird(bird, { x: 10, y: -5 });
            
            // First activation
            bird.activateSpecial(manager);
            expect(bird.specialUsed).toBe(true);
            
            // Second activation should fail
            const result = bird.activateSpecial(manager);
            expect(result).toBe(false);
        });
    });
    
    describe('Yellow Bird Acceleration Ability', () => {
        test('should accelerate when special is activated', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('yellow', { x: 300, y: 200 });
            
            // Launch with initial velocity
            manager.launchBird(bird, { x: 8, y: -3 });
            
            // Store initial velocity magnitude
            const initialSpeed = Math.sqrt(bird.body.velocity.x ** 2 + bird.body.velocity.y ** 2);
            
            // Activate acceleration
            const result = bird.activateSpecial(manager);
            
            expect(result).toBe(true);
            expect(bird.specialUsed).toBe(true);
            
            // Check that velocity was modified (acceleration applied)
            const finalSpeed = Math.sqrt(bird.body.velocity.x ** 2 + bird.body.velocity.y ** 2);
            expect(finalSpeed).toBeGreaterThan(initialSpeed);
        });
        
        test('should not accelerate if not launched', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('yellow', { x: 300, y: 200 });
            
            const result = bird.activateSpecial(manager);
            
            expect(result).toBe(false);
            expect(bird.specialUsed).toBe(false);
        });
    });
    
    describe('Red Bird (No Special Ability)', () => {
        test('should return false when trying to activate special', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('red', { x: 300, y: 200 });
            manager.launchBird(bird, { x: 10, y: -5 });
            
            const result = bird.activateSpecial(manager);
            
            expect(result).toBe(false);
            expect(bird.specialUsed).toBe(true);
        });
    });
    
    describe('Bird Management', () => {
        test('should track bird counts by type', () => {
            const manager = new PhysicsManager(mockCanvas);
            manager.createBird('red', { x: 100, y: 100 });
            manager.createBird('red', { x: 150, y: 100 });
            manager.createBird('blue', { x: 200, y: 100 });
            manager.createBird('yellow', { x: 250, y: 100 });
            
            expect(manager.getBirdCountByType('red')).toBe(2);
            expect(manager.getBirdCountByType('blue')).toBe(1);
            expect(manager.getBirdCountByType('yellow')).toBe(1);
        });
        
        test('should track remaining bird count', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird1 = manager.createBird('red', { x: 100, y: 100 });
            const bird2 = manager.createBird('blue', { x: 150, y: 100 });
            
            expect(manager.getRemainingBirdCount()).toBe(2);
            
            // Launch one bird
            manager.launchBird(bird1, { x: 10, y: -5 });
            expect(manager.getRemainingBirdCount()).toBe(1);
        });
        
        test('should handle bird launching', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('red', { x: 100, y: 100 });
            const velocity = { x: 15, y: -8 };
            
            expect(bird.launched).toBe(false);
            
            const result = manager.launchBird(bird, velocity);
            
            expect(result).toBe(true);
            expect(bird.launched).toBe(true);
        });
    });
    
    describe('Bird Activity Detection', () => {
        test('should detect when bird is active', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('red', { x: 300, y: 200 });
            
            // Not active when not launched
            expect(bird.isActive()).toBe(false);
            
            // Launch bird
            manager.launchBird(bird, { x: 10, y: -5 });
            
            // Should be active when launched and moving
            bird.body.velocity = { x: 5, y: 2 };
            expect(bird.isActive()).toBe(true);
        });
        
        test('should detect when bird is out of bounds', () => {
            const manager = new PhysicsManager(mockCanvas);
            const bird = manager.createBird('red', { x: 300, y: 200 });
            manager.launchBird(bird, { x: 10, y: -5 });
            
            // Move bird out of bounds
            bird.body.position = { x: -200, y: 100 };
            expect(bird.isActive()).toBe(false);
        });
    });
    
    const results = getResults();
    console.log(`\nBird Ability Tests completed: ${results.passed}/${results.total} passed`);
    
    return results;
}

// Export for use in HTML test runner
if (typeof window !== 'undefined') {
    window.runBirdAbilityTests = runBirdAbilityTests;
}