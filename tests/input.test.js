/**
 * Unit Tests for Input System
 * Tests launch vector calculations, trajectory preview accuracy, and input normalization
 */

// Mock HTML5 Canvas and DOM elements for testing
const mockCanvas = {
    width: 800,
    height: 600,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 800,
        height: 600
    })
};

const mockRenderer = {
    screenToWorld: (screenX, screenY) => ({
        x: screenX,
        y: screenY
    }),
    worldToScreen: (worldX, worldY) => ({
        x: worldX,
        y: worldY
    })
};

const mockDocument = {
    addEventListener: jest.fn(),
    removeEventListener: jest.fn()
};

// Make mocks available globally
global.document = mockDocument;

// Import the input classes
import { InputManager, SlingshotController } from '../js/input.js';

/**
 * Test Suite for SlingshotController
 */
describe('SlingshotController', () => {
    let slingshotController;
    let mockBird;

    beforeEach(() => {
        slingshotController = new SlingshotController(mockCanvas, mockRenderer);
        mockBird = {
            id: 'test-bird',
            type: 'bird',
            birdType: 'red',
            launched: false,
            specialUsed: false
        };
    });

    describe('initialization', () => {
        test('should initialize with correct default values', () => {
            expect(slingshotController.basePosition).toEqual({ x: 100, y: 540 });
            expect(slingshotController.maxPullDistance).toBe(100);
            expect(slingshotController.minLaunchForce).toBe(0.5);
            expect(slingshotController.maxLaunchForce).toBe(20);
            expect(slingshotController.isAiming).toBe(false);
        });
    });

    describe('aiming mechanics', () => {
        test('should start aiming with valid bird', () => {
            const position = { x: 150, y: 500 };
            const result = slingshotController.startAiming(position, mockBird);
            
            expect(result).toBe(true);
            expect(slingshotController.isAiming).toBe(true);
            expect(slingshotController.currentBird).toBe(mockBird);
            expect(slingshotController.currentBirdPosition).toEqual(slingshotController.basePosition);
        });

        test('should not start aiming with launched bird', () => {
            mockBird.launched = true;
            const position = { x: 150, y: 500 };
            const result = slingshotController.startAiming(position, mockBird);
            
            expect(result).toBe(false);
            expect(slingshotController.isAiming).toBe(false);
        });

        test('should not start aiming without bird', () => {
            const position = { x: 150, y: 500 };
            const result = slingshotController.startAiming(position, null);
            
            expect(result).toBe(false);
            expect(slingshotController.isAiming).toBe(false);
        });
    });

    describe('aim updating', () => {
        beforeEach(() => {
            slingshotController.startAiming({ x: 100, y: 540 }, mockBird);
        });

        test('should update aim position correctly', () => {
            const aimPosition = { x: 50, y: 490 }; // Pull back and up
            slingshotController.updateAim(aimPosition);
            
            // Bird should be positioned opposite to pull direction
            expect(slingshotController.currentBirdPosition.x).toBeGreaterThan(slingshotController.basePosition.x);
            expect(slingshotController.currentBirdPosition.y).toBeGreaterThan(slingshotController.basePosition.y);
            
            // Pull vector should be calculated correctly
            expect(slingshotController.pullVector.x).toBeLessThan(0); // Pulling left
            expect(slingshotController.pullVector.y).toBeLessThan(0); // Pulling up
        });

        test('should limit pull distance to maximum', () => {
            const farPosition = { x: -100, y: 340 }; // Very far pull
            slingshotController.updateAim(farPosition);
            
            const pullDistance = Math.sqrt(
                slingshotController.pullVector.x * slingshotController.pullVector.x +
                slingshotController.pullVector.y * slingshotController.pullVector.y
            );
            
            expect(pullDistance).toBeLessThanOrEqual(slingshotController.maxPullDistance);
        });

        test('should handle zero pull distance', () => {
            slingshotController.updateAim(slingshotController.basePosition);
            
            expect(slingshotController.pullVector.x).toBe(0);
            expect(slingshotController.pullVector.y).toBe(0);
            expect(slingshotController.currentBirdPosition).toEqual(slingshotController.basePosition);
        });
    });

    describe('launch vector calculations', () => {
        beforeEach(() => {
            slingshotController.startAiming({ x: 100, y: 540 }, mockBird);
        });

        test('should calculate launch velocity correctly for various pull distances', () => {
            // Test minimum pull
            slingshotController.pullVector = { x: -10, y: -10 };
            let velocity = slingshotController.calculateLaunchVelocity();
            let speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
            expect(speed).toBeGreaterThan(slingshotController.minLaunchForce);
            expect(speed).toBeLessThan(slingshotController.maxLaunchForce);

            // Test maximum pull
            slingshotController.pullVector = { x: -100, y: 0 };
            velocity = slingshotController.calculateLaunchVelocity();
            speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
            expect(speed).toBe(slingshotController.maxLaunchForce);

            // Test medium pull
            slingshotController.pullVector = { x: -50, y: 0 };
            velocity = slingshotController.calculateLaunchVelocity();
            speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
            expect(speed).toBeGreaterThan(slingshotController.minLaunchForce);
            expect(speed).toBeLessThan(slingshotController.maxLaunchForce);
        });

        test('should return zero velocity for zero pull', () => {
            slingshotController.pullVector = { x: 0, y: 0 };
            const velocity = slingshotController.calculateLaunchVelocity();
            
            expect(velocity.x).toBe(0);
            expect(velocity.y).toBe(0);
        });

        test('should launch in opposite direction to pull', () => {
            // Pull left and up
            slingshotController.pullVector = { x: -50, y: -30 };
            const velocity = slingshotController.calculateLaunchVelocity();
            
            // Launch should be right and down (opposite)
            expect(velocity.x).toBeGreaterThan(0);
            expect(velocity.y).toBeGreaterThan(0);
        });

        test('should maintain correct angle relationship', () => {
            // Pull at 45 degrees
            slingshotController.pullVector = { x: -50, y: -50 };
            const velocity = slingshotController.calculateLaunchVelocity();
            
            // Launch angle should be opposite (225 degrees -> 45 degrees)
            const launchAngle = Math.atan2(velocity.y, velocity.x);
            const expectedAngle = Math.PI / 4; // 45 degrees
            expect(Math.abs(launchAngle - expectedAngle)).toBeLessThan(0.01);
        });
    });

    describe('trajectory preview', () => {
        beforeEach(() => {
            slingshotController.startAiming({ x: 100, y: 540 }, mockBird);
        });

        test('should calculate trajectory points correctly', () => {
            slingshotController.pullVector = { x: -50, y: -30 };
            slingshotController.calculateTrajectory();
            
            expect(slingshotController.trajectory.length).toBeGreaterThan(0);
            expect(slingshotController.trajectory.length).toBeLessThanOrEqual(20);
            
            // First point should be at bird position
            const firstPoint = slingshotController.trajectory[0];
            expect(firstPoint.x).toBe(slingshotController.currentBirdPosition.x);
            expect(firstPoint.y).toBe(slingshotController.currentBirdPosition.y);
        });

        test('should show realistic trajectory arc', () => {
            slingshotController.pullVector = { x: -60, y: -40 };
            slingshotController.calculateTrajectory();
            
            const trajectory = slingshotController.trajectory;
            expect(trajectory.length).toBeGreaterThan(3);
            
            // Trajectory should move forward (x increases)
            expect(trajectory[1].x).toBeGreaterThan(trajectory[0].x);
            expect(trajectory[2].x).toBeGreaterThan(trajectory[1].x);
            
            // Should eventually curve downward due to gravity
            const midPoint = Math.floor(trajectory.length / 2);
            if (trajectory.length > midPoint + 1) {
                expect(trajectory[trajectory.length - 1].y).toBeGreaterThan(trajectory[midPoint].y);
            }
        });

        test('should limit trajectory length appropriately', () => {
            slingshotController.pullVector = { x: -100, y: -10 }; // Strong horizontal pull
            slingshotController.calculateTrajectory();
            
            expect(slingshotController.trajectory.length).toBeLessThanOrEqual(20);
        });

        test('should clear trajectory when not aiming', () => {
            slingshotController.pullVector = { x: -50, y: -30 };
            slingshotController.calculateTrajectory();
            expect(slingshotController.trajectory.length).toBeGreaterThan(0);
            
            slingshotController.isAiming = false;
            slingshotController.calculateTrajectory();
            expect(slingshotController.trajectory.length).toBe(0);
        });
    });

    describe('bird release', () => {
        beforeEach(() => {
            slingshotController.startAiming({ x: 100, y: 540 }, mockBird);
        });

        test('should release bird with valid pull', () => {
            slingshotController.pullVector = { x: -50, y: -30 };
            const velocity = slingshotController.releaseBird();
            
            expect(velocity).not.toBeNull();
            expect(velocity.x).toBeGreaterThan(0);
            expect(velocity.y).toBeGreaterThan(0);
            expect(mockBird.launched).toBe(true);
            expect(slingshotController.isAiming).toBe(false);
        });

        test('should not release bird with insufficient pull', () => {
            slingshotController.pullVector = { x: -5, y: -3 }; // Very small pull
            const velocity = slingshotController.releaseBird();
            
            expect(velocity).toBeNull();
            expect(mockBird.launched).toBe(false);
            expect(slingshotController.isAiming).toBe(false);
        });

        test('should reset state after release', () => {
            slingshotController.pullVector = { x: -50, y: -30 };
            slingshotController.releaseBird();
            
            expect(slingshotController.isAiming).toBe(false);
            expect(slingshotController.currentBird).toBeNull();
            expect(slingshotController.currentBirdPosition).toBeNull();
            expect(slingshotController.pullVector).toEqual({ x: 0, y: 0 });
            expect(slingshotController.trajectory).toEqual([]);
        });
    });

    describe('slingshot area detection', () => {
        test('should detect positions within slingshot area', () => {
            const nearPosition = { x: 120, y: 520 };
            expect(slingshotController.isInSlingshotArea(nearPosition)).toBe(true);
        });

        test('should reject positions outside slingshot area', () => {
            const farPosition = { x: 300, y: 400 };
            expect(slingshotController.isInSlingshotArea(farPosition)).toBe(false);
        });

        test('should include tolerance in area detection', () => {
            const edgePosition = { x: 100 + slingshotController.maxPullDistance + 10, y: 540 };
            expect(slingshotController.isInSlingshotArea(edgePosition)).toBe(true);
        });
    });
});

/**
 * Test Suite for InputManager
 */
describe('InputManager', () => {
    let inputManager;
    let mockBird;

    beforeEach(() => {
        // Reset mock function calls
        jest.clearAllMocks();
        
        inputManager = new InputManager(mockCanvas, mockRenderer);
        mockBird = {
            id: 'test-bird',
            type: 'bird',
            birdType: 'red',
            launched: false,
            specialUsed: false
        };
        
        inputManager.setCurrentBird(mockBird);
    });

    afterEach(() => {
        inputManager.destroy();
    });

    describe('initialization', () => {
        test('should initialize with correct default values', () => {
            expect(inputManager.canvas).toBe(mockCanvas);
            expect(inputManager.renderer).toBe(mockRenderer);
            expect(inputManager.isPointerDown).toBe(false);
            expect(inputManager.keyboardAiming).toBe(false);
            expect(inputManager.slingshotController).toBeDefined();
        });

        test('should set up event listeners', () => {
            expect(mockCanvas.addEventListener).toHaveBeenCalledWith('mousedown', expect.any(Function));
            expect(mockCanvas.addEventListener).toHaveBeenCalledWith('mousemove', expect.any(Function));
            expect(mockCanvas.addEventListener).toHaveBeenCalledWith('mouseup', expect.any(Function));
            expect(mockCanvas.addEventListener).toHaveBeenCalledWith('touchstart', expect.any(Function));
            expect(mockCanvas.addEventListener).toHaveBeenCalledWith('touchmove', expect.any(Function));
            expect(mockCanvas.addEventListener).toHaveBeenCalledWith('touchend', expect.any(Function));
        });
    });

    describe('pointer position calculation', () => {
        test('should calculate mouse position correctly', () => {
            const mouseEvent = {
                clientX: 150,
                clientY: 200
            };
            
            const position = inputManager.getPointerPosition(mouseEvent);
            
            expect(position.x).toBe(150);
            expect(position.y).toBe(200);
        });

        test('should calculate touch position correctly', () => {
            const touchEvent = {
                pageX: 100,
                pageY: 150
            };
            
            const position = inputManager.getPointerPosition(touchEvent);
            
            expect(position.x).toBe(100);
            expect(position.y).toBe(150);
        });

        test('should handle missing clientX/Y properties', () => {
            const event = {
                pageX: 75,
                pageY: 125
            };
            
            const position = inputManager.getPointerPosition(event);
            
            expect(position.x).toBe(75);
            expect(position.y).toBe(125);
        });
    });

    describe('launch vector calculations', () => {
        test('should calculate launch vector correctly', () => {
            const startPos = { x: 100, y: 100 };
            const endPos = { x: 150, y: 80 };
            
            const vector = inputManager.calculateLaunchVector(startPos, endPos);
            
            expect(vector.x).toBe(50);
            expect(vector.y).toBe(-20);
            expect(vector.magnitude).toBeCloseTo(Math.sqrt(50 * 50 + 20 * 20));
        });

        test('should handle zero distance vectors', () => {
            const pos = { x: 200, y: 300 };
            const vector = inputManager.calculateLaunchVector(pos, pos);
            
            expect(vector.x).toBe(0);
            expect(vector.y).toBe(0);
            expect(vector.magnitude).toBe(0);
        });

        test('should calculate magnitude correctly for various distances', () => {
            const testCases = [
                { start: { x: 0, y: 0 }, end: { x: 3, y: 4 }, expectedMag: 5 },
                { start: { x: 10, y: 20 }, end: { x: 13, y: 24 }, expectedMag: 5 },
                { start: { x: 100, y: 100 }, end: { x: 100, y: 200 }, expectedMag: 100 }
            ];
            
            testCases.forEach(testCase => {
                const vector = inputManager.calculateLaunchVector(testCase.start, testCase.end);
                expect(vector.magnitude).toBeCloseTo(testCase.expectedMag);
            });
        });
    });

    describe('input normalization', () => {
        test('should normalize mouse events correctly', () => {
            const mouseEvent = {
                type: 'mousedown',
                clientX: 100,
                clientY: 150,
                preventDefault: jest.fn()
            };
            
            // Simulate mouse down in slingshot area
            mockRenderer.screenToWorld = jest.fn().mockReturnValue({ x: 120, y: 520 });
            
            inputManager.handlePointerDown(mouseEvent);
            
            expect(inputManager.isPointerDown).toBe(true);
            expect(mockRenderer.screenToWorld).toHaveBeenCalledWith(100, 150);
        });

        test('should normalize touch events correctly', () => {
            const touchEvent = {
                type: 'touchstart',
                touches: [{
                    clientX: 200,
                    clientY: 250
                }],
                preventDefault: jest.fn()
            };
            
            mockRenderer.screenToWorld = jest.fn().mockReturnValue({ x: 120, y: 520 });
            
            inputManager.handleTouchStart(touchEvent);
            
            expect(inputManager.isPointerDown).toBe(true);
            expect(mockRenderer.screenToWorld).toHaveBeenCalledWith(200, 250);
        });

        test('should handle multi-touch events correctly', () => {
            const multiTouchEvent = {
                touches: [
                    { clientX: 100, clientY: 150 },
                    { clientX: 200, clientY: 250 }
                ]
            };
            
            // Should only handle first touch
            mockRenderer.screenToWorld = jest.fn().mockReturnValue({ x: 120, y: 520 });
            
            inputManager.handleTouchStart(multiTouchEvent);
            
            expect(mockRenderer.screenToWorld).toHaveBeenCalledWith(100, 150);
        });
    });

    describe('keyboard input handling', () => {
        test('should adjust aim angle with arrow keys', () => {
            const initialAngle = inputManager.keyboardAimAngle;
            
            inputManager.handleKeyDown({ code: 'ArrowLeft', preventDefault: jest.fn() });
            expect(inputManager.keyboardAimAngle).toBeLessThan(initialAngle);
            
            inputManager.handleKeyDown({ code: 'ArrowRight', preventDefault: jest.fn() });
            expect(inputManager.keyboardAimAngle).toBeGreaterThan(initialAngle - 0.05);
        });

        test('should adjust aim power with up/down arrows', () => {
            const initialPower = inputManager.keyboardAimPower;
            
            inputManager.handleKeyDown({ code: 'ArrowUp', preventDefault: jest.fn() });
            expect(inputManager.keyboardAimPower).toBeGreaterThan(initialPower);
            
            inputManager.handleKeyDown({ code: 'ArrowDown', preventDefault: jest.fn() });
            expect(inputManager.keyboardAimPower).toBeLessThan(initialPower + 0.05);
        });

        test('should clamp angle and power values', () => {
            // Test angle clamping
            for (let i = 0; i < 100; i++) {
                inputManager.handleKeyDown({ code: 'ArrowLeft', preventDefault: jest.fn() });
            }
            expect(inputManager.keyboardAimAngle).toBeGreaterThanOrEqual(-Math.PI);
            
            for (let i = 0; i < 100; i++) {
                inputManager.handleKeyDown({ code: 'ArrowRight', preventDefault: jest.fn() });
            }
            expect(inputManager.keyboardAimAngle).toBeLessThanOrEqual(0);
            
            // Test power clamping
            inputManager.keyboardAimPower = 0;
            inputManager.handleKeyDown({ code: 'ArrowDown', preventDefault: jest.fn() });
            expect(inputManager.keyboardAimPower).toBe(0);
            
            inputManager.keyboardAimPower = 1;
            inputManager.handleKeyDown({ code: 'ArrowUp', preventDefault: jest.fn() });
            expect(inputManager.keyboardAimPower).toBe(1);
        });

        test('should handle space bar for launch', () => {
            inputManager.keyboardAiming = true;
            const launchCallback = jest.fn();
            inputManager.setLaunchCallback(launchCallback);
            
            // Mock slingshot controller to return valid velocity
            inputManager.slingshotController.releaseBird = jest.fn().mockReturnValue({ x: 10, y: -5 });
            
            inputManager.handleKeyDown({ code: 'Space', preventDefault: jest.fn() });
            
            expect(inputManager.keyboardAiming).toBe(false);
            expect(launchCallback).toHaveBeenCalled();
        });

        test('should handle escape key for cancel', () => {
            inputManager.keyboardAiming = true;
            inputManager.slingshotController.isAiming = true;
            
            inputManager.handleKeyDown({ code: 'Escape', preventDefault: jest.fn() });
            
            expect(inputManager.keyboardAiming).toBe(false);
        });
    });

    describe('callback system', () => {
        test('should call launch callback when bird is launched', () => {
            const launchCallback = jest.fn();
            inputManager.setLaunchCallback(launchCallback);
            
            // Mock successful launch
            inputManager.slingshotController.releaseBird = jest.fn().mockReturnValue({ x: 15, y: -8 });
            
            inputManager.handlePointerUp({});
            
            expect(launchCallback).toHaveBeenCalledWith(mockBird, { x: 15, y: -8 });
        });

        test('should call special ability callback', () => {
            const specialCallback = jest.fn();
            inputManager.setSpecialCallback(specialCallback);
            
            mockBird.launched = true;
            mockBird.specialUsed = false;
            
            inputManager.activateSpecialAbility();
            
            expect(specialCallback).toHaveBeenCalledWith(mockBird);
        });

        test('should not call special ability for unlaunched bird', () => {
            const specialCallback = jest.fn();
            inputManager.setSpecialCallback(specialCallback);
            
            mockBird.launched = false;
            
            inputManager.activateSpecialAbility();
            
            expect(specialCallback).not.toHaveBeenCalled();
        });
    });

    describe('state management', () => {
        test('should track aiming state correctly', () => {
            expect(inputManager.isAiming()).toBe(false);
            
            inputManager.slingshotController.isAiming = true;
            expect(inputManager.isAiming()).toBe(true);
            
            inputManager.slingshotController.isAiming = false;
            inputManager.keyboardAiming = true;
            expect(inputManager.isAiming()).toBe(true);
        });

        test('should get slingshot state', () => {
            const mockState = {
                aiming: true,
                birdPosition: { x: 80, y: 560 },
                trajectory: [{ x: 80, y: 560 }, { x: 100, y: 540 }]
            };
            
            inputManager.slingshotController.getSlingshotState = jest.fn().mockReturnValue(mockState);
            
            const state = inputManager.getSlingshotState();
            expect(state).toBe(mockState);
        });
    });

    describe('cleanup', () => {
        test('should remove event listeners on destroy', () => {
            inputManager.destroy();
            
            expect(mockCanvas.removeEventListener).toHaveBeenCalledWith('mousedown', expect.any(Function));
            expect(mockCanvas.removeEventListener).toHaveBeenCalledWith('mousemove', expect.any(Function));
            expect(mockCanvas.removeEventListener).toHaveBeenCalledWith('mouseup', expect.any(Function));
            expect(mockDocument.removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
            expect(mockDocument.removeEventListener).toHaveBeenCalledWith('keyup', expect.any(Function));
        });
    });
});

// Simple test runner for browser environment
if (typeof window !== 'undefined') {
    window.runInputTests = () => {
        console.log('Running Input Tests...');
        
        const tests = [
            () => {
                const controller = new SlingshotController(mockCanvas, mockRenderer);
                const velocity = controller.calculateLaunchVelocity();
                console.assert(typeof velocity.x === 'number', 'Launch velocity calculation failed');
                console.assert(typeof velocity.y === 'number', 'Launch velocity calculation failed');
                console.log('✓ Launch velocity calculation test passed');
            },
            
            () => {
                const manager = new InputManager(mockCanvas, mockRenderer);
                const vector = manager.calculateLaunchVector({ x: 0, y: 0 }, { x: 3, y: 4 });
                console.assert(Math.abs(vector.magnitude - 5) < 0.01, 'Launch vector calculation failed');
                console.log('✓ Launch vector calculation test passed');
            },
            
            () => {
                const manager = new InputManager(mockCanvas, mockRenderer);
                const mousePos = manager.getPointerPosition({ clientX: 100, clientY: 200 });
                const touchPos = manager.getPointerPosition({ pageX: 150, pageY: 250 });
                console.assert(mousePos.x === 100 && mousePos.y === 200, 'Mouse input normalization failed');
                console.assert(touchPos.x === 150 && touchPos.y === 250, 'Touch input normalization failed');
                console.log('✓ Input normalization test passed');
            }
        ];
        
        tests.forEach((test, index) => {
            try {
                test();
            } catch (error) {
                console.error(`Input Test ${index + 1} failed:`, error);
            }
        });
        
        console.log('Input tests completed!');
    };
}