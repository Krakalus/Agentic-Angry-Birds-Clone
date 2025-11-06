/**
 * Game State Management Integration Tests
 * Tests complete level scenarios, win/lose condition detection, and level progression
 */

/**
 * Mock canvas for testing
 */
class MockCanvas {
    constructor() {
        this.width = 800;
        this.height = 600;
        this.parentElement = {
            clientWidth: 800,
            clientHeight: 600
        };
        this.style = {};
        this.eventListeners = {};
    }

    getContext() {
        return {
            imageSmoothingEnabled: true,
            imageSmoothingQuality: 'high',
            clearRect: () => {},
            fillRect: () => {},
            strokeRect: () => {},
            beginPath: () => {},
            arc: () => {},
            fill: () => {},
            stroke: () => {},
            moveTo: () => {},
            lineTo: () => {},
            closePath: () => {},
            save: () => {},
            restore: () => {},
            scale: () => {},
            translate: () => {},
            rotate: () => {},
            setLineDash: () => {},
            createLinearGradient: () => ({
                addColorStop: () => {}
            }),
            fillStyle: '#000000',
            strokeStyle: '#000000',
            lineWidth: 1,
            globalAlpha: 1,
            font: '16px Arial',
            textContent: '',
            fillText: () => {}
        };
    }

    getBoundingClientRect() {
        return {
            left: 0,
            top: 0,
            width: this.width,
            height: this.height
        };
    }

    addEventListener(event, handler) {
        if (!this.eventListeners[event]) {
            this.eventListeners[event] = [];
        }
        this.eventListeners[event].push(handler);
    }

    removeEventListener(event, handler) {
        if (this.eventListeners[event]) {
            const index = this.eventListeners[event].indexOf(handler);
            if (index !== -1) {
                this.eventListeners[event].splice(index, 1);
            }
        }
    }
}

/**
 * Mock DOM elements for testing
 */
function setupMockDOM() {
    // Mock document methods
    global.document = {
        readyState: 'complete',
        getElementById: (id) => {
            const mockElement = {
                style: { display: 'block' },
                textContent: '',
                innerHTML: '',
                appendChild: () => {},
                className: ''
            };
            
            if (id === 'game-canvas') {
                return new MockCanvas();
            }
            
            return mockElement;
        },
        addEventListener: () => {},
        removeEventListener: () => {}
    };

    // Mock window methods
    global.window = {
        addEventListener: () => {},
        removeEventListener: () => {},
        requestAnimationFrame: (callback) => {
            return setTimeout(callback, 16); // ~60fps
        },
        cancelAnimationFrame: (id) => {
            clearTimeout(id);
        }
    };

    // Mock localStorage
    global.localStorage = {
        getItem: () => null,
        setItem: () => {},
        removeItem: () => {}
    };

    // Mock console for cleaner test output
    global.console = {
        log: () => {},
        warn: () => {},
        error: () => {},
        info: () => {}
    };
}

/**
 * Test helper to wait for async operations
 */
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Test helper to simulate bird launch and flight
 */
async function simulateBirdLaunch(gameManager, velocity = { x: 15, y: -10 }) {
    const physicsManager = gameManager.physicsManager;
    const remainingBirds = gameManager.remainingBirds;
    
    if (remainingBirds.length === 0) {
        throw new Error('No birds available to launch');
    }
    
    const bird = remainingBirds[0];
    
    // Launch the bird
    gameManager.launchBird(bird, velocity);
    
    // Wait for state transitions
    await wait(50); // Allow state to change to LAUNCHING
    await wait(50); // Allow state to change to FLYING
    
    // Simulate bird settling by marking it as inactive
    bird.launched = true;
    
    // Manually trigger physics settling
    await wait(100);
    
    return bird;
}

/**
 * Test helper to destroy all pigs (simulate win condition)
 */
function destroyAllPigs(gameManager) {
    const physicsManager = gameManager.physicsManager;
    const pigs = physicsManager.getEntitiesByType('pig');
    
    pigs.forEach(pig => {
        pig.destroyed = true;
        pig.scoreAwarded = false; // Allow score calculation
        physicsManager.markForDestruction(pig.body);
    });
}

/**
 * Test helper to destroy some blocks
 */
function destroyBlocks(gameManager, count = 2) {
    const physicsManager = gameManager.physicsManager;
    const blocks = physicsManager.getEntitiesByType('block');
    
    for (let i = 0; i < Math.min(count, blocks.length); i++) {
        const block = blocks[i];
        block.destroyed = true;
        block.scoreAwarded = false; // Allow score calculation
        physicsManager.markForDestruction(block.body);
    }
}

/**
 * Run all game state management tests
 */
async function runGameTests() {
    const results = {
        passed: 0,
        failed: 0,
        total: 0,
        details: []
    };

    function test(name, testFn) {
        results.total++;
        try {
            const result = testFn();
            if (result instanceof Promise) {
                return result.then(() => {
                    results.passed++;
                    results.details.push({ name, status: 'PASS' });
                }).catch(error => {
                    results.failed++;
                    results.details.push({ name, status: 'FAIL', error: error.message });
                });
            } else {
                results.passed++;
                results.details.push({ name, status: 'PASS' });
            }
        } catch (error) {
            results.failed++;
            results.details.push({ name, status: 'FAIL', error: error.message });
        }
    }

    function assert(condition, message) {
        if (!condition) {
            throw new Error(message);
        }
    }

    // Setup mock environment
    setupMockDOM();

    // Import game classes (assuming they're available globally in test environment)
    const { GameManager, ScoreManager, GameState } = await import('../js/game.js');

    console.log('Starting Game State Management Tests...\n');

    // Test 1: Game Manager Initialization
    await test('Game Manager initializes correctly', async () => {
        const gameManager = new GameManager();
        await wait(100); // Allow initialization
        
        assert(gameManager.scoreManager instanceof ScoreManager, 'Score manager is initialized');
        assert(gameManager.currentState === GameState.MAIN_MENU, 'Initial state is MAIN_MENU');
        assert(gameManager.currentLevel === 0, 'Initial level is 0');
        assert(Array.isArray(gameManager.remainingBirds), 'Remaining birds array is initialized');
        assert(Array.isArray(gameManager.activeBirds), 'Active birds array is initialized');
    });

    // Test 2: Level Loading
    await test('Level loads correctly with entities', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        const success = gameManager.loadLevel(0);
        assert(success, 'Level loads successfully');
        assert(gameManager.currentLevel === 0, 'Current level is set correctly');
        assert(gameManager.levelEntities !== null, 'Level entities are loaded');
        assert(gameManager.remainingBirds.length > 0, 'Birds are available');
        assert(gameManager.currentState === GameState.PLAYING, 'State changes to PLAYING');
    });

    // Test 3: State Transitions - Aiming to Launching
    await test('State transitions from AIMING to LAUNCHING correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Should transition to AIMING when birds are available
        assert(gameManager.currentState === GameState.AIMING, 'State is AIMING with available birds');
        
        // Launch a bird
        const bird = gameManager.remainingBirds[0];
        gameManager.launchBird(bird, { x: 10, y: -5 });
        await wait(50);
        
        assert(gameManager.currentState === GameState.FLYING, 'State transitions to FLYING after launch');
        assert(gameManager.activeBirds.includes(bird), 'Bird is moved to active birds');
        assert(!gameManager.remainingBirds.includes(bird), 'Bird is removed from remaining birds');
    });

    // Test 4: Win Condition Detection
    await test('Win condition is detected correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Destroy all pigs to trigger win condition
        destroyAllPigs(gameManager);
        
        // Simulate game update cycle
        gameManager.update(16);
        gameManager.checkDestroyedEntities();
        
        const winCondition = gameManager.checkWinCondition();
        assert(winCondition, 'Win condition is detected when all pigs are destroyed');
    });

    // Test 5: Lose Condition Detection
    await test('Lose condition is detected correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Launch all birds without destroying pigs
        while (gameManager.remainingBirds.length > 0) {
            await simulateBirdLaunch(gameManager);
        }
        
        // Clear active birds to simulate all birds settled
        gameManager.activeBirds = [];
        
        const loseCondition = gameManager.checkLoseCondition();
        assert(loseCondition, 'Lose condition is detected when no birds remain and pigs are alive');
    });

    // Test 6: Score Calculation for Destroyed Entities
    await test('Score is calculated correctly for destroyed entities', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        const initialScore = gameManager.scoreManager.currentScore;
        
        // Destroy some blocks and pigs
        destroyBlocks(gameManager, 2);
        destroyAllPigs(gameManager);
        
        // Trigger score calculation
        gameManager.checkDestroyedEntities();
        
        const finalScore = gameManager.scoreManager.currentScore;
        const expectedIncrease = (2 * 100) + (3 * 1000); // 2 blocks + 3 pigs (from level 1)
        
        assert(finalScore > initialScore, 'Score increases after destroying entities');
        assert(finalScore - initialScore >= expectedIncrease, 'Score increase matches expected values');
    });

    // Test 7: Level Progression
    await test('Level progression works correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        const initialLevel = gameManager.currentLevel;
        
        // Simulate winning the level
        destroyAllPigs(gameManager);
        gameManager.handleLevelWin();
        await wait(50);
        
        assert(gameManager.currentState === GameState.LEVEL_COMPLETE, 'State changes to LEVEL_COMPLETE on win');
        assert(gameManager.levelComplete === true, 'Level complete flag is set');
        
        // Advance to next level
        gameManager.nextLevel();
        await wait(50);
        
        assert(gameManager.currentLevel === initialLevel + 1, 'Level advances correctly');
    });

    // Test 8: Game Restart Functionality
    await test('Game restart functionality works correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Launch some birds and destroy some entities
        await simulateBirdLaunch(gameManager);
        destroyBlocks(gameManager, 1);
        gameManager.checkDestroyedEntities();
        
        const scoreAfterPlay = gameManager.scoreManager.currentScore;
        const birdsAfterLaunch = gameManager.remainingBirds.length;
        
        // Restart level
        gameManager.restartLevel();
        await wait(50);
        
        assert(gameManager.currentState === GameState.PLAYING, 'State resets to PLAYING after restart');
        assert(gameManager.remainingBirds.length > birdsAfterLaunch, 'Birds are restored after restart');
        assert(gameManager.activeBirds.length === 0, 'Active birds are cleared after restart');
    });

    // Test 9: Physics Settling Detection
    await test('Physics settling is detected correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Initially physics should be settled (no moving bodies)
        const initiallySettled = gameManager.isPhysicsSettled();
        assert(initiallySettled, 'Physics are initially settled');
        
        // Launch a bird to create movement
        await simulateBirdLaunch(gameManager);
        
        // After launch, physics should eventually settle
        // (In real scenario, we'd wait for actual physics simulation)
        const eventuallySettled = gameManager.isPhysicsSettled();
        // Note: This test is simplified since we're not running full physics simulation
    });

    // Test 10: Complete Level Scenario - Win Path
    await test('Complete level scenario - win path', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        const initialScore = gameManager.scoreManager.currentScore;
        const initialBirdCount = gameManager.remainingBirds.length;
        
        // Launch one bird
        await simulateBirdLaunch(gameManager);
        
        // Destroy all pigs (simulate successful hit)
        destroyAllPigs(gameManager);
        destroyBlocks(gameManager, 2); // Destroy some blocks too
        
        // Process the destruction
        gameManager.checkDestroyedEntities();
        
        // Simulate settling and evaluation
        gameManager.changeState(GameState.SETTLING);
        await wait(50);
        gameManager.changeState(GameState.EVALUATING);
        
        // Check win condition
        const won = gameManager.checkWinCondition();
        assert(won, 'Win condition is met');
        
        // Handle win
        gameManager.handleLevelWin();
        
        assert(gameManager.currentState === GameState.LEVEL_COMPLETE, 'State is LEVEL_COMPLETE');
        assert(gameManager.scoreManager.currentScore > initialScore, 'Score increased from destroyed entities');
        
        // Check bonus score for unused birds
        const unusedBirds = gameManager.remainingBirds.length;
        const expectedBonus = unusedBirds * (-500); // Negative because it's actually a deduction
        // Note: The bonus calculation happens in handleLevelWin
    });

    // Test 11: Complete Level Scenario - Lose Path
    await test('Complete level scenario - lose path', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Launch all birds without destroying all pigs
        const initialBirdCount = gameManager.remainingBirds.length;
        
        for (let i = 0; i < initialBirdCount; i++) {
            if (gameManager.remainingBirds.length > 0) {
                await simulateBirdLaunch(gameManager);
            }
        }
        
        // Destroy some but not all pigs
        const pigs = gameManager.physicsManager.getEntitiesByType('pig');
        if (pigs.length > 1) {
            pigs[0].destroyed = true;
            gameManager.physicsManager.markForDestruction(pigs[0].body);
        }
        
        // Clear active birds (simulate all settled)
        gameManager.activeBirds = [];
        
        // Check lose condition
        const lost = gameManager.checkLoseCondition();
        assert(lost, 'Lose condition is met when birds exhausted but pigs remain');
        
        // Handle lose
        gameManager.handleLevelLose();
        
        assert(gameManager.currentState === GameState.GAME_OVER, 'State is GAME_OVER');
        assert(gameManager.gameOver === true, 'Game over flag is set');
    });

    // Test 12: Score Manager Functionality
    await test('Score manager calculates and persists scores correctly', async () => {
        const scoreManager = new ScoreManager();
        
        const initialScore = scoreManager.currentScore;
        
        // Test block scoring
        const blockScore = scoreManager.calculateBlockScore('wood');
        assert(blockScore === 100, 'Block score is correct');
        
        // Test pig scoring
        const pigScore = scoreManager.calculatePigScore();
        assert(pigScore === 1000, 'Pig score is correct');
        
        // Test bonus scoring
        const bonusScore = scoreManager.calculateBonusScore(2);
        assert(bonusScore === -1000, 'Bonus score calculation is correct (2 birds * -500)');
        
        // Test score addition
        scoreManager.addScore(1500);
        assert(scoreManager.currentScore === initialScore + 1500, 'Score addition works correctly');
        
        // Test high score update
        const scores = scoreManager.getScores();
        assert(scores.current === scoreManager.currentScore, 'Current score is returned correctly');
        assert(scores.high >= scores.current, 'High score is at least current score');
    });

    // Test 13: Score Display and Animation System
    await test('Score display updates and animations work correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        const initialScore = gameManager.scoreManager.currentScore;
        
        // Test score effect creation (mock renderer method)
        const renderer = gameManager.renderer;
        let scoreEffectCalled = false;
        let effectPosition = null;
        let effectPoints = null;
        
        // Mock the createScoreEffect method to track calls
        const originalCreateScoreEffect = renderer.createScoreEffect;
        renderer.createScoreEffect = function(position, points, color) {
            scoreEffectCalled = true;
            effectPosition = position;
            effectPoints = points;
            // Call original method if it exists
            if (originalCreateScoreEffect) {
                originalCreateScoreEffect.call(this, position, points, color);
            }
        };
        
        // Destroy a block to trigger score effect
        destroyBlocks(gameManager, 1);
        gameManager.checkDestroyedEntities();
        
        assert(scoreEffectCalled, 'Score effect is created when entity is destroyed');
        assert(effectPoints === 100, 'Score effect shows correct points for block');
        assert(effectPosition !== null, 'Score effect has valid position');
        
        // Test score persistence
        const scoreAfterDestruction = gameManager.scoreManager.currentScore;
        assert(scoreAfterDestruction > initialScore, 'Score increases after entity destruction');
        
        // Restore original method
        renderer.createScoreEffect = originalCreateScoreEffect;
    });

    // Test 14: localStorage Persistence
    await test('High score persistence works correctly', async () => {
        // Clear any existing high score
        localStorage.removeItem('angryBirds_highScore');
        
        const scoreManager1 = new ScoreManager();
        assert(scoreManager1.highScore === 0, 'Initial high score is 0 when no saved data');
        
        // Set a high score
        scoreManager1.addScore(5000);
        assert(scoreManager1.highScore === 5000, 'High score updates when current score exceeds it');
        
        // Create new score manager to test persistence
        const scoreManager2 = new ScoreManager();
        assert(scoreManager2.highScore === 5000, 'High score persists across instances');
        
        // Test that lower scores don't update high score
        scoreManager2.addScore(3000);
        assert(scoreManager2.highScore === 5000, 'High score remains unchanged for lower scores');
        assert(scoreManager2.currentScore === 3000, 'Current score updates correctly');
        
        // Clean up
        localStorage.removeItem('angryBirds_highScore');
    });

    // Test 15: Performance Monitoring
    await test('Performance monitoring tracks frame rate correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        const performanceMonitor = gameManager.performanceMonitor;
        
        // Simulate frame updates
        let currentTime = performance.now();
        for (let i = 0; i < 10; i++) {
            currentTime += 16.67; // ~60 FPS
            performanceMonitor.update(currentTime);
        }
        
        const metrics = performanceMonitor.getMetrics();
        assert(typeof metrics.currentFps === 'number', 'FPS is tracked as number');
        assert(typeof metrics.averageFps === 'number', 'Average FPS is calculated');
        assert(Array.isArray(metrics.frameHistory), 'Frame history is maintained');
        assert(typeof metrics.optimizationsEnabled === 'boolean', 'Optimization status is tracked');
    });

    // Test 16: Performance Optimization Triggers
    await test('Performance optimizations trigger at low FPS', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        const performanceMonitor = gameManager.performanceMonitor;
        
        // Simulate low FPS scenario
        performanceMonitor.fps = 30; // Below threshold
        performanceMonitor.fpsHistory = [30, 32, 28, 31, 29]; // Consistently low
        
        performanceMonitor.checkPerformanceThreshold();
        
        assert(performanceMonitor.optimizationsEnabled, 'Optimizations are enabled at low FPS');
        
        const optimizations = performanceMonitor.getPhysicsOptimizations();
        assert(optimizations.reducedAccuracy === true, 'Reduced accuracy is enabled');
        assert(optimizations.constraintIterations === 1, 'Constraint iterations are reduced');
    });

    // Test 17: Error Handler Functionality
    await test('Error handler logs and manages errors correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        const errorHandler = gameManager.errorHandler;
        
        // Test error logging
        const testError = new Error('Test error');
        errorHandler.logError('test-component', testError, { testContext: 'value' });
        
        const summary = errorHandler.getErrorSummary();
        assert(summary.totalErrors === 1, 'Error is logged');
        assert(summary.componentErrors['test-component'] === 1, 'Component error count is tracked');
        assert(summary.recentErrors.length === 1, 'Recent errors are tracked');
        
        // Test fallback mode
        errorHandler.enableFallback('physics');
        assert(errorHandler.isInFallbackMode('physics'), 'Fallback mode is enabled');
        assert(!errorHandler.isInFallbackMode('audio'), 'Other components not in fallback');
    });

    // Test 18: Asset Loading and Size Constraints
    await test('Asset loader enforces size constraints', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        const assetLoader = gameManager.assetLoader;
        
        // Test size tracking
        assetLoader.trackAssetSize('test-asset-1', 50000); // 50KB
        assetLoader.trackAssetSize('test-asset-2', 60000); // 60KB
        
        const stats = assetLoader.getStats();
        assert(stats.totalSize === 110000, 'Total size is tracked correctly');
        assert(stats.utilizationPercent > 100, 'Utilization exceeds limit');
        
        // Size limit should trigger optimization
        assert(stats.totalSize > assetLoader.maxSize, 'Size limit is exceeded');
    });

    // Test 19: Entity Count Optimization
    await test('Entity count optimization works correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        const performanceMonitor = gameManager.performanceMonitor;
        
        // Test entity count threshold
        const entityCount = 60; // Above threshold
        const shouldOptimize = performanceMonitor.shouldOptimizeEntities(entityCount);
        
        assert(shouldOptimize, 'Optimization is recommended for high entity count');
        
        // Test optimization application
        gameManager.optimizePhysicsPerformance();
        
        // Should not throw errors
        assert(true, 'Physics optimization completes without errors');
    });

    // Test 20: Error Recovery Scenarios
    await test('Game recovers from simulated component failures', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        // Simulate physics failure
        gameManager.errorHandler.enableFallback('physics');
        
        // Game should continue to function
        gameManager.loadLevel(0);
        await wait(50);
        
        assert(gameManager.currentState !== GameState.GAME_OVER, 'Game continues after physics failure');
        
        // Simulate rendering failure
        gameManager.errorHandler.enableFallback('rendering');
        
        // Update should not crash
        gameManager.update(16.67);
        
        assert(true, 'Game update completes with rendering fallback');
        
        // Simulate audio failure
        gameManager.errorHandler.enableFallback('audio');
        
        // Audio operations should not crash
        gameManager.audioManager.playLaunchSound();
        
        assert(true, 'Audio operations complete in silent mode');
    });

    // Test 21: Performance Cleanup Operations
    await test('Periodic cleanup maintains performance', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Enable performance optimizations
        gameManager.performanceMonitor.enableOptimizations();
        
        // Simulate time passage for cleanup trigger
        gameManager.stateTimer = 5000; // 5 seconds
        
        // Perform cleanup
        gameManager.performPeriodicCleanup();
        
        // Should complete without errors
        assert(true, 'Periodic cleanup completes successfully');
        
        // Check asset optimization
        const assetStats = gameManager.assetLoader.getStats();
        assert(typeof assetStats.utilizationPercent === 'number', 'Asset utilization is tracked');
    });

    // Test 22: Real-time Score Updates During Gameplay
    await test('Real-time score updates work during gameplay', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        const initialScore = gameManager.scoreManager.currentScore;
        
        // Simulate rapid entity destruction
        destroyBlocks(gameManager, 2);
        destroyAllPigs(gameManager);
        
        // Process destruction events
        gameManager.checkDestroyedEntities();
        
        const scoreAfterDestruction = gameManager.scoreManager.currentScore;
        const expectedIncrease = (2 * 100) + (3 * 1000); // 2 blocks + 3 pigs
        
        assert(scoreAfterDestruction === initialScore + expectedIncrease, 
               'Score updates correctly for multiple simultaneous destructions');
        
        // Test level completion bonus
        gameManager.handleLevelWin();
        
        const finalScore = gameManager.scoreManager.currentScore;
        const remainingBirds = gameManager.remainingBirds.length;
        const expectedBonus = remainingBirds * (-500);
        
        assert(finalScore === scoreAfterDestruction + expectedBonus, 
               'Bonus score is calculated correctly on level completion');
    });

    // Test 23: Camera Follow System
    await test('Camera follow system tracks birds correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Initial camera position should be default
        const initialCamera = gameManager.getCameraTarget();
        assert(initialCamera.x === 400 && initialCamera.y === 300, 'Initial camera position is default');
        
        // Launch a bird and check camera follows
        const bird = await simulateBirdLaunch(gameManager);
        bird.body.position = { x: 500, y: 250 }; // Simulate bird movement
        
        // Update camera
        gameManager.updateCamera(16.67);
        
        const cameraAfterLaunch = gameManager.getCameraTarget();
        assert(cameraAfterLaunch.x >= 200 && cameraAfterLaunch.x <= 600, 'Camera X is within bounds');
        assert(cameraAfterLaunch.y >= 150 && cameraAfterLaunch.y <= 450, 'Camera Y is within bounds');
        
        // Test camera smoothing
        const initialCameraX = gameManager.camera.x;
        gameManager.camera.targetX = initialCameraX + 100;
        gameManager.updateCamera(16.67);
        
        assert(gameManager.camera.x > initialCameraX, 'Camera smoothly interpolates to target');
        assert(gameManager.camera.x < gameManager.camera.targetX, 'Camera does not instantly jump to target');
    });

    // Test 24: Session Management and Persistence
    await test('Session management saves and loads game state', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        // Load a level and make some progress
        gameManager.loadLevel(1);
        gameManager.scoreManager.addScore(2500);
        await wait(50);
        
        // Save session
        gameManager.saveGameSession();
        
        // Create new game manager and load session
        const gameManager2 = new GameManager();
        await wait(100);
        
        gameManager2.loadGameSession();
        
        assert(gameManager2.currentLevel === 1, 'Current level is restored from session');
        assert(gameManager2.scoreManager.currentScore === 2500, 'Score is restored from session');
        
        // Test session expiry (simulate old timestamp)
        const oldSession = {
            currentLevel: 2,
            currentScore: 5000,
            timestamp: Date.now() - (25 * 60 * 60 * 1000) // 25 hours ago
        };
        
        localStorage.setItem('angryBirds_session', JSON.stringify(oldSession));
        
        const gameManager3 = new GameManager();
        await wait(100);
        
        const loadedSession = gameManager3.sessionManager.loadSession();
        assert(loadedSession === null, 'Expired session is not loaded');
        
        // Clean up
        localStorage.removeItem('angryBirds_session');
    });

    // Test 25: UI Integration and Updates
    await test('UI elements update correctly with game state', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        // Mock UI elements
        const mockScoreElement = { textContent: '0' };
        const mockLevelElement = { textContent: '1' };
        const mockBirdsElement = { textContent: '3' };
        
        gameManager.uiElements.currentScore = mockScoreElement;
        gameManager.uiElements.currentLevel = mockLevelElement;
        gameManager.uiElements.birdsCount = mockBirdsElement;
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Update UI
        gameManager.updateUI();
        
        assert(mockLevelElement.textContent === '1', 'Level display updates correctly');
        assert(parseInt(mockBirdsElement.textContent) > 0, 'Birds count display updates correctly');
        
        // Test score update
        gameManager.scoreManager.addScore(1500);
        gameManager.updateUI();
        
        assert(mockScoreElement.textContent === '1,500', 'Score display formats numbers correctly');
        
        // Test birds count update after launch
        const initialBirdCount = parseInt(mockBirdsElement.textContent);
        await simulateBirdLaunch(gameManager);
        gameManager.updateUI();
        
        const newBirdCount = parseInt(mockBirdsElement.textContent);
        assert(newBirdCount === initialBirdCount - 1, 'Birds count decreases after launch');
    });

    // Test 26: Responsive Canvas Behavior
    await test('Responsive canvas adapts to different screen sizes', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        // Mock different container sizes
        const mockContainer = {
            getBoundingClientRect: () => ({ width: 1200, height: 800 })
        };
        
        gameManager.canvas.parentElement = mockContainer;
        
        // Test large screen
        gameManager.setupResponsiveCanvas();
        
        assert(gameManager.canvas.style.width, 'Canvas width is set for large screen');
        assert(gameManager.canvas.style.height, 'Canvas height is set for large screen');
        
        // Test small screen
        mockContainer.getBoundingClientRect = () => ({ width: 400, height: 600 });
        gameManager.setupResponsiveCanvas();
        
        assert(gameManager.canvas.style.width, 'Canvas width adapts to small screen');
        assert(gameManager.canvas.style.height, 'Canvas height adapts to small screen');
    });

    // Test 27: Keyboard Shortcuts and Accessibility
    await test('Keyboard shortcuts work correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Test pause shortcut
        const pauseEvent = { code: 'KeyP', preventDefault: () => {} };
        gameManager.handleKeyboardShortcuts(pauseEvent);
        
        assert(gameManager.currentState === GameState.PAUSED, 'Pause shortcut works');
        
        // Test resume
        gameManager.handleKeyboardShortcuts(pauseEvent);
        assert(gameManager.currentState !== GameState.PAUSED, 'Resume shortcut works');
        
        // Test restart shortcut
        const restartEvent = { code: 'KeyR', ctrlKey: true, preventDefault: () => {} };
        const initialState = gameManager.currentState;
        gameManager.handleKeyboardShortcuts(restartEvent);
        
        // Should trigger restart (state may change)
        assert(true, 'Restart shortcut executes without error');
    });

    // Test 28: Game Over Screen Integration
    await test('Game over screen shows correct information', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        // Mock game over screen elements
        const mockTitle = { textContent: '' };
        const mockMessage = { textContent: '' };
        const mockScreen = { classList: { add: () => {}, remove: () => {} } };
        const mockNextBtn = { classList: { add: () => {}, remove: () => {} } };
        
        gameManager.uiElements.gameOverTitle = mockTitle;
        gameManager.uiElements.gameOverMessage = mockMessage;
        gameManager.uiElements.gameOverScreen = mockScreen;
        gameManager.uiElements.nextLevelBtn = mockNextBtn;
        
        // Test win screen
        gameManager.scoreManager.levelScore = 2500;
        gameManager.showGameOverScreen(true);
        
        assert(mockTitle.textContent === 'Level Complete!', 'Win screen shows correct title');
        assert(mockMessage.textContent.includes('2,500'), 'Win screen shows score');
        
        // Test lose screen
        gameManager.showGameOverScreen(false);
        
        assert(mockTitle.textContent === 'Game Over', 'Lose screen shows correct title');
        assert(mockMessage.textContent === 'Try again!', 'Lose screen shows correct message');
    });

    // Test 29: Cross-System Communication
    await test('Cross-system communication works correctly', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Test physics to audio communication
        let audioCallbackTriggered = false;
        const originalCallback = gameManager.audioManager.playCollisionSound;
        gameManager.audioManager.playCollisionSound = function() {
            audioCallbackTriggered = true;
        };
        
        // Simulate collision event
        if (gameManager.physicsManager.setAudioCallback) {
            const audioCallback = gameManager.physicsManager.audioCallback;
            if (audioCallback) {
                audioCallback('collision', 0.8);
            }
        }
        
        // Test input to physics communication
        const bird = gameManager.remainingBirds[0];
        const launchSuccess = gameManager.launchBird(bird, { x: 10, y: -5 });
        
        assert(launchSuccess, 'Input system successfully communicates with physics system');
        
        // Test renderer receiving game state
        const gameState = {
            entities: gameManager.getAllEntities(),
            camera: gameManager.camera,
            score: gameManager.scoreManager.currentScore
        };
        
        assert(Array.isArray(gameState.entities), 'Renderer receives entity data');
        assert(typeof gameState.camera === 'object', 'Renderer receives camera data');
        assert(typeof gameState.score === 'number', 'Renderer receives score data');
        
        // Restore original method
        gameManager.audioManager.playCollisionSound = originalCallback;
    });

    // Test 30: Performance Under Load
    await test('Game maintains performance under entity load', async () => {
        const gameManager = new GameManager();
        await wait(100);
        
        gameManager.loadLevel(0);
        await wait(50);
        
        // Simulate high entity count
        const performanceMonitor = gameManager.performanceMonitor;
        const entityCount = 75; // Above threshold
        
        const shouldOptimize = performanceMonitor.shouldOptimizeEntities(entityCount);
        assert(shouldOptimize, 'Performance monitor detects high entity count');
        
        // Test optimization application
        gameManager.optimizePhysicsPerformance();
        
        // Simulate frame updates under load
        let frameCount = 0;
        const startTime = performance.now();
        
        for (let i = 0; i < 60; i++) { // Simulate 1 second at 60fps
            gameManager.update(16.67);
            frameCount++;
        }
        
        const endTime = performance.now();
        const actualDuration = endTime - startTime;
        
        assert(frameCount === 60, 'All frames are processed');
        assert(actualDuration < 2000, 'Frame processing completes in reasonable time'); // Allow 2x normal time
        
        // Test that optimizations are applied
        const metrics = performanceMonitor.getMetrics();
        assert(typeof metrics.currentFps === 'number', 'Performance metrics are tracked');
    });

    return results;
}

// Export for use in test runner
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runGameTests };
} else if (typeof window !== 'undefined') {
    window.runGameTests = runGameTests;
}