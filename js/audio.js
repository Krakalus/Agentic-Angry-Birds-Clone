/**
 * Audio System Module - Web Audio API integration and sound effects
 * Handles sound effects, haptic feedback, and graceful fallback for unsupported devices
 */

/**
 * Audio manager class for handling all game audio
 */
class AudioManager {
    constructor() {
        this.audioContext = null;
        this.isEnabled = true;
        this.isInitialized = false;
        this.sounds = new Map();
        this.masterVolume = 0.7;
        this.hapticEnabled = true;
        
        // Sound effect configurations
        this.soundConfigs = {
            launch: {
                frequency: 220,
                duration: 0.3,
                type: 'sine',
                volume: 0.8
            },
            collision: {
                frequency: 150,
                duration: 0.2,
                type: 'square',
                volume: 0.6
            },
            pigDestroy: {
                frequency: 300,
                duration: 0.4,
                type: 'sawtooth',
                volume: 0.9
            },
            blockDestroy: {
                frequency: 180,
                duration: 0.25,
                type: 'triangle',
                volume: 0.5
            },
            levelComplete: {
                frequency: 440,
                duration: 0.6,
                type: 'sine',
                volume: 0.8
            },
            gameOver: {
                frequency: 110,
                duration: 0.8,
                type: 'sawtooth',
                volume: 0.7
            }
        };
        
        this.initialize();
    }

    /**
     * Initialize the audio system
     */
    async initialize() {
        try {
            // Check for Web Audio API support
            if (!window.AudioContext && !window.webkitAudioContext) {
                console.warn('Web Audio API not supported, audio disabled');
                this.isEnabled = false;
                return;
            }

            // Create audio context
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.audioContext = new AudioContextClass();
            
            // Handle audio context state
            if (this.audioContext.state === 'suspended') {
                // Audio context starts suspended in modern browsers
                // Will be resumed on first user interaction
                console.log('Audio context suspended, will resume on user interaction');
            }
            
            this.isInitialized = true;
            console.log('Audio system initialized successfully');
            
        } catch (error) {
            console.warn('Failed to initialize audio system:', error);
            this.isEnabled = false;
        }
    }

    /**
     * Resume audio context (required for user interaction)
     */
    async resumeAudioContext() {
        if (!this.audioContext || !this.isEnabled) return;
        
        try {
            if (this.audioContext.state === 'suspended') {
                await this.audioContext.resume();
                console.log('Audio context resumed');
            }
        } catch (error) {
            console.warn('Failed to resume audio context:', error);
        }
    }

    /**
     * Create and play a synthesized sound effect
     * @param {string} soundType - Type of sound to play
     * @param {Object} options - Optional sound parameters
     */
    playSound(soundType, options = {}) {
        if (!this.isEnabled || !this.audioContext || !this.isInitialized) {
            return;
        }

        try {
            // Resume audio context if needed
            this.resumeAudioContext();
            
            const config = { ...this.soundConfigs[soundType], ...options };
            if (!config) {
                console.warn(`Unknown sound type: ${soundType}`);
                return;
            }

            // Create oscillator for sound generation
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            // Configure oscillator
            oscillator.type = config.type;
            oscillator.frequency.setValueAtTime(config.frequency, this.audioContext.currentTime);
            
            // Configure gain (volume)
            const volume = config.volume * this.masterVolume;
            gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + config.duration);
            
            // Connect nodes
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            // Play sound
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + config.duration);
            
        } catch (error) {
            console.warn(`Failed to play sound ${soundType}:`, error);
        }
    }

    /**
     * Play launch sound effect
     */
    playLaunchSound() {
        this.playSound('launch');
    }

    /**
     * Play collision sound effect
     * @param {number} intensity - Collision intensity (0-1)
     */
    playCollisionSound(intensity = 1) {
        const frequency = this.soundConfigs.collision.frequency * (0.5 + intensity * 0.5);
        const volume = this.soundConfigs.collision.volume * intensity;
        
        this.playSound('collision', { frequency, volume });
    }

    /**
     * Play pig destruction sound effect
     */
    playPigDestroySound() {
        this.playSound('pigDestroy');
    }

    /**
     * Play block destruction sound effect
     * @param {string} material - Block material type
     */
    playBlockDestroySound(material = 'wood') {
        const materialFrequencies = {
            wood: 180,
            ice: 220,
            stone: 140
        };
        
        const frequency = materialFrequencies[material] || materialFrequencies.wood;
        this.playSound('blockDestroy', { frequency });
    }

    /**
     * Play level complete sound effect
     */
    playLevelCompleteSound() {
        this.playSound('levelComplete');
    }

    /**
     * Play game over sound effect
     */
    playGameOverSound() {
        this.playSound('gameOver');
    }

    /**
     * Trigger haptic feedback for mobile devices
     * @param {string} pattern - Haptic pattern type
     */
    triggerHapticFeedback(pattern = 'light') {
        if (!navigator.vibrate) {
            return; // Haptic feedback not supported
        }

        try {
            const patterns = {
                light: [50],
                medium: [100],
                heavy: [200],
                launch: [50, 50, 100],
                collision: [30, 30, 30],
                destroy: [100, 50, 100]
            };

            const vibrationPattern = patterns[pattern] || patterns.light;
            navigator.vibrate(vibrationPattern);
            
        } catch (error) {
            console.warn('Haptic feedback failed:', error);
        }
    }

    /**
     * Set master volume
     * @param {number} volume - Volume level (0-1)
     */
    setVolume(volume) {
        this.masterVolume = Math.max(0, Math.min(1, volume));
    }

    /**
     * Enable or disable audio
     * @param {boolean} enabled - Audio enabled state
     */
    setEnabled(enabled) {
        this.isEnabled = enabled && this.audioContext !== null;
    }

    /**
     * Set haptic feedback enabled state
     * @param {boolean} enabled - Haptic enabled state
     */
    setHapticEnabled(enabled) {
        this.hapticEnabled = enabled;
    }

    /**
     * Get audio system status
     * @returns {Object} Audio system status
     */
    getStatus() {
        return {
            isEnabled: this.isEnabled,
            isInitialized: this.isInitialized,
            hasAudioContext: this.audioContext !== null,
            contextState: this.audioContext ? this.audioContext.state : 'unavailable',
            masterVolume: this.masterVolume
        };
    }

    /**
     * Clean up audio resources
     */
    destroy() {
        if (this.audioContext) {
            try {
                this.audioContext.close();
            } catch (error) {
                console.warn('Error closing audio context:', error);
            }
            this.audioContext = null;
        }
        
        this.sounds.clear();
        this.isInitialized = false;
    }
}

// Classes are now available globally (no exports needed for script tags)