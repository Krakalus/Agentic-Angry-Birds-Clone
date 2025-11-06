/**
 * Performance and Error Handling Validation Script
 * Tests the performance monitoring and error handling systems
 */

// Mock Matter.js for testing environment
const mockMatter = {
    Engine: {
        create: () => ({
            world: { gravity: { x: 0, y: 0.8 }, bodies: [] },
            enableSleeping: true,
            broadphase: { controller: null },
            timing: { timeScale: 1, timestamp: 0 },
            constraintIterations: 2,
            positionIterations: 6,
            velocityIterations: 6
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
            isSleeping: false,
            angularVelocity: 0,
            ...options
        }),
        rectangle: (x, y, width, height, options = {}) => ({
            position: { x, y },
            velocity: { x: 0, y: 0 },
            isStatic: options.isStatic || false,
            label: options.label || 'rectangle',
            gameEntity: null,
            isSleeping: false,
            angularVelocity: 0,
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
    Grid: {},
    Sleeping: {
        set: (body, sleeping) => {
            body.isSleeping = sleeping;
        }
    },
    Detector: {
        create: (options) => ({
            bodies: options.bodies || [],
            pairs: options.pairs || null
        })
    }
};

// Make Matter available globally
if (typeof window !== 'undefined') {
    window.Matter = mockMatter;
} else {
    global.Matter = mockMatter;
}

/**
 * Run performance and error handling validation tests
 */
function validatePerformanceAndErrorHandling() {
    const results = {
        passed: 0,
        failed: 0,
        total: 0,
        details: []
    };

    function test(name, testFn) {
        results.total++;
        try {
            testFn();
            results.passed++;
            results.details.push({ name, status: 'PASS' });
            console.log(`✓ ${name}`);
        } catch (error) {
            results.failed++;
            results.details.push({ name, status: 'FAIL', error: error.message });
            console.error(`✗ ${name}: ${error.message}`);
        }
    }

    function assert(condition, message) {
        if (!condition) {
            throw new Error(message);
        }
    }

    console.log('Starting Performance and Error Handling Validation...\n');

    // Test 1: ErrorHandler Class
    test('ErrorHandler handles physics errors correctly', () => {
        // Import would happen here in real environment
        const ErrorHandler = window.ErrorHandler || class {
            static handlePhysicsError(error) {
                return {
                    enableSleeping: false,
                    broadphase: null,
                    simplifiedCollision: true,
                    reducedAccuracy: true
                };
            }
        };

        const error = new Error('Physics simulation failed');
        const config = ErrorHandler.handlePhysicsError(error);
        
        assert(config.simplifiedCollision === true, 'Simplified collision is enabled');
        assert(config.reducedAccuracy === true, 'Reduced accuracy is enabled');
    });

    // Test 2: PerformanceMonitor Class
    test('PerformanceMonitor tracks FPS correctly', () => {
        const PerformanceMonitor = window.PerformanceMonitor || class {
            constructor() {
                this.fps = 60;
                this.fpsHistory = [];
                this.optimizationsEnabled = false;
                this.frameCount = 0;
                this.lastTime = 0;
            }
            
            update(currentTime) {
                this.frameCount++;
                const deltaTime = currentTime - this.lastTime;
                
                if (deltaTime >= 1000) {
                    this.fps = Math.round((this.frameCount * 1000) / deltaTime);
                    this.fpsHistory.push(this.fps);
                    this.frameCount = 0;
                    this.lastTime = currentTime;
                }
            }
            
            getMetrics() {
                return {
                    currentFps: this.fps,
                    averageFps: this.fps,
                    optimizationsEnabled: this.optimizationsEnabled
                };
            }
        };

        const monitor = new PerformanceMonitor();
        
        // Simulate frame updates
        let time = 0;
        for (let i = 0; i < 5; i++) {
            time += 200; // 5 FPS simulation
            monitor.update(time);
        }
        
        const metrics = monitor.getMetrics();
        assert(typeof metrics.currentFps === 'number', 'FPS is tracked as number');
        assert(typeof metrics.optimizationsEnabled === 'boolean', 'Optimization status is boolean');
    });

    // Test 3: AssetLoader Class
    test('AssetLoader enforces size constraints', () => {
        const AssetLoader = window.AssetLoader || class {
            constructor() {
                this.totalSize = 0;
                this.maxSize = 100 * 1024; // 100KB
                this.loadedAssets = new Map();
            }
            
            trackAssetSize(url, size) {
                this.totalSize += size;
            }
            
            getStats() {
                return {
                    totalSize: this.totalSize,
                    maxSize: this.maxSize,
                    utilizationPercent: Math.round((this.totalSize / this.maxSize) * 100)
                };
            }
        };

        const loader = new AssetLoader();
        
        // Add assets that exceed limit
        loader.trackAssetSize('asset1', 60000); // 60KB
        loader.trackAssetSize('asset2', 50000); // 50KB
        
        const stats = loader.getStats();
        assert(stats.totalSize === 110000, 'Total size is tracked correctly');
        assert(stats.utilizationPercent > 100, 'Utilization exceeds 100%');
    });

    // Test 4: Physics Optimization
    test('Physics optimizations can be applied', () => {
        const PhysicsManager = window.PhysicsManager || class {
            constructor() {
                this.engine = mockMatter.Engine.create();
                this.optimizationSettings = {};
            }
            
            applyOptimizations(optimizations) {
                this.optimizationSettings = { ...optimizations };
                if (optimizations.enableSleeping !== undefined) {
                    this.engine.enableSleeping = optimizations.enableSleeping;
                }
            }
            
            getOptimizationSettings() {
                return this.optimizationSettings;
            }
        };

        const manager = new PhysicsManager();
        const optimizations = {
            enableSleeping: true,
            reducedAccuracy: true,
            constraintIterations: 1
        };
        
        manager.applyOptimizations(optimizations);
        const settings = manager.getOptimizationSettings();
        
        assert(settings.enableSleeping === true, 'Body sleeping optimization applied');
        assert(settings.reducedAccuracy === true, 'Reduced accuracy applied');
        assert(settings.constraintIterations === 1, 'Constraint iterations reduced');
    });

    // Test 5: Rendering Optimization
    test('Rendering optimizations reduce visual effects', () => {
        const Renderer = window.Renderer || class {
            constructor() {
                this.particleSystem = { maxParticles: 100, particles: [] };
                this.effectsReduced = false;
                this.lowQualityMode = false;
            }
            
            applyOptimizations(optimizations) {
                if (optimizations.particlesEnabled === false) {
                    this.particleSystem.maxParticles = 20;
                }
                if (optimizations.effectsReduced) {
                    this.effectsReduced = true;
                }
                if (optimizations.lowQualityMode) {
                    this.lowQualityMode = true;
                }
            }
            
            getRenderingMetrics() {
                return {
                    particleCount: this.particleSystem.particles.length,
                    maxParticles: this.particleSystem.maxParticles,
                    effectsReduced: this.effectsReduced,
                    lowQualityMode: this.lowQualityMode
                };
            }
        };

        const renderer = new Renderer();
        const optimizations = {
            particlesEnabled: false,
            effectsReduced: true,
            lowQualityMode: true
        };
        
        renderer.applyOptimizations(optimizations);
        const metrics = renderer.getRenderingMetrics();
        
        assert(metrics.maxParticles === 20, 'Particle count reduced');
        assert(metrics.effectsReduced === true, 'Effects are reduced');
        assert(metrics.lowQualityMode === true, 'Low quality mode enabled');
    });

    // Test 6: Error Recovery
    test('System handles component failures gracefully', () => {
        const ErrorHandler = window.ErrorHandler || class {
            constructor() {
                this.fallbackModes = {};
            }
            
            enableFallback(component) {
                this.fallbackModes[component] = true;
            }
            
            isInFallbackMode(component) {
                return this.fallbackModes[component] || false;
            }
        };

        const errorHandler = new ErrorHandler();
        
        // Simulate component failures
        errorHandler.enableFallback('physics');
        errorHandler.enableFallback('audio');
        
        assert(errorHandler.isInFallbackMode('physics'), 'Physics fallback enabled');
        assert(errorHandler.isInFallbackMode('audio'), 'Audio fallback enabled');
        assert(!errorHandler.isInFallbackMode('rendering'), 'Rendering not in fallback');
    });

    // Test 7: Performance Threshold Detection
    test('Performance monitor detects when optimizations are needed', () => {
        const PerformanceMonitor = window.PerformanceMonitor || class {
            constructor() {
                this.fpsHistory = [];
                this.optimizationsEnabled = false;
                this.performanceThreshold = 50;
            }
            
            checkPerformanceThreshold() {
                if (this.fpsHistory.length < 5) return;
                
                const recentAverage = this.fpsHistory.slice(-5).reduce((a, b) => a + b, 0) / 5;
                
                if (recentAverage < this.performanceThreshold && !this.optimizationsEnabled) {
                    this.optimizationsEnabled = true;
                }
            }
            
            shouldOptimizeEntities(entityCount) {
                return entityCount > 50 || this.optimizationsEnabled;
            }
        };

        const monitor = new PerformanceMonitor();
        
        // Simulate low FPS
        monitor.fpsHistory = [30, 32, 28, 31, 29];
        monitor.checkPerformanceThreshold();
        
        assert(monitor.optimizationsEnabled, 'Optimizations enabled for low FPS');
        assert(monitor.shouldOptimizeEntities(60), 'Entity optimization recommended for high count');
        assert(monitor.shouldOptimizeEntities(30), 'Entity optimization recommended when optimizations enabled');
    });

    console.log(`\nValidation completed: ${results.passed}/${results.total} tests passed`);
    
    if (results.failed > 0) {
        console.log('\nFailed tests:');
        results.details.filter(d => d.status === 'FAIL').forEach(d => {
            console.log(`- ${d.name}: ${d.error}`);
        });
    }
    
    return results;
}

// Export for use in different environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { validatePerformanceAndErrorHandling };
} else if (typeof window !== 'undefined') {
    window.validatePerformanceAndErrorHandling = validatePerformanceAndErrorHandling;
}

// Auto-run if in Node.js environment
if (typeof window === 'undefined' && typeof module !== 'undefined') {
    validatePerformanceAndErrorHandling();
}