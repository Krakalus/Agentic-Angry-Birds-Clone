/**
 * Unit Tests for UI and Rendering System
 * Tests canvas scaling, particle system performance, and HUD element positioning
 */

// Mock HTML5 Canvas API for testing environment
const mockCanvas = {
    width: 800,
    height: 600,
    style: {},
    parentElement: {
        clientWidth: 1200,
        clientHeight: 900
    },
    getContext: () => ({
        clearRect: jest.fn(),
        fillRect: jest.fn(),
        strokeRect: jest.fn(),
        beginPath: jest.fn(),
        arc: jest.fn(),
        ellipse: jest.fn(),
        moveTo: jest.fn(),
        lineTo: jest.fn(),
        closePath: jest.fn(),
        fill: jest.fn(),
        stroke: jest.fn(),
        save: jest.fn(),
        restore: jest.fn(),
        scale: jest.fn(),
        translate: jest.fn(),
        rotate: jest.fn(),
        setLineDash: jest.fn(),
        createLinearGradient: () => ({
            addColorStop: jest.fn()
        }),
        getBoundingClientRect: () => ({
            left: 0,
            top: 0,
            width: 800,
            height: 600
        }),
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
        fillStyle: '#000000',
        strokeStyle: '#000000',
        lineWidth: 1,
        globalAlpha: 1
    }),
    getBoundingClientRect: () => ({
        left: 0,
        top: 0,
        width: 800,
        height: 600
    })
};

// Mock DOM elements
const mockDocument = {
    getElementById: (id) => ({
        textContent: '0',
        style: { transform: '' }
    })
};

// Mock window for resize events
const mockWindow = {
    addEventListener: jest.fn()
};

// Make mocks available globally
global.document = mockDocument;
global.window = mockWindow;

// Import the UI classes
import { Renderer, ParticleSystem } from '../js/ui.js';

/**
 * Test Suite for ParticleSystem
 */
describe('ParticleSystem', () => {
    let particleSystem;

    beforeEach(() => {
        particleSystem = new ParticleSystem();
    });

    describe('initialization', () => {
        test('should initialize with empty particle array', () => {
            expect(particleSystem.getParticleCount()).toBe(0);
            expect(particleSystem.particles).toEqual([]);
            expect(particleSystem.maxParticles).toBe(100);
        });
    });

    describe('createExplosion', () => {
        test('should create particles at explosion position', () => {
            const position = { x: 100, y: 200 };
            const intensity = 0.5;
            
            particleSystem.createExplosion(position, intensity);
            
            expect(particleSystem.getParticleCount()).toBeGreaterThan(0);
            
            // Check that particles are created near the explosion position
            const particles = particleSystem.particles;
            particles.forEach(particle => {
                expect(particle.x).toBe(position.x);
                expect(particle.y).toBe(position.y);
                expect(particle.life).toBe(1.0);
                expect(particle.size).toBeGreaterThan(0);
            });
        });

        test('should create more particles with higher intensity', () => {
            const position = { x: 100, y: 200 };
            
            particleSystem.createExplosion(position, 0.2);
            const lowIntensityCount = particleSystem.getParticleCount();
            
            particleSystem.clear();
            
            particleSystem.createExplosion(position, 1.0);
            const highIntensityCount = particleSystem.getParticleCount();
            
            expect(highIntensityCount).toBeGreaterThan(lowIntensityCount);
        });

        test('should limit particles to maximum count', () => {
            const position = { x: 100, y: 200 };
            
            // Create many explosions to exceed max particles
            for (let i = 0; i < 20; i++) {
                particleSystem.createExplosion(position, 1.0);
            }
            
            expect(particleSystem.getParticleCount()).toBeLessThanOrEqual(particleSystem.maxParticles);
        });
    });

    describe('createDebris', () => {
        test('should create debris particles for different materials', () => {
            const position = { x: 300, y: 400 };
            const size = { width: 50, height: 20 };
            
            particleSystem.createDebris('wood', position, size);
            const woodCount = particleSystem.getParticleCount();
            
            particleSystem.clear();
            
            particleSystem.createDebris('ice', position, size);
            const iceCount = particleSystem.getParticleCount();
            
            particleSystem.clear();
            
            particleSystem.createDebris('stone', position, size);
            const stoneCount = particleSystem.getParticleCount();
            
            expect(woodCount).toBeGreaterThan(0);
            expect(iceCount).toBeGreaterThan(0);
            expect(stoneCount).toBeGreaterThan(0);
        });

        test('should create particles with material-specific colors', () => {
            const position = { x: 300, y: 400 };
            const size = { width: 50, height: 20 };
            
            particleSystem.createDebris('wood', position, size);
            
            const particles = particleSystem.particles;
            expect(particles.length).toBeGreaterThan(0);
            expect(particles[0].color).toBe('#8B4513'); // Wood color
        });
    });

    describe('update', () => {
        test('should update particle positions and life', () => {
            const position = { x: 100, y: 200 };
            particleSystem.createExplosion(position, 0.5);
            
            const initialParticle = { ...particleSystem.particles[0] };
            
            particleSystem.update(0.1); // 100ms update
            
            const updatedParticle = particleSystem.particles[0];
            
            // Position should change due to velocity
            expect(updatedParticle.x).not.toBe(initialParticle.x);
            expect(updatedParticle.y).not.toBe(initialParticle.y);
            
            // Life should decrease
            expect(updatedParticle.life).toBeLessThan(initialParticle.life);
        });

        test('should remove dead particles', () => {
            const position = { x: 100, y: 200 };
            particleSystem.createExplosion(position, 0.5);
            
            // Force particles to die by setting very short life
            particleSystem.particles.forEach(particle => {
                particle.maxLife = 0.01;
                particle.life = 0.01;
            });
            
            const initialCount = particleSystem.getParticleCount();
            
            particleSystem.update(1.0); // Long update to kill particles
            
            expect(particleSystem.getParticleCount()).toBeLessThan(initialCount);
        });

        test('should apply gravity to particles', () => {
            const position = { x: 100, y: 200 };
            particleSystem.createExplosion(position, 0.5);
            
            const initialVy = particleSystem.particles[0].vy;
            
            particleSystem.update(0.1);
            
            const updatedVy = particleSystem.particles[0].vy;
            
            // Vertical velocity should increase due to gravity
            expect(updatedVy).toBeGreaterThan(initialVy);
        });
    });

    describe('performance', () => {
        test('should handle large number of particles efficiently', () => {
            const startTime = performance.now();
            
            // Create maximum particles
            for (let i = 0; i < 10; i++) {
                particleSystem.createExplosion({ x: i * 10, y: i * 10 }, 1.0);
            }
            
            // Update particles multiple times
            for (let i = 0; i < 100; i++) {
                particleSystem.update(0.016); // 60 FPS
            }
            
            const endTime = performance.now();
            const duration = endTime - startTime;
            
            // Should complete within reasonable time (less than 100ms)
            expect(duration).toBeLessThan(100);
        });
    });
});

/**
 * Test Suite for Renderer
 */
describe('Renderer', () => {
    let renderer;

    beforeEach(() => {
        renderer = new Renderer(mockCanvas);
    });

    describe('initialization', () => {
        test('should initialize with correct base dimensions', () => {
            expect(renderer.baseWidth).toBe(800);
            expect(renderer.baseHeight).toBe(600);
            expect(renderer.canvas).toBe(mockCanvas);
            expect(renderer.particleSystem).toBeInstanceOf(ParticleSystem);
        });

        test('should set up camera with default values', () => {
            expect(renderer.camera.x).toBe(0);
            expect(renderer.camera.y).toBe(0);
            expect(renderer.camera.smoothing).toBe(0.1);
        });

        test('should initialize HUD elements', () => {
            expect(renderer.hudElements.score).toBe(0);
            expect(renderer.hudElements.highScore).toBe(0);
            expect(renderer.hudElements.level).toBe(1);
            expect(renderer.hudElements.birdsRemaining).toBe(3);
        });
    });

    describe('canvas scaling', () => {
        test('should calculate correct scale for different viewport sizes', () => {
            // Test fitting to smaller viewport
            mockCanvas.parentElement.clientWidth = 400;
            mockCanvas.parentElement.clientHeight = 300;
            
            renderer.updateCanvasSize();
            
            expect(renderer.scale).toBe(0.5); // Should scale down to fit
        });

        test('should maintain aspect ratio when scaling', () => {
            // Test with non-matching aspect ratio
            mockCanvas.parentElement.clientWidth = 1600;
            mockCanvas.parentElement.clientHeight = 600;
            
            renderer.updateCanvasSize();
            
            // Should scale based on height constraint (600/600 = 1.0)
            expect(renderer.scale).toBe(1.0);
        });

        test('should update canvas dimensions correctly', () => {
            mockCanvas.parentElement.clientWidth = 1200;
            mockCanvas.parentElement.clientHeight = 900;
            
            renderer.updateCanvasSize();
            
            expect(mockCanvas.width).toBe(800 * renderer.scale);
            expect(mockCanvas.height).toBe(600 * renderer.scale);
        });
    });

    describe('coordinate conversion', () => {
        test('should convert screen coordinates to world coordinates', () => {
            renderer.scale = 1.0;
            renderer.camera.x = 100;
            renderer.camera.y = 50;
            
            const worldCoords = renderer.screenToWorld(200, 150);
            
            expect(worldCoords.x).toBe(300); // 200 + 100 camera offset
            expect(worldCoords.y).toBe(200); // 150 + 50 camera offset
        });

        test('should convert world coordinates to screen coordinates', () => {
            renderer.scale = 2.0;
            renderer.camera.x = 100;
            renderer.camera.y = 50;
            
            const screenCoords = renderer.worldToScreen(300, 200);
            
            expect(screenCoords.x).toBe(400); // (300 - 100) * 2
            expect(screenCoords.y).toBe(300); // (200 - 50) * 2
        });

        test('should handle scaling in coordinate conversion', () => {
            renderer.scale = 0.5;
            renderer.camera.x = 0;
            renderer.camera.y = 0;
            
            const worldCoords = renderer.screenToWorld(100, 100);
            
            expect(worldCoords.x).toBe(200); // 100 / 0.5
            expect(worldCoords.y).toBe(200); // 100 / 0.5
        });
    });

    describe('camera system', () => {
        test('should update camera position smoothly', () => {
            const target = { x: 200, y: 150 };
            
            renderer.updateCamera(target);
            
            // Camera should move towards target but not reach it immediately
            expect(renderer.camera.x).toBeGreaterThan(0);
            expect(renderer.camera.x).toBeLessThan(target.x - renderer.baseWidth / 2);
        });

        test('should clamp camera to reasonable bounds', () => {
            const extremeTarget = { x: -1000, y: -1000 };
            
            renderer.updateCamera(extremeTarget);
            
            // Multiple updates to reach target
            for (let i = 0; i < 100; i++) {
                renderer.updateCamera(extremeTarget);
            }
            
            expect(renderer.camera.x).toBeGreaterThanOrEqual(-200);
            expect(renderer.camera.y).toBeGreaterThanOrEqual(-100);
        });

        test('should set camera position directly', () => {
            renderer.setCameraPosition(300, 200);
            
            expect(renderer.camera.x).toBe(300);
            expect(renderer.camera.y).toBe(200);
            expect(renderer.camera.targetX).toBe(300);
            expect(renderer.camera.targetY).toBe(200);
        });
    });

    describe('HUD updates', () => {
        test('should update HUD elements from game state', () => {
            const gameState = {
                score: 1500,
                highScore: 2000,
                level: 2,
                birdsRemaining: 1
            };
            
            renderer.updateHUD(gameState);
            
            expect(renderer.hudElements.score).toBe(1500);
            expect(renderer.hudElements.highScore).toBe(2000);
            expect(renderer.hudElements.level).toBe(2);
            expect(renderer.hudElements.birdsRemaining).toBe(1);
        });

        test('should handle partial game state updates', () => {
            const partialState = {
                score: 500
            };
            
            const originalLevel = renderer.hudElements.level;
            
            renderer.updateHUD(partialState);
            
            expect(renderer.hudElements.score).toBe(500);
            expect(renderer.hudElements.level).toBe(originalLevel); // Should remain unchanged
        });

        test('should update DOM elements when values change', () => {
            const mockElement = {
                textContent: '0',
                style: { transform: '' }
            };
            
            // Mock getElementById to return our test element
            global.document.getElementById = jest.fn().mockReturnValue(mockElement);
            
            renderer.updateHUDElement('current-score', 1000);
            
            expect(mockElement.textContent).toBe('1000');
        });
    });

    describe('rendering methods', () => {
        test('should render complete frame without errors', () => {
            const gameState = {
                entities: [
                    {
                        type: 'bird',
                        birdType: 'red',
                        body: { position: { x: 100, y: 100 } },
                        destroyed: false
                    },
                    {
                        type: 'block',
                        material: 'wood',
                        body: { position: { x: 200, y: 200 }, angle: 0 },
                        destroyed: false
                    },
                    {
                        type: 'pig',
                        body: { position: { x: 300, y: 300 } },
                        destroyed: false
                    }
                ],
                slingshot: {
                    aiming: true,
                    birdPosition: { x: 100, y: 500 },
                    trajectory: [
                        { x: 100, y: 500 },
                        { x: 150, y: 450 },
                        { x: 200, y: 400 }
                    ]
                },
                score: 1000,
                level: 1,
                birdsRemaining: 2
            };
            
            // Should not throw any errors
            expect(() => {
                renderer.render(gameState, 0.016);
            }).not.toThrow();
        });

        test('should handle empty game state gracefully', () => {
            const emptyState = {};
            
            expect(() => {
                renderer.render(emptyState);
            }).not.toThrow();
        });

        test('should filter destroyed entities', () => {
            const gameState = {
                entities: [
                    {
                        type: 'bird',
                        birdType: 'red',
                        body: { position: { x: 100, y: 100 } },
                        destroyed: true // This should be filtered out
                    },
                    {
                        type: 'pig',
                        body: { position: { x: 300, y: 300 } },
                        destroyed: false
                    }
                ]
            };
            
            // Mock the drawing methods to track calls
            const drawBirdSpy = jest.spyOn(renderer, 'drawBird');
            const drawPigSpy = jest.spyOn(renderer, 'drawPig');
            
            renderer.render(gameState);
            
            expect(drawBirdSpy).not.toHaveBeenCalled(); // Destroyed bird should not be drawn
            expect(drawPigSpy).toHaveBeenCalledTimes(1); // Non-destroyed pig should be drawn
        });
    });

    describe('particle integration', () => {
        test('should create explosion effects', () => {
            const position = { x: 200, y: 300 };
            
            renderer.createExplosion(position, 0.8, '#ff0000');
            
            expect(renderer.particleSystem.getParticleCount()).toBeGreaterThan(0);
        });

        test('should create debris effects', () => {
            const position = { x: 400, y: 500 };
            const size = { width: 60, height: 30 };
            
            renderer.createDebris('stone', position, size);
            
            expect(renderer.particleSystem.getParticleCount()).toBeGreaterThan(0);
        });
    });

    describe('performance', () => {
        test('should render efficiently with many entities', () => {
            // Create game state with many entities
            const entities = [];
            for (let i = 0; i < 50; i++) {
                entities.push({
                    type: 'block',
                    material: 'wood',
                    body: { position: { x: i * 10, y: 400 }, angle: 0 },
                    destroyed: false
                });
            }
            
            const gameState = { entities };
            
            const startTime = performance.now();
            
            // Render multiple frames
            for (let i = 0; i < 60; i++) {
                renderer.render(gameState, 0.016);
            }
            
            const endTime = performance.now();
            const duration = endTime - startTime;
            
            // Should maintain 60 FPS (less than 1000ms for 60 frames)
            expect(duration).toBeLessThan(1000);
        });
    });
});

// Simple test runner for browser environment
if (typeof window !== 'undefined') {
    window.runUITests = () => {
        console.log('Running UI Tests...');
        
        const tests = [
            () => {
                const particleSystem = new ParticleSystem();
                particleSystem.createExplosion({ x: 100, y: 100 }, 0.5);
                console.assert(particleSystem.getParticleCount() > 0, 'Particle creation test failed');
                console.log('✓ Particle creation test passed');
            },
            
            () => {
                const renderer = new Renderer(mockCanvas);
                console.assert(renderer.baseWidth === 800, 'Renderer initialization test failed');
                console.assert(renderer.baseHeight === 600, 'Renderer initialization test failed');
                console.log('✓ Renderer initialization test passed');
            },
            
            () => {
                const renderer = new Renderer(mockCanvas);
                const worldCoords = renderer.screenToWorld(100, 100);
                console.assert(typeof worldCoords.x === 'number', 'Coordinate conversion test failed');
                console.assert(typeof worldCoords.y === 'number', 'Coordinate conversion test failed');
                console.log('✓ Coordinate conversion test passed');
            }
        ];
        
        tests.forEach((test, index) => {
            try {
                test();
            } catch (error) {
                console.error(`UI Test ${index + 1} failed:`, error);
            }
        });
        
        console.log('UI tests completed!');
    };
}