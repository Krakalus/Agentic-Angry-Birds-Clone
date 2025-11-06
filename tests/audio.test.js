/**
 * Audio System Tests
 * Tests Web Audio API integration, sound effects, and haptic feedback
 */

/**
 * Mock Web Audio API for testing
 */
class MockAudioContext {
    constructor() {
        this.state = 'suspended';
        this.currentTime = 0;
        this.destination = {
            connect: () => {}
        };
        this.oscillators = [];
        this.gainNodes = [];
    }

    createOscillator() {
        const oscillator = {
            type: 'sine',
            frequency: {
                setValueAtTime: (value, time) => {
                    oscillator._frequency = value;
                    oscillator._frequencyTime = time;
                }
            },
            connect: (node) => {
                oscillator._connectedTo = node;
            },
            start: (time) => {
                oscillator._startTime = time;
            },
            stop: (time) => {
                oscillator._stopTime = time;
            },
            _frequency: 440,
            _frequencyTime: 0,
            _startTime: 0,
            _stopTime: 0,
            _connectedTo: null
        };
        
        this.oscillators.push(oscillator);
        return oscillator;
    }

    createGain() {
        const gainNode = {
            gain: {
                setValueAtTime: (value, time) => {
                    gainNode._gainValue = value;
                    gainNode._gainTime = time;
                },
                exponentialRampToValueAtTime: (value, time) => {
                    gainNode._rampValue = value;
                    gainNode._rampTime = time;
                }
            },
            connect: (node) => {
                gainNode._connectedTo = node;
            },
            _gainValue: 1,
            _gainTime: 0,
            _rampValue: 0,
            _rampTime: 0,
            _connectedTo: null
        };
        
        this.gainNodes.push(gainNode);
        return gainNode;
    }

    async resume() {
        this.state = 'running';
        return Promise.resolve();
    }

    async close() {
        this.state = 'closed';
        return Promise.resolve();
    }
}

/**
 * Mock navigator.vibrate for haptic feedback testing
 */
function setupMockVibrate() {
    global.navigator = global.navigator || {};
    global.navigator.vibrate = function(pattern) {
        global.navigator._lastVibrationPattern = pattern;
        return true;
    };
}

/**
 * Mock window.AudioContext
 */
function setupMockAudioContext() {
    global.window = global.window || {};
    global.window.AudioContext = MockAudioContext;
    global.window.webkitAudioContext = MockAudioContext;
}

/**
 * Test helper to wait for async operations
 */
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Run all audio system tests
 */
async function runAudioTests() {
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
    setupMockAudioContext();
    setupMockVibrate();

    // Import audio classes
    const { AudioManager } = await import('../js/audio.js');

    console.log('Starting Audio System Tests...\n');

    // Test 1: AudioManager Initialization
    await test('AudioManager initializes correctly', async () => {
        const audioManager = new AudioManager();
        await wait(100); // Allow initialization
        
        const status = audioManager.getStatus();
        assert(status.hasAudioContext, 'Audio context is created');
        assert(status.isInitialized, 'Audio manager is initialized');
        assert(status.masterVolume === 0.7, 'Default master volume is set');
    });

    // Test 2: Web Audio API Fallback
    await test('Graceful fallback when Web Audio API is unavailable', async () => {
        // Temporarily remove AudioContext
        const originalAudioContext = global.window.AudioContext;
        const originalWebkitAudioContext = global.window.webkitAudioContext;
        
        delete global.window.AudioContext;
        delete global.window.webkitAudioContext;
        
        const audioManager = new AudioManager();
        await wait(100);
        
        const status = audioManager.getStatus();
        assert(!status.isEnabled, 'Audio is disabled when API unavailable');
        assert(!status.hasAudioContext, 'No audio context when API unavailable');
        
        // Restore AudioContext
        global.window.AudioContext = originalAudioContext;
        global.window.webkitAudioContext = originalWebkitAudioContext;
    });

    // Test 3: Sound Effect Configuration
    await test('Sound effect configurations are correct', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        // Test that sound configs exist
        assert(audioManager.soundConfigs.launch, 'Launch sound config exists');
        assert(audioManager.soundConfigs.collision, 'Collision sound config exists');
        assert(audioManager.soundConfigs.pigDestroy, 'Pig destroy sound config exists');
        assert(audioManager.soundConfigs.blockDestroy, 'Block destroy sound config exists');
        
        // Test config properties
        const launchConfig = audioManager.soundConfigs.launch;
        assert(typeof launchConfig.frequency === 'number', 'Launch frequency is number');
        assert(typeof launchConfig.duration === 'number', 'Launch duration is number');
        assert(typeof launchConfig.volume === 'number', 'Launch volume is number');
        assert(launchConfig.volume >= 0 && launchConfig.volume <= 1, 'Launch volume in valid range');
    });

    // Test 4: Sound Effect Playback
    await test('Sound effects play correctly', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        // Resume audio context
        await audioManager.resumeAudioContext();
        
        // Play launch sound
        audioManager.playLaunchSound();
        
        // Check that oscillator was created
        const context = audioManager.audioContext;
        assert(context.oscillators.length > 0, 'Oscillator created for sound playback');
        
        const oscillator = context.oscillators[0];
        assert(oscillator._frequency === 220, 'Launch sound has correct frequency');
        assert(oscillator._connectedTo !== null, 'Oscillator is connected to gain node');
    });

    // Test 5: Volume Control
    await test('Volume control works correctly', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        // Test volume setting
        audioManager.setVolume(0.5);
        assert(audioManager.masterVolume === 0.5, 'Master volume updates correctly');
        
        // Test volume bounds
        audioManager.setVolume(-0.1);
        assert(audioManager.masterVolume === 0, 'Volume clamped to minimum');
        
        audioManager.setVolume(1.5);
        assert(audioManager.masterVolume === 1, 'Volume clamped to maximum');
    });

    // Test 6: Audio Enable/Disable
    await test('Audio enable/disable functionality works', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        const initialStatus = audioManager.getStatus();
        assert(initialStatus.isEnabled, 'Audio initially enabled');
        
        // Disable audio
        audioManager.setEnabled(false);
        assert(!audioManager.getStatus().isEnabled, 'Audio disabled correctly');
        
        // Enable audio
        audioManager.setEnabled(true);
        assert(audioManager.getStatus().isEnabled, 'Audio enabled correctly');
    });

    // Test 7: Haptic Feedback
    await test('Haptic feedback works on supported devices', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        // Test light haptic feedback
        audioManager.triggerHapticFeedback('light');
        assert(global.navigator._lastVibrationPattern.length === 1, 'Light haptic pattern applied');
        assert(global.navigator._lastVibrationPattern[0] === 50, 'Light haptic duration correct');
        
        // Test launch haptic feedback
        audioManager.triggerHapticFeedback('launch');
        assert(global.navigator._lastVibrationPattern.length === 3, 'Launch haptic pattern applied');
        assert(global.navigator._lastVibrationPattern[0] === 50, 'Launch haptic first pulse correct');
        assert(global.navigator._lastVibrationPattern[2] === 100, 'Launch haptic last pulse correct');
    });

    // Test 8: Haptic Feedback Fallback
    await test('Haptic feedback fails gracefully on unsupported devices', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        // Remove vibrate support
        const originalVibrate = global.navigator.vibrate;
        delete global.navigator.vibrate;
        
        // Should not throw error
        audioManager.triggerHapticFeedback('light');
        
        // Restore vibrate
        global.navigator.vibrate = originalVibrate;
    });

    // Test 9: Collision Sound Intensity
    await test('Collision sound intensity scaling works', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        await audioManager.resumeAudioContext();
        
        // Play collision with low intensity
        audioManager.playCollisionSound(0.3);
        
        const context = audioManager.audioContext;
        const oscillator = context.oscillators[context.oscillators.length - 1];
        const expectedFreq = 150 * (0.5 + 0.3 * 0.5); // Base frequency * intensity scaling
        
        assert(Math.abs(oscillator._frequency - expectedFreq) < 1, 'Collision frequency scales with intensity');
    });

    // Test 10: Block Material Sound Variation
    await test('Block destruction sounds vary by material', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        await audioManager.resumeAudioContext();
        
        // Clear previous oscillators
        audioManager.audioContext.oscillators = [];
        
        // Play wood block sound
        audioManager.playBlockDestroySound('wood');
        const woodOscillator = audioManager.audioContext.oscillators[0];
        
        // Play ice block sound
        audioManager.playBlockDestroySound('ice');
        const iceOscillator = audioManager.audioContext.oscillators[1];
        
        assert(woodOscillator._frequency === 180, 'Wood block has correct frequency');
        assert(iceOscillator._frequency === 220, 'Ice block has correct frequency');
        assert(woodOscillator._frequency !== iceOscillator._frequency, 'Different materials have different frequencies');
    });

    // Test 11: Audio Context State Management
    await test('Audio context state is managed correctly', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        const status = audioManager.getStatus();
        assert(status.contextState === 'suspended', 'Audio context starts suspended');
        
        // Resume context
        await audioManager.resumeAudioContext();
        assert(audioManager.audioContext.state === 'running', 'Audio context resumes correctly');
    });

    // Test 12: Sound Effect Synchronization with Game Events
    await test('Sound effects synchronize with game events', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        await audioManager.resumeAudioContext();
        
        // Clear oscillators
        audioManager.audioContext.oscillators = [];
        
        // Simulate rapid game events
        audioManager.playLaunchSound();
        audioManager.playCollisionSound(0.8);
        audioManager.playPigDestroySound();
        
        const context = audioManager.audioContext;
        assert(context.oscillators.length === 3, 'Multiple sounds can play simultaneously');
        
        // Check that each sound has correct configuration
        const launchOsc = context.oscillators[0];
        const collisionOsc = context.oscillators[1];
        const pigOsc = context.oscillators[2];
        
        assert(launchOsc._frequency === 220, 'Launch sound frequency correct');
        assert(collisionOsc._frequency === 150 * (0.5 + 0.8 * 0.5), 'Collision sound intensity applied');
        assert(pigOsc._frequency === 300, 'Pig destroy sound frequency correct');
    });

    // Test 13: Audio Resource Cleanup
    await test('Audio resources are cleaned up properly', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        const initialContext = audioManager.audioContext;
        assert(initialContext !== null, 'Audio context exists before cleanup');
        
        // Destroy audio manager
        audioManager.destroy();
        
        assert(audioManager.audioContext === null, 'Audio context cleared after destroy');
        assert(!audioManager.isInitialized, 'Initialization flag cleared');
        assert(initialContext.state === 'closed', 'Audio context closed properly');
    });

    // Test 14: Performance Under Load
    await test('Audio system performs well under load', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        await audioManager.resumeAudioContext();
        
        const startTime = performance.now();
        
        // Play many sounds rapidly
        for (let i = 0; i < 50; i++) {
            audioManager.playCollisionSound(Math.random());
        }
        
        const endTime = performance.now();
        const duration = endTime - startTime;
        
        assert(duration < 100, 'Audio system handles rapid sound generation efficiently');
        assert(audioManager.audioContext.oscillators.length === 50, 'All sounds were created');
    });

    // Test 15: Integration with Game Events
    await test('Audio integrates correctly with game event system', async () => {
        const audioManager = new AudioManager();
        await wait(100);
        
        await audioManager.resumeAudioContext();
        
        // Clear oscillators
        audioManager.audioContext.oscillators = [];
        
        // Simulate complete game sequence
        audioManager.playLaunchSound(); // Bird launch
        await wait(10);
        audioManager.playCollisionSound(0.7); // Impact
        await wait(10);
        audioManager.playBlockDestroySound('wood'); // Block destruction
        await wait(10);
        audioManager.playPigDestroySound(); // Pig destruction
        await wait(10);
        audioManager.playLevelCompleteSound(); // Level complete
        
        const context = audioManager.audioContext;
        assert(context.oscillators.length === 5, 'All game event sounds played');
        
        // Verify sequence timing
        const oscillators = context.oscillators;
        assert(oscillators[0]._startTime <= oscillators[1]._startTime, 'Sounds played in sequence');
        assert(oscillators[1]._startTime <= oscillators[2]._startTime, 'Sound timing maintained');
    });

    return results;
}

// Export for use in test runner
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { runAudioTests };
} else if (typeof window !== 'undefined') {
    window.runAudioTests = runAudioTests;
}