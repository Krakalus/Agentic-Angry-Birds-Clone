/**
 * Main Game Module - Game state management and coordination
 * Handles game loop, state transitions, win/lose conditions, and level progression
 */

// All classes are now available globally via script tags

/**
 * Error Handler class for graceful degradation and error recovery
 */
class ErrorHandler {
    constructor() {
        this.errorLog = [];
        this.fallbackModes = {
            physics: false,
            audio: false,
            rendering: false,
            input: false
        };
    }

    /**
     * Handle physics engine errors with fallback
     * @param {Error} error - Physics error
     * @returns {Object} Fallback physics configuration
     */
    static handlePhysicsError(error) {
        console.warn('Physics engine error:', error);
        return {
            enableSleeping: false,
            broadphase: null,
            simplifiedCollision: true,
            reducedAccuracy: true
        };
    }

    /**
     * Handle rendering errors with performance reduction
     * @param {Error} error - Rendering error
     * @returns {Object} Reduced rendering configuration
     */
    static handleRenderError(error) {
        console.error('Rendering error:', error);
        return {
            particlesEnabled: false,
            effectsReduced: true,
            lowQualityMode: true,
            skipAnimations: true
        };
    }

    /**
     * Handle input errors with keyboard fallback
     * @param {Error} error - Input error
     * @returns {Object} Fallback input configuration
     */
    static handleInputError(error) {
        console.warn('Input handling error:', error);
        return {
            touchDisabled: true,
            keyboardOnly: true,
            reducedPrecision: true
        };
    }

    /**
     * Handle audio errors with silent mode
     * @param {Error} error - Audio error
     * @returns {Object} Silent mode configuration
     */
    static handleAudioError(error) {
        console.warn('Audio error:', error);
        return {
            silentMode: true,
            visualFeedbackOnly: true,
            hapticDisabled: true
        };
    }

    /**
     * Log error with context
     * @param {string} component - Component where error occurred
     * @param {Error} error - Error object
     * @param {Object} context - Additional context
     */
    logError(component, error, context = {}) {
        const errorEntry = {
            timestamp: Date.now(),
            component,
            message: error.message,
            stack: error.stack,
            context
        };
        
        this.errorLog.push(errorEntry);
        
        // Keep only last 50 errors to prevent memory issues
        if (this.errorLog.length > 50) {
            this.errorLog.shift();
        }
        
        console.error(`[${component}] Error:`, error, context);
    }

    /**
     * Enable fallback mode for a component
     * @param {string} component - Component to enable fallback for
     */
    enableFallback(component) {
        if (this.fallbackModes.hasOwnProperty(component)) {
            this.fallbackModes[component] = true;
            console.warn(`Fallback mode enabled for: ${component}`);
        }
    }

    /**
     * Check if component is in fallback mode
     * @param {string} component - Component to check
     * @returns {boolean} True if in fallback mode
     */
    isInFallbackMode(component) {
        return this.fallbackModes[component] || false;
    }

    /**
     * Get error summary for debugging
     * @returns {Object} Error summary
     */
    getErrorSummary() {
        const componentErrors = {};
        this.errorLog.forEach(error => {
            componentErrors[error.component] = (componentErrors[error.component] || 0) + 1;
        });

        return {
            totalErrors: this.errorLog.length,
            componentErrors,
            fallbackModes: { ...this.fallbackModes },
            recentErrors: this.errorLog.slice(-5)
        };
    }
}

/**
 * Performance Monitor for frame rate tracking and optimization
 */
class PerformanceMonitor {
    constructor() {
        this.frameCount = 0;
        this.lastTime = performance.now();
        this.fps = 60;
        this.fpsHistory = [];
        this.maxHistoryLength = 60; // Track last 60 frames
        this.performanceThreshold = 50; // FPS threshold for optimizations
        this.optimizationsEnabled = false;
        this.entityCountThreshold = 50; // Max entities before optimization
    }

    /**
     * Update performance metrics
     * @param {number} currentTime - Current timestamp
     */
    update(currentTime) {
        this.frameCount++;
        const deltaTime = currentTime - this.lastTime;
        
        if (deltaTime >= 1000) { // Update FPS every second
            this.fps = Math.round((this.frameCount * 1000) / deltaTime);
            this.fpsHistory.push(this.fps);
            
            // Keep history within bounds
            if (this.fpsHistory.length > this.maxHistoryLength) {
                this.fpsHistory.shift();
            }
            
            this.frameCount = 0;
            this.lastTime = currentTime;
            
            // Check if optimizations are needed
            this.checkPerformanceThreshold();
        }
    }

    /**
     * Check if performance optimizations should be enabled
     */
    checkPerformanceThreshold() {
        if (this.fpsHistory.length < 5) return; // Need some history
        
        const recentAverage = this.fpsHistory.slice(-5).reduce((a, b) => a + b, 0) / 5;
        
        if (recentAverage < this.performanceThreshold && !this.optimizationsEnabled) {
            this.enableOptimizations();
        } else if (recentAverage > this.performanceThreshold + 10 && this.optimizationsEnabled) {
            this.disableOptimizations();
        }
    }

    /**
     * Enable performance optimizations
     */
    enableOptimizations() {
        this.optimizationsEnabled = true;
        console.warn(`Performance optimizations enabled (FPS: ${this.fps})`);
    }

    /**
     * Disable performance optimizations
     */
    disableOptimizations() {
        this.optimizationsEnabled = false;
        console.log(`Performance optimizations disabled (FPS: ${this.fps})`);
    }

    /**
     * Get current performance metrics
     * @returns {Object} Performance data
     */
    getMetrics() {
        const averageFps = this.fpsHistory.length > 0 
            ? this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length 
            : this.fps;

        return {
            currentFps: this.fps,
            averageFps: Math.round(averageFps),
            optimizationsEnabled: this.optimizationsEnabled,
            frameHistory: [...this.fpsHistory]
        };
    }

    /**
     * Check if entity count requires optimization
     * @param {number} entityCount - Current entity count
     * @returns {boolean} True if optimization needed
     */
    shouldOptimizeEntities(entityCount) {
        return entityCount > this.entityCountThreshold || this.optimizationsEnabled;
    }

    /**
     * Get recommended physics settings based on performance
     * @returns {Object} Physics optimization settings
     */
    getPhysicsOptimizations() {
        if (!this.optimizationsEnabled) {
            return {
                enableSleeping: true,
                broadphase: 'grid',
                constraintIterations: 2,
                positionIterations: 6
            };
        }

        return {
            enableSleeping: true,
            broadphase: 'grid',
            constraintIterations: 1,
            positionIterations: 4,
            reducedAccuracy: true
        };
    }
}

/**
 * Asset Loader for lazy loading and size optimization
 */
class AssetLoader {
    constructor() {
        this.loadedAssets = new Map();
        this.loadingPromises = new Map();
        this.totalSize = 0;
        this.maxSize = 100 * 1024; // 100KB limit
        this.compressionEnabled = true;
    }

    /**
     * Load asset with size tracking
     * @param {string} url - Asset URL
     * @param {string} type - Asset type ('image', 'audio', 'json')
     * @returns {Promise} Asset loading promise
     */
    async loadAsset(url, type = 'image') {
        if (this.loadedAssets.has(url)) {
            return this.loadedAssets.get(url);
        }

        if (this.loadingPromises.has(url)) {
            return this.loadingPromises.get(url);
        }

        const loadPromise = this.performLoad(url, type);
        this.loadingPromises.set(url, loadPromise);

        try {
            const asset = await loadPromise;
            this.loadedAssets.set(url, asset);
            this.loadingPromises.delete(url);
            return asset;
        } catch (error) {
            this.loadingPromises.delete(url);
            throw error;
        }
    }

    /**
     * Perform actual asset loading
     * @param {string} url - Asset URL
     * @param {string} type - Asset type
     * @returns {Promise} Loading promise
     */
    async performLoad(url, type) {
        switch (type) {
            case 'image':
                return this.loadImage(url);
            case 'audio':
                return this.loadAudio(url);
            case 'json':
                return this.loadJSON(url);
            default:
                throw new Error(`Unsupported asset type: ${type}`);
        }
    }

    /**
     * Load image asset
     * @param {string} url - Image URL
     * @returns {Promise<HTMLImageElement>} Image element
     */
    loadImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                this.trackAssetSize(url, this.estimateImageSize(img));
                resolve(img);
            };
            img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
            img.src = url;
        });
    }

    /**
     * Load audio asset
     * @param {string} url - Audio URL
     * @returns {Promise<ArrayBuffer>} Audio buffer
     */
    async loadAudio(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch audio: ${response.status}`);
            }
            const buffer = await response.arrayBuffer();
            this.trackAssetSize(url, buffer.byteLength);
            return buffer;
        } catch (error) {
            throw new Error(`Failed to load audio: ${url} - ${error.message}`);
        }
    }

    /**
     * Load JSON asset
     * @param {string} url - JSON URL
     * @returns {Promise<Object>} Parsed JSON
     */
    async loadJSON(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch JSON: ${response.status}`);
            }
            const text = await response.text();
            this.trackAssetSize(url, text.length);
            return JSON.parse(text);
        } catch (error) {
            throw new Error(`Failed to load JSON: ${url} - ${error.message}`);
        }
    }

    /**
     * Estimate image size in bytes
     * @param {HTMLImageElement} img - Image element
     * @returns {number} Estimated size in bytes
     */
    estimateImageSize(img) {
        // Rough estimate: width * height * 4 bytes per pixel (RGBA)
        return img.width * img.height * 4;
    }

    /**
     * Track asset size and enforce limits
     * @param {string} url - Asset URL
     * @param {number} size - Asset size in bytes
     */
    trackAssetSize(url, size) {
        this.totalSize += size;
        
        if (this.totalSize > this.maxSize) {
            console.warn(`Asset size limit exceeded: ${this.totalSize} bytes > ${this.maxSize} bytes`);
            this.optimizeAssets();
        }
    }

    /**
     * Optimize assets when size limit is exceeded
     */
    optimizeAssets() {
        // Remove least recently used assets
        const sortedAssets = Array.from(this.loadedAssets.entries())
            .sort((a, b) => (a[1].lastUsed || 0) - (b[1].lastUsed || 0));

        while (this.totalSize > this.maxSize * 0.8 && sortedAssets.length > 0) {
            const [url, asset] = sortedAssets.shift();
            this.loadedAssets.delete(url);
            
            // Estimate and subtract size
            const estimatedSize = asset instanceof HTMLImageElement 
                ? this.estimateImageSize(asset)
                : 1024; // Default estimate
            
            this.totalSize -= estimatedSize;
            console.log(`Removed asset to free memory: ${url}`);
        }
    }

    /**
     * Get asset loading statistics
     * @returns {Object} Loading statistics
     */
    getStats() {
        return {
            loadedAssets: this.loadedAssets.size,
            totalSize: this.totalSize,
            maxSize: this.maxSize,
            utilizationPercent: Math.round((this.totalSize / this.maxSize) * 100)
        };
    }

    /**
     * Clear all loaded assets
     */
    clear() {
        this.loadedAssets.clear();
        this.loadingPromises.clear();
        this.totalSize = 0;
    }
}

/**
 * Game state enumeration
 */
const GameState = {
    MAIN_MENU: 'main_menu',
    LOADING: 'loading',
    PLAYING: 'playing',
    AIMING: 'aiming',
    LAUNCHING: 'launching',
    FLYING: 'flying',
    SETTLING: 'settling',
    EVALUATING: 'evaluating',
    LEVEL_COMPLETE: 'level_complete',
    GAME_OVER: 'game_over',
    PAUSED: 'paused'
};

/**
 * Score manager for point calculations and persistence
 */
class ScoreManager {
    constructor() {
        this.currentScore = 0;
        this.highScore = this.loadHighScore();
        this.levelScore = 0;
        
        // Point values
        this.points = {
            block: 100,
            pig: 1000,
            unusedBird: -500
        };
    }

    /**
     * Calculate score for destroyed block
     * @param {string} material - Block material type
     * @returns {number} Points awarded
     */
    calculateBlockScore(material) {
        // Material could affect scoring in future versions
        return this.points.block;
    }

    /**
     * Calculate score for destroyed pig
     * @returns {number} Points awarded
     */
    calculatePigScore() {
        return this.points.pig;
    }

    /**
     * Calculate bonus/penalty score for remaining birds
     * @param {number} birdsRemaining - Number of unused birds
     * @returns {number} Points (negative for penalty)
     */
    calculateBonusScore(birdsRemaining) {
        return birdsRemaining * this.points.unusedBird;
    }

    /**
     * Add points to current score
     * @param {number} points - Points to add
     */
    addScore(points) {
        this.currentScore += points;
        this.levelScore += points;
        
        // Update high score if needed
        if (this.currentScore > this.highScore) {
            this.highScore = this.currentScore;
            this.persistHighScore();
        }
    }

    /**
     * Reset level score
     */
    resetLevelScore() {
        this.levelScore = 0;
    }

    /**
     * Reset total score (new game)
     */
    resetScore() {
        this.currentScore = 0;
        this.levelScore = 0;
    }

    /**
     * Get current score values
     * @returns {Object} Score information
     */
    getScores() {
        return {
            current: this.currentScore,
            high: this.highScore,
            level: this.levelScore
        };
    }

    /**
     * Load high score from localStorage
     * @returns {number} High score value
     */
    loadHighScore() {
        try {
            const saved = localStorage.getItem('angryBirds_highScore');
            return saved ? parseInt(saved, 10) : 0;
        } catch (error) {
            console.warn('Failed to load high score:', error);
            return 0;
        }
    }

    /**
     * Persist high score to localStorage
     */
    persistHighScore() {
        try {
            localStorage.setItem('angryBirds_highScore', this.highScore.toString());
        } catch (error) {
            console.warn('Failed to save high score:', error);
        }
    }
}

/**
 * Session Manager for game state persistence
 */
class SessionManager {
    constructor() {
        this.sessionKey = 'angryBirds_session';
        this.settingsKey = 'angryBirds_settings';
    }

    /**
     * Save game session data
     * @param {Object} sessionData - Session data to save
     */
    saveSession(sessionData) {
        try {
            const dataToSave = {
                ...sessionData,
                timestamp: Date.now(),
                version: '1.0'
            };
            localStorage.setItem(this.sessionKey, JSON.stringify(dataToSave));
        } catch (error) {
            console.warn('Failed to save session:', error);
        }
    }

    /**
     * Load game session data
     * @returns {Object|null} Loaded session data
     */
    loadSession() {
        try {
            const saved = localStorage.getItem(this.sessionKey);
            if (!saved) return null;

            const sessionData = JSON.parse(saved);
            
            // Check if session is not too old (24 hours)
            const maxAge = 24 * 60 * 60 * 1000;
            if (Date.now() - sessionData.timestamp > maxAge) {
                this.clearSession();
                return null;
            }

            return sessionData;
        } catch (error) {
            console.warn('Failed to load session:', error);
            return null;
        }
    }

    /**
     * Clear session data
     */
    clearSession() {
        try {
            localStorage.removeItem(this.sessionKey);
        } catch (error) {
            console.warn('Failed to clear session:', error);
        }
    }

    /**
     * Save game settings
     * @param {Object} settings - Settings to save
     */
    saveSettings(settings) {
        try {
            localStorage.setItem(this.settingsKey, JSON.stringify(settings));
        } catch (error) {
            console.warn('Failed to save settings:', error);
        }
    }

    /**
     * Load game settings
     * @returns {Object} Loaded settings with defaults
     */
    loadSettings() {
        try {
            const saved = localStorage.getItem(this.settingsKey);
            const defaults = {
                soundEnabled: true,
                hapticEnabled: true,
                reducedMotion: false,
                highContrast: false
            };

            if (!saved) return defaults;

            return { ...defaults, ...JSON.parse(saved) };
        } catch (error) {
            console.warn('Failed to load settings:', error);
            return {
                soundEnabled: true,
                hapticEnabled: true,
                reducedMotion: false,
                highContrast: false
            };
        }
    }
}

/**
 * Main game manager class handling state machine and coordination
 */
class GameManager {
    constructor() {
        this.canvas = null;
        this.physicsManager = null;
        this.levelManager = null;
        this.inputManager = null;
        this.renderer = null;
        this.scoreManager = new ScoreManager();
        this.audioManager = new AudioManager();
        this.sessionManager = new SessionManager();
        
        // Performance and error handling
        this.errorHandler = new ErrorHandler();
        this.performanceMonitor = new PerformanceMonitor();
        this.assetLoader = new AssetLoader();
        
        // Game state
        this.currentState = GameState.MAIN_MENU;
        this.previousState = null;
        this.stateTimer = 0;
        
        // Level and bird management
        this.currentLevel = 0;
        this.currentBird = null;
        this.activeBirds = [];
        this.remainingBirds = [];
        this.levelEntities = null;
        
        // Timing and animation
        this.lastFrameTime = 0;
        this.gameLoopId = null;
        this.settlingTimer = 0;
        this.settlingTimeout = 3000; // 3 seconds to settle
        
        // Camera system
        this.camera = {
            x: 400,
            y: 300,
            targetX: 400,
            targetY: 300,
            smoothing: 0.1,
            bounds: {
                minX: 200,
                maxX: 600,
                minY: 150,
                maxY: 450
            }
        };
        
        // Win/lose tracking
        this.levelComplete = false;
        this.gameOver = false;
        
        // UI integration
        this.uiElements = {};
        
        // Accessibility settings
        this.accessibilitySettings = {
            reducedMotion: false,
            highContrast: false,
            colorBlindMode: false,
            screenReaderMode: false
        };
        
        // Accessibility elements
        this.announcementElement = null;
        this.lastFocusedElement = null;
        
        this.initialize();
    }

    /**
     * Initialize game systems
     */
    initialize() {
        // Verify Matter.js is loaded
        if (typeof Matter === 'undefined') {
            console.error('Matter.js failed to load from CDN');
            document.body.innerHTML = '<div style="text-align: center; padding: 50px;"><h1>Error: Physics engine failed to load</h1><p>Please check your internet connection and refresh the page.</p></div>';
            return;
        }

        console.log('Matter.js loaded successfully:', Matter.version);
        
        // Initialize when DOM is ready
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.setupGame());
        } else {
            this.setupGame();
        }
    }

    /**
     * Set up game systems and start main loop
     */
    setupGame() {
        try {
            // Get canvas element
            this.canvas = document.getElementById('game-canvas');
            if (!this.canvas) {
                throw new Error('Game canvas not found');
            }

            // Initialize UI elements
            this.initializeUI();

            // Initialize game systems with error handling
            this.initializePhysics();
            this.initializeRenderer();
            this.initializeInput();
            this.initializeAudio();
            this.initializeLevelManager();

            // Set up user interaction handler for audio context
            this.setupAudioInteraction();

            // Load saved session if available
            this.loadGameSession();

            // Set up responsive canvas
            this.setupResponsiveCanvas();

            // Hide loading screen with accessibility
            this.hideLoadingScreen();

            // Start game loop
            this.startGameLoop();
            
            // Load first level or resume from session
            if (!this.resumeFromSession()) {
                this.loadLevel(0);
            }

            console.log('Game initialized successfully');
            console.log('Performance monitoring enabled');

        } catch (error) {
            this.errorHandler.logError('initialization', error);
            this.showError('Game initialization failed. Please refresh the page.');
        }
    }

    /**
     * Initialize UI elements and event handlers
     */
    initializeUI() {
        // Cache UI elements
        this.uiElements = {
            currentScore: document.getElementById('current-score'),
            highScore: document.getElementById('high-score'),
            currentLevel: document.getElementById('current-level'),
            birdsCount: document.getElementById('birds-count'),
            restartBtn: document.getElementById('restart-btn'),
            pauseBtn: document.getElementById('pause-btn'),
            menuBtn: document.getElementById('menu-btn'),
            gameOverScreen: document.getElementById('game-over-screen'),
            gameOverTitle: document.getElementById('game-over-title'),
            gameOverMessage: document.getElementById('game-over-message'),
            retryBtn: document.getElementById('retry-btn'),
            nextLevelBtn: document.getElementById('next-level-btn'),
            mainMenuBtn: document.getElementById('main-menu-btn')
        };

        // Set up event handlers
        this.setupUIEventHandlers();
        
        // Set up accessibility panel
        this.setupAccessibilityPanel();

        // Initialize accessibility features
        this.setupAccessibility();
    }

    /**
     * Set up UI event handlers
     */
    setupUIEventHandlers() {
        // Game control buttons
        if (this.uiElements.restartBtn) {
            this.uiElements.restartBtn.addEventListener('click', () => this.restartLevel());
        }

        if (this.uiElements.pauseBtn) {
            this.uiElements.pauseBtn.addEventListener('click', () => this.togglePause());
        }

        if (this.uiElements.menuBtn) {
            this.uiElements.menuBtn.addEventListener('click', () => this.returnToMenu());
        }

        // Game over screen buttons
        if (this.uiElements.retryBtn) {
            this.uiElements.retryBtn.addEventListener('click', () => this.handleRetry());
        }

        if (this.uiElements.nextLevelBtn) {
            this.uiElements.nextLevelBtn.addEventListener('click', () => this.handleNextLevel());
        }

        if (this.uiElements.mainMenuBtn) {
            this.uiElements.mainMenuBtn.addEventListener('click', () => this.handleMainMenu());
        }

        // Accessibility button
        const accessibilityBtn = document.getElementById('accessibility-btn');
        if (accessibilityBtn) {
            accessibilityBtn.addEventListener('click', () => this.showAccessibilityPanel());
        }

        // Keyboard shortcuts
        document.addEventListener('keydown', (event) => this.handleKeyboardShortcuts(event));

        // Window resize handler
        window.addEventListener('resize', () => this.handleResize());

        // Visibility change handler for pause/resume
        document.addEventListener('visibilitychange', () => this.handleVisibilityChange());
    }

    /**
     * Set up accessibility features
     */
    setupAccessibility() {
        // Cache announcement element
        this.announcementElement = document.getElementById('game-announcements');
        
        // Set up canvas accessibility with enhanced keyboard support
        if (this.canvas) {
            this.canvas.setAttribute('tabindex', '0');
            this.canvas.setAttribute('role', 'application');
            this.canvas.setAttribute('aria-label', 'Angry Birds game canvas. Use mouse to drag and aim, release to launch birds. Press Tab to access keyboard controls.');
            
            // Add canvas keyboard event listeners
            this.canvas.addEventListener('keydown', (event) => this.handleCanvasKeyboard(event));
        }

        // Set up accessibility settings detection
        this.detectAccessibilityPreferences();
        
        // Set up focus management
        this.setupFocusManagement();
        
        // Add loading progress announcements
        this.setupLoadingAnnouncements();
    }

    /**
     * Detect user accessibility preferences
     */
    detectAccessibilityPreferences() {
        // Detect reduced motion preference
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            document.body.classList.add('reduced-motion');
            this.accessibilitySettings.reducedMotion = true;
        }

        // Detect high contrast preference
        if (window.matchMedia && window.matchMedia('(prefers-contrast: high)').matches) {
            document.body.classList.add('high-contrast');
            this.accessibilitySettings.highContrast = true;
        }

        // Detect color scheme preference
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            document.body.classList.add('dark-mode');
        }

        // Check for color-blind mode setting
        const colorBlindSetting = localStorage.getItem('angryBirds_colorBlindMode');
        if (colorBlindSetting === 'true') {
            document.body.classList.add('colorblind-mode');
            this.accessibilitySettings.colorBlindMode = true;
        }
    }

    /**
     * Set up focus management for better keyboard navigation
     */
    setupFocusManagement() {
        // Trap focus in modal dialogs
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Tab') {
                this.handleTabNavigation(event);
            }
        });

        // Return focus to appropriate elements when modals close
        this.lastFocusedElement = null;
    }

    /**
     * Set up loading progress announcements
     */
    setupLoadingAnnouncements() {
        const loadingProgress = document.getElementById('loading-progress');
        const loadingStatus = document.getElementById('loading-status');
        
        if (loadingProgress && loadingStatus) {
            // Update loading status for screen readers
            this.updateLoadingStatus = (progress, message) => {
                loadingProgress.parentElement.setAttribute('aria-valuenow', progress);
                loadingStatus.textContent = message;
            };
        }
    }

    /**
     * Handle canvas keyboard navigation
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleCanvasKeyboard(event) {
        if (this.currentState !== GameState.AIMING) return;

        switch (event.key) {
            case 'ArrowLeft':
                event.preventDefault();
                this.adjustAim(-5, 0);
                this.announceToScreenReader('Aiming left');
                break;
            case 'ArrowRight':
                event.preventDefault();
                this.adjustAim(5, 0);
                this.announceToScreenReader('Aiming right');
                break;
            case 'ArrowUp':
                event.preventDefault();
                this.adjustAim(0, -5);
                this.announceToScreenReader('Aiming up');
                break;
            case 'ArrowDown':
                event.preventDefault();
                this.adjustAim(0, 5);
                this.announceToScreenReader('Aiming down');
                break;
            case ' ':
            case 'Enter':
                event.preventDefault();
                this.launchCurrentBird();
                break;
        }
    }

    /**
     * Adjust aim for keyboard navigation
     * @param {number} deltaX - X adjustment
     * @param {number} deltaY - Y adjustment
     */
    adjustAim(deltaX, deltaY) {
        if (this.inputManager && this.inputManager.adjustAim) {
            this.inputManager.adjustAim(deltaX, deltaY);
        }
    }

    /**
     * Launch current bird via keyboard
     */
    launchCurrentBird() {
        if (this.inputManager && this.inputManager.launchCurrentBird) {
            this.inputManager.launchCurrentBird();
        }
    }

    /**
     * Handle tab navigation and focus trapping
     * @param {KeyboardEvent} event - Tab key event
     */
    handleTabNavigation(event) {
        const gameOverScreen = document.getElementById('game-over-screen');
        const loadingScreen = document.getElementById('loading-screen');
        
        // Focus trapping in game over dialog
        if (gameOverScreen && !gameOverScreen.classList.contains('hidden')) {
            const focusableElements = gameOverScreen.querySelectorAll(
                'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
            );
            
            if (focusableElements.length > 0) {
                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];
                
                if (event.shiftKey && document.activeElement === firstElement) {
                    event.preventDefault();
                    lastElement.focus();
                } else if (!event.shiftKey && document.activeElement === lastElement) {
                    event.preventDefault();
                    firstElement.focus();
                }
            }
        }
    }

    /**
     * Announce message to screen readers
     * @param {string} message - Message to announce
     * @param {string} priority - Priority level ('polite' or 'assertive')
     */
    announceToScreenReader(message, priority = 'polite') {
        if (!this.announcementElement) return;

        // Clear previous announcement
        this.announcementElement.textContent = '';
        
        // Set new announcement with slight delay to ensure it's read
        setTimeout(() => {
            this.announcementElement.setAttribute('aria-live', priority);
            this.announcementElement.textContent = message;
        }, 100);
    }

    /**
     * Set up responsive canvas behavior
     */
    setupResponsiveCanvas() {
        if (!this.canvas) return;

        const resizeCanvas = () => {
            const container = this.canvas.parentElement;
            const containerRect = container.getBoundingClientRect();
            
            // Calculate optimal canvas size maintaining aspect ratio
            const aspectRatio = 800 / 600;
            let canvasWidth = Math.min(containerRect.width - 32, 800); // 32px for padding
            let canvasHeight = canvasWidth / aspectRatio;
            
            // Adjust if height is too large
            if (canvasHeight > containerRect.height - 200) { // 200px for UI elements
                canvasHeight = containerRect.height - 200;
                canvasWidth = canvasHeight * aspectRatio;
            }
            
            // Set canvas display size
            this.canvas.style.width = `${canvasWidth}px`;
            this.canvas.style.height = `${canvasHeight}px`;
            
            // Update renderer if available
            if (this.renderer && this.renderer.updateCanvasSize) {
                this.renderer.updateCanvasSize(canvasWidth, canvasHeight);
            }
        };

        // Initial resize
        resizeCanvas();

        // Resize on window resize with debouncing
        let resizeTimeout;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimeout);
            resizeTimeout = setTimeout(resizeCanvas, 100);
        });
    }

    /**
     * Initialize physics system with error handling and optimization
     */
    initializePhysics() {
        try {
            this.physicsManager = new PhysicsManager(this.canvas);
            
            // Apply performance optimizations if needed
            const optimizations = this.performanceMonitor.getPhysicsOptimizations();
            this.physicsManager.applyOptimizations(optimizations);
            
            // Set up audio callback for physics events
            this.physicsManager.setAudioCallback((eventType, intensity) => {
                try {
                    if (eventType === 'collision' && !this.errorHandler.isInFallbackMode('audio')) {
                        this.audioManager.playCollisionSound(intensity);
                    }
                } catch (error) {
                    this.errorHandler.logError('physics-audio', error);
                    this.errorHandler.enableFallback('audio');
                }
            });
            
        } catch (error) {
            this.errorHandler.logError('physics', error);
            this.errorHandler.enableFallback('physics');
            
            // Create minimal physics fallback
            this.physicsManager = this.createFallbackPhysics();
        }
    }

    /**
     * Initialize renderer with error handling
     */
    initializeRenderer() {
        try {
            this.renderer = new Renderer(this.canvas);
            
            // Apply rendering optimizations if performance is poor
            if (this.performanceMonitor.optimizationsEnabled) {
                const renderConfig = ErrorHandler.handleRenderError(new Error('Performance optimization'));
                this.renderer.applyOptimizations(renderConfig);
            }
            
        } catch (error) {
            this.errorHandler.logError('renderer', error);
            this.errorHandler.enableFallback('rendering');
            
            // Create minimal renderer fallback
            this.renderer = this.createFallbackRenderer();
        }
    }

    /**
     * Initialize input system with error handling
     */
    initializeInput() {
        try {
            this.inputManager = new InputManager(this.canvas, this.renderer);

            // Set up input callbacks
            this.inputManager.setLaunchCallback((bird, velocity) => {
                this.launchBird(bird, velocity);
            });

            this.inputManager.setSpecialCallback((bird) => {
                this.activateBirdSpecial(bird);
            });
            
        } catch (error) {
            this.errorHandler.logError('input', error);
            this.errorHandler.enableFallback('input');
            
            // Create keyboard-only fallback
            this.inputManager = this.createFallbackInput();
        }
    }

    /**
     * Initialize audio system with error handling
     */
    initializeAudio() {
        try {
            this.audioManager = new AudioManager();
        } catch (error) {
            this.errorHandler.logError('audio', error);
            this.errorHandler.enableFallback('audio');
            
            // Create silent audio manager
            this.audioManager = this.createSilentAudioManager();
        }
    }

    /**
     * Initialize level manager
     */
    initializeLevelManager() {
        try {
            this.levelManager = new LevelManager();
        } catch (error) {
            this.errorHandler.logError('levels', error);
            throw error; // Level manager is critical, cannot continue without it
        }
    }

    /**
     * Create fallback physics system
     * @returns {Object} Minimal physics manager
     */
    createFallbackPhysics() {
        return {
            createBird: () => ({ type: 'bird', body: { position: { x: 0, y: 0 } } }),
            createBlock: () => ({ type: 'block', body: { position: { x: 0, y: 0 } } }),
            createPig: () => ({ type: 'pig', body: { position: { x: 0, y: 0 } } }),
            step: () => {},
            getEntitiesByType: () => [],
            launchBird: () => false,
            activateBirdSpecial: () => false,
            getActiveBirds: () => [],
            markForDestruction: () => {},
            setAudioCallback: () => {},
            applyOptimizations: () => {}
        };
    }

    /**
     * Create fallback renderer
     * @returns {Object} Minimal renderer
     */
    createFallbackRenderer() {
        return {
            render: () => {},
            createScoreEffect: () => {},
            createExplosion: () => {},
            createDebris: () => {},
            createAbilityEffect: () => {},
            applyOptimizations: () => {}
        };
    }

    /**
     * Create fallback input manager
     * @returns {Object} Keyboard-only input manager
     */
    createFallbackInput() {
        return {
            setLaunchCallback: () => {},
            setSpecialCallback: () => {},
            setCurrentBird: () => {},
            getSlingshotState: () => null,
            destroy: () => {}
        };
    }

    /**
     * Create silent audio manager
     * @returns {Object} Silent audio manager
     */
    createSilentAudioManager() {
        return {
            playLaunchSound: () => {},
            playCollisionSound: () => {},
            playBlockDestroySound: () => {},
            playPigDestroySound: () => {},
            playLevelCompleteSound: () => {},
            playGameOverSound: () => {},
            triggerHapticFeedback: () => {},
            resumeAudioContext: () => {},
            destroy: () => {}
        };
    }

    /**
     * Start the main game loop
     */
    startGameLoop() {
        const gameLoop = (currentTime) => {
            try {
                // Update performance monitoring
                this.performanceMonitor.update(currentTime);
                
                const deltaTime = currentTime - this.lastFrameTime;
                this.lastFrameTime = currentTime;

                // Cap delta time to prevent large jumps during lag
                const cappedDelta = Math.min(deltaTime, 50);

                this.update(cappedDelta);
                this.render(cappedDelta);

                this.gameLoopId = requestAnimationFrame(gameLoop);
            } catch (error) {
                this.errorHandler.logError('gameLoop', error, { 
                    currentTime, 
                    state: this.currentState 
                });
                
                // Try to recover by continuing the loop
                this.gameLoopId = requestAnimationFrame(gameLoop);
            }
        };

        this.gameLoopId = requestAnimationFrame(gameLoop);
    }

    /**
     * Stop the game loop
     */
    stopGameLoop() {
        if (this.gameLoopId) {
            cancelAnimationFrame(this.gameLoopId);
            this.gameLoopId = null;
        }
    }

    /**
     * Main update loop
     * @param {number} deltaTime - Time since last frame in milliseconds
     */
    update(deltaTime) {
        try {
            // Skip updates if paused
            if (this.currentState === GameState.PAUSED) {
                return;
            }

            // Update state timer
            this.stateTimer += deltaTime;

            // Update camera system
            this.updateCamera(deltaTime);

            // Update physics with performance monitoring
            if (this.physicsManager && !this.errorHandler.isInFallbackMode('physics')) {
                // Check entity count for optimization
                const entityCount = this.getAllEntities().length;
                
                if (this.performanceMonitor.shouldOptimizeEntities(entityCount)) {
                    this.optimizePhysicsPerformance();
                }
                
                this.physicsManager.step(deltaTime);
            }

            // Update state machine
            this.updateStateMachine(deltaTime);

            // Check for destroyed entities and update score
            this.checkDestroyedEntities();

            // Update UI elements
            this.updateUI();

            // Save session periodically (every 10 seconds)
            if (this.stateTimer % 10000 < deltaTime) {
                this.saveGameSession();
            }

            // Perform periodic cleanup if performance is poor
            if (this.performanceMonitor.optimizationsEnabled && this.stateTimer % 5000 < deltaTime) {
                this.performPeriodicCleanup();
            }

        } catch (error) {
            this.errorHandler.logError('update', error, { 
                deltaTime, 
                state: this.currentState,
                entityCount: this.getAllEntities().length 
            });
        }
    }

    /**
     * Optimize physics performance when needed
     */
    optimizePhysicsPerformance() {
        try {
            const optimizations = this.performanceMonitor.getPhysicsOptimizations();
            
            if (this.physicsManager.applyOptimizations) {
                this.physicsManager.applyOptimizations(optimizations);
            }
            
            // Reduce visual effects if performance is poor
            if (this.performanceMonitor.optimizationsEnabled && this.renderer.applyOptimizations) {
                const renderOptimizations = ErrorHandler.handleRenderError(new Error('Performance optimization'));
                this.renderer.applyOptimizations(renderOptimizations);
            }
            
        } catch (error) {
            this.errorHandler.logError('performance-optimization', error);
        }
    }

    /**
     * Perform periodic cleanup to maintain performance
     */
    performPeriodicCleanup() {
        try {
            // Clean up destroyed entities that might be lingering
            if (this.physicsManager && this.physicsManager.cleanupDestroyedBodies) {
                this.physicsManager.cleanupDestroyedBodies();
            }
            
            // Optimize asset usage
            if (this.assetLoader.getStats().utilizationPercent > 80) {
                this.assetLoader.optimizeAssets();
            }
            
            // Log performance metrics periodically
            const metrics = this.performanceMonitor.getMetrics();
            if (metrics.currentFps < 45) {
                console.warn('Performance warning:', metrics);
            }
            
        } catch (error) {
            this.errorHandler.logError('cleanup', error);
        }
    }

    /**
     * Update state machine logic
     * @param {number} deltaTime - Time since last frame
     */
    updateStateMachine(deltaTime) {
        switch (this.currentState) {
            case GameState.PLAYING:
                this.updatePlayingState();
                break;
            case GameState.AIMING:
                this.updateAimingState();
                break;
            case GameState.LAUNCHING:
                this.updateLaunchingState();
                break;
            case GameState.FLYING:
                this.updateFlyingState();
                break;
            case GameState.SETTLING:
                this.updateSettlingState(deltaTime);
                break;
            case GameState.EVALUATING:
                this.updateEvaluatingState();
                break;
            case GameState.LEVEL_COMPLETE:
                this.updateLevelCompleteState();
                break;
            case GameState.GAME_OVER:
                this.updateGameOverState();
                break;
        }
    }

    /**
     * Position a bird in the slingshot center for launching
     * @param {Object} bird - Bird entity to position
     */
    positionBirdInSlingshot(bird) {
        if (!bird || !bird.body) return;
        
        // Position bird in the center of the slingshot (like simple version)
        const slingshotCenter = { x: 100, y: 505 };
        
        // Use Matter.js Body.setPosition to move the bird
        const Matter = window.Matter;
        if (Matter && Matter.Body) {
            Matter.Body.setPosition(bird.body, slingshotCenter);
        }
        
        console.log(`Positioned ${bird.birdType} bird in slingshot center`);
    }

    /**
     * Update playing state - waiting for player input
     */
    updatePlayingState() {
        // Check if we have birds available
        if (this.remainingBirds.length > 0) {
            // Set current bird for input system
            this.currentBird = this.remainingBirds[0];
            
            // Position the current bird in the slingshot center (like simple version)
            this.positionBirdInSlingshot(this.currentBird);
            
            this.inputManager.setCurrentBird(this.currentBird);
            this.changeState(GameState.AIMING);
        } else {
            // No birds left, check if any are still active
            if (this.activeBirds.length === 0) {
                this.changeState(GameState.EVALUATING);
            }
        }
    }

    /**
     * Update aiming state - player is aiming
     */
    updateAimingState() {
        // State is handled by input manager
        // Transition happens when bird is launched
    }

    /**
     * Update launching state - bird was just launched
     */
    updateLaunchingState() {
        // Move to flying state immediately
        this.changeState(GameState.FLYING);
    }

    /**
     * Update flying state - bird is in motion
     */
    updateFlyingState() {
        // Check if all active birds have settled
        const activeBirds = this.physicsManager.getActiveBirds();
        
        if (activeBirds.length === 0) {
            // All birds have settled, start settling timer
            this.settlingTimer = 0;
            this.changeState(GameState.SETTLING);
        }
    }

    /**
     * Update settling state - waiting for physics to settle
     * @param {number} deltaTime - Time since last frame
     */
    updateSettlingState(deltaTime) {
        this.settlingTimer += deltaTime;
        
        // Check if physics have settled or timeout reached
        if (this.settlingTimer >= this.settlingTimeout || this.isPhysicsSettled()) {
            this.changeState(GameState.EVALUATING);
        }
    }

    /**
     * Update evaluating state - check win/lose conditions
     */
    updateEvaluatingState() {
        const winCondition = this.checkWinCondition();
        const loseCondition = this.checkLoseCondition();

        if (winCondition) {
            this.handleLevelWin();
        } else if (loseCondition) {
            this.handleLevelLose();
        } else {
            // Continue playing with remaining birds
            this.changeState(GameState.PLAYING);
        }
    }

    /**
     * Update level complete state
     */
    updateLevelCompleteState() {
        // Wait for user input to continue or automatically advance after delay
        if (this.stateTimer > 3000) { // 3 second delay
            this.nextLevel();
        }
    }

    /**
     * Update game over state
     */
    updateGameOverState() {
        // Wait for user input to restart or return to menu
    }

    /**
     * Change game state
     * @param {string} newState - New state to transition to
     */
    changeState(newState) {
        if (newState === this.currentState) return;

        console.log(`State transition: ${this.currentState} -> ${newState}`);
        
        this.previousState = this.currentState;
        this.currentState = newState;
        this.stateTimer = 0;

        // Handle state entry logic
        this.onStateEnter(newState);
    }

    /**
     * Handle state entry logic
     * @param {string} state - State being entered
     */
    onStateEnter(state) {
        switch (state) {
            case GameState.AIMING:
                // Reset settling timer
                this.settlingTimer = 0;
                break;
            case GameState.LAUNCHING:
                // Remove current bird from remaining birds
                if (this.currentBird) {
                    const index = this.remainingBirds.indexOf(this.currentBird);
                    if (index !== -1) {
                        this.remainingBirds.splice(index, 1);
                        this.activeBirds.push(this.currentBird);
                    }
                }
                break;
            case GameState.LEVEL_COMPLETE:
                // UI is handled in handleLevelWin
                break;
            case GameState.GAME_OVER:
                // UI is handled in handleLevelLose
                break;
            case GameState.PAUSED:
                // Save session when pausing
                this.saveGameSession();
                break;
        }
    }

    /**
     * Load a level
     * @param {number} levelIndex - Level index to load
     * @returns {boolean} True if level loaded successfully
     */
    loadLevel(levelIndex) {
        try {
            console.log(`Loading level ${levelIndex + 1}`);
            
            // Set current level
            this.currentLevel = levelIndex;
            this.levelManager.setCurrentLevel(levelIndex);
            
            // Reset game state
            this.levelComplete = false;
            this.gameOver = false;
            this.scoreManager.resetLevelScore();
            
            // Load level entities with dynamic generation fallback
            this.levelEntities = this.levelManager.loadLevelWithDynamicFallback(this.physicsManager, levelIndex);
            
            // Set up birds
            this.remainingBirds = [...this.levelEntities.entities.birds];
            this.activeBirds = [];
            this.currentBird = null;
            
            // Change to playing state
            this.changeState(GameState.PLAYING);
            
            console.log(`Level ${levelIndex + 1} loaded:`, {
                birds: this.levelEntities.entities.birds.length,
                blocks: this.levelEntities.entities.blocks.length,
                pigs: this.levelEntities.entities.pigs.length
            });
            
            return true;
            
        } catch (error) {
            console.error(`Failed to load level ${levelIndex}:`, error);
            this.showError(`Failed to load level ${levelIndex + 1}`);
            return false;
        }
    }

    /**
     * Launch a bird with given velocity
     * @param {Object} bird - Bird to launch
     * @param {Object} velocity - Launch velocity {x, y}
     */
    launchBird(bird, velocity) {
        if (!bird || bird.launched) return false;

        console.log(`Launching ${bird.birdType} bird with velocity:`, velocity);
        
        // Launch bird through physics manager (keeping modular system)
        const success = this.physicsManager.launchBird(bird, velocity);
        
        if (success) {
            // Play launch sound and haptic feedback
            this.audioManager.playLaunchSound();
            this.audioManager.triggerHapticFeedback('launch');
            
            this.changeState(GameState.LAUNCHING);
            return true;
        }
        
        return false;
    }

    /**
     * Activate special ability for a bird
     * @param {Object} bird - Bird to activate ability for
     */
    activateBirdSpecial(bird) {
        if (!bird || !bird.launched || bird.specialUsed) return false;

        console.log(`Activating special ability for ${bird.birdType} bird`);
        
        const result = this.physicsManager.activateBirdSpecial(bird);
        
        if (result) {
            // Create visual effect
            this.renderer.createAbilityEffect(bird, bird.birdType === 'blue' ? 'split' : 'accelerate');
            
            // If blue bird split, add new birds to active list
            if (Array.isArray(result)) {
                this.activeBirds.push(...result);
            }
            
            return true;
        }
        
        return false;
    }

    /**
     * Check win condition - all pigs destroyed
     * @returns {boolean} True if level is won
     */
    checkWinCondition() {
        if (!this.levelEntities) return false;
        
        const alivePigs = this.physicsManager.getEntitiesByType('pig')
            .filter(pig => !pig.destroyed);
        
        return alivePigs.length === 0;
    }

    /**
     * Check lose condition - no birds left and pigs still alive
     * @returns {boolean} True if level is lost
     */
    checkLoseCondition() {
        if (!this.levelEntities) return false;
        
        const alivePigs = this.physicsManager.getEntitiesByType('pig')
            .filter(pig => !pig.destroyed);
        
        const activeBirds = this.physicsManager.getActiveBirds();
        const remainingBirds = this.remainingBirds.length;
        
        // Lose if pigs are alive and no birds are available or active
        return alivePigs.length > 0 && activeBirds.length === 0 && remainingBirds === 0;
    }

    /**
     * Handle level win
     */
    handleLevelWin() {
        console.log('Level won!');
        
        // Calculate bonus score for unused birds
        const bonusScore = this.scoreManager.calculateBonusScore(this.remainingBirds.length);
        if (bonusScore !== 0) {
            this.scoreManager.addScore(bonusScore);
            
            // Create floating score effect for bonus/penalty
            const slingshotPos = { x: 150, y: 400 }; // Slingshot position
            const color = bonusScore > 0 ? '#00FF00' : '#FF4444';
            this.renderer.createScoreEffect(slingshotPos, bonusScore, color);
        }
        
        // Play level complete sound
        this.audioManager.playLevelCompleteSound();
        
        // Announce level completion to screen readers
        const scores = this.scoreManager.getScores();
        const announcement = `Level ${this.currentLevel + 1} completed! Score: ${scores.level.toLocaleString()}. ${bonusScore > 0 ? `Bonus: ${bonusScore}` : bonusScore < 0 ? `Penalty: ${Math.abs(bonusScore)}` : ''}`;
        this.announceToScreenReader(announcement, 'assertive');
        
        this.levelComplete = true;
        this.changeState(GameState.LEVEL_COMPLETE);
        
        // Show level complete screen
        this.showGameOverScreen(true);
    }

    /**
     * Handle level lose
     */
    handleLevelLose() {
        console.log('Level lost!');
        
        // Play game over sound
        this.audioManager.playGameOverSound();
        
        // Announce game over to screen readers
        const scores = this.scoreManager.getScores();
        const announcement = `Game over! Level ${this.currentLevel + 1} failed. Final score: ${scores.current.toLocaleString()}. Try again or return to menu.`;
        this.announceToScreenReader(announcement, 'assertive');
        
        this.gameOver = true;
        this.changeState(GameState.GAME_OVER);
        
        // Show game over screen
        this.showGameOverScreen(false);
    }

    /**
     * Advance to next level
     */
    nextLevel() {
        const hasNextLevel = this.levelManager.nextLevel();
        
        if (hasNextLevel) {
            this.loadLevel(this.currentLevel + 1);
        } else {
            // Game completed
            this.showGameCompleteMessage();
        }
    }

    /**
     * Restart current level
     */
    restartLevel() {
        this.loadLevel(this.currentLevel);
    }

    /**
     * Return to level selection or main menu
     */
    returnToMenu() {
        this.changeState(GameState.MAIN_MENU);
        // Reset to first level
        this.loadLevel(0);
    }

    /**
     * Check if physics simulation has settled
     * @returns {boolean} True if physics are settled
     */
    isPhysicsSettled() {
        const allBodies = this.physicsManager.getWorld().bodies;
        const movingBodies = allBodies.filter(body => {
            if (body.isStatic) return false;
            
            const speed = Math.sqrt(body.velocity.x * body.velocity.x + body.velocity.y * body.velocity.y);
            const angularSpeed = Math.abs(body.angularVelocity);
            
            return speed > 0.1 || angularSpeed > 0.05;
        });
        
        return movingBodies.length === 0;
    }

    /**
     * Check for destroyed entities and update score
     */
    checkDestroyedEntities() {
        if (!this.levelEntities) return;

        // Check for newly destroyed blocks
        this.levelEntities.entities.blocks.forEach(block => {
            if (block.destroyed && !block.scoreAwarded) {
                const points = this.scoreManager.calculateBlockScore(block.material);
                this.scoreManager.addScore(points);
                block.scoreAwarded = true;
                
                // Create debris effect
                this.renderer.createDebris(block.material, block.body.position);
                
                // Create floating score effect
                this.renderer.createScoreEffect(block.body.position, points, '#FFD700');
                
                // Play block destruction sound
                this.audioManager.playBlockDestroySound(block.material);
                
                console.log(`Block destroyed: +${points} points`);
            }
        });

        // Check for newly destroyed pigs
        this.levelEntities.entities.pigs.forEach(pig => {
            if (pig.destroyed && !pig.scoreAwarded) {
                const points = this.scoreManager.calculatePigScore();
                this.scoreManager.addScore(points);
                pig.scoreAwarded = true;
                
                // Create explosion effect
                this.renderer.createExplosion(pig.body.position, 1.2, '#90EE90');
                
                // Create floating score effect
                this.renderer.createScoreEffect(pig.body.position, points, '#00FF00');
                
                // Play pig destruction sound and haptic feedback
                this.audioManager.playPigDestroySound();
                this.audioManager.triggerHapticFeedback('destroy');
                
                console.log(`Pig destroyed: +${points} points`);
            }
        });
    }

    /**
     * Render game frame
     * @param {number} deltaTime - Time since last frame
     */
    render(deltaTime) {
        if (!this.renderer) return;

        // Prepare game state for rendering
        const gameState = {
            entities: this.getAllEntities(),
            slingshot: this.inputManager ? this.inputManager.getSlingshotState() : null,
            camera: {
                x: this.camera.x,
                y: this.camera.y,
                target: this.getCameraTarget()
            },
            score: this.scoreManager.currentScore,
            highScore: this.scoreManager.highScore,
            level: this.currentLevel + 1,
            birdsRemaining: this.remainingBirds.length,
            birdTypes: this.getBirdTypeDisplay(),
            gameState: this.currentState,
            performance: this.performanceMonitor.getMetrics()
        };

        this.renderer.render(gameState, deltaTime / 1000); // Convert to seconds
    }

    /**
     * Get all entities for rendering
     * @returns {Array} Array of all game entities
     */
    getAllEntities() {
        if (!this.levelEntities) return [];

        return [
            ...this.levelEntities.entities.birds,
            ...this.levelEntities.entities.blocks,
            ...this.levelEntities.entities.pigs
        ];
    }

    /**
     * Get camera target for following active birds
     * @returns {Object|null} Camera target position
     */
    getCameraTarget() {
        const activeBirds = this.physicsManager ? this.physicsManager.getActiveBirds() : [];
        
        if (activeBirds.length > 0) {
            // Follow the first active bird with smooth interpolation
            const bird = activeBirds[0];
            const birdPos = bird.body.position;
            
            // Add camera bounds to keep important areas visible
            const cameraX = Math.max(200, Math.min(600, birdPos.x));
            const cameraY = Math.max(150, Math.min(450, birdPos.y));
            
            return { x: cameraX, y: cameraY };
        }
        
        // Default camera position focused on slingshot area
        return { x: 400, y: 300 };
    }

    /**
     * Get bird type display for HUD
     * @returns {Array} Array of bird type objects
     */
    getBirdTypeDisplay() {
        const birdTypes = {};
        
        this.remainingBirds.forEach(bird => {
            birdTypes[bird.birdType] = (birdTypes[bird.birdType] || 0) + 1;
        });
        
        return Object.entries(birdTypes).map(([type, count]) => ({ type, count }));
    }

    /**
     * Show error message with comprehensive user guidance
     * @param {string} message - Error message to display
     * @param {Object} options - Error display options
     */
    showError(message, options = {}) {
        console.error(message);
        
        // Announce error to screen readers
        this.announceToScreenReader(`Error: ${message}`, 'assertive');
        
        // Show error in UI if available
        if (this.uiElements.gameOverTitle && this.uiElements.gameOverMessage) {
            this.uiElements.gameOverTitle.textContent = 'Error';
            
            // Provide helpful error messages with guidance
            let errorMessage = message;
            let guidance = '';
            
            if (message.includes('Physics engine')) {
                guidance = ' Please refresh the page and check your internet connection.';
            } else if (message.includes('Failed to load')) {
                guidance = ' Please check your internet connection and try again.';
            } else if (message.includes('Canvas')) {
                guidance = ' Please update your browser to a modern version that supports HTML5.';
            } else {
                guidance = ' Please try refreshing the page or contact support if the problem persists.';
            }
            
            this.uiElements.gameOverMessage.textContent = errorMessage + guidance;
            
            // Hide next level button for errors
            if (this.uiElements.nextLevelBtn) {
                this.uiElements.nextLevelBtn.classList.add('hidden');
                this.uiElements.nextLevelBtn.setAttribute('aria-hidden', 'true');
            }
            
            this.showGameOverScreen(false);
        }
        
        // Log detailed error information for debugging
        const errorDetails = {
            message,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            gameState: this.currentState,
            level: this.currentLevel,
            ...options
        };
        
        console.error('Detailed error information:', errorDetails);
    }

    /**
     * Show game complete message
     */
    showGameCompleteMessage() {
        console.log('Congratulations! You completed all levels!');
        
        if (this.uiElements.gameOverTitle && this.uiElements.gameOverMessage) {
            this.uiElements.gameOverTitle.textContent = 'Congratulations!';
            this.uiElements.gameOverMessage.textContent = 'You completed all levels!';
            
            // Hide next level button
            if (this.uiElements.nextLevelBtn) {
                this.uiElements.nextLevelBtn.classList.add('hidden');
            }
            
            this.showGameOverScreen(true);
        }
    }

    /**
     * Get current game state
     * @returns {string} Current game state
     */
    getCurrentState() {
        return this.currentState;
    }

    /**
     * Get score manager
     * @returns {ScoreManager} Score manager instance
     */
    getScoreManager() {
        return this.scoreManager;
    }

    /**
     * Pause game
     */
    pause() {
        if (this.currentState !== GameState.PAUSED) {
            this.previousState = this.currentState;
            this.changeState(GameState.PAUSED);
            this.stopGameLoop();
        }
    }

    /**
     * Resume game
     */
    resume() {
        if (this.currentState === GameState.PAUSED) {
            this.changeState(this.previousState);
            this.startGameLoop();
        }
    }

    /**
     * Set up audio interaction handler for browser autoplay policy
     */
    setupAudioInteraction() {
        const enableAudio = () => {
            this.audioManager.resumeAudioContext();
            // Remove listeners after first interaction
            document.removeEventListener('click', enableAudio);
            document.removeEventListener('touchstart', enableAudio);
            document.removeEventListener('keydown', enableAudio);
        };

        // Add listeners for user interaction
        document.addEventListener('click', enableAudio);
        document.addEventListener('touchstart', enableAudio);
        document.addEventListener('keydown', enableAudio);
    }

    /**
     * Load game session from storage
     */
    loadGameSession() {
        const session = this.sessionManager.loadSession();
        if (session) {
            console.log('Loading saved session:', session);
            
            // Restore game state
            this.currentLevel = session.currentLevel || 0;
            this.scoreManager.currentScore = session.currentScore || 0;
            
            // Load settings
            const settings = this.sessionManager.loadSettings();
            this.applySettings(settings);
        }
    }

    /**
     * Save current game session
     */
    saveGameSession() {
        const sessionData = {
            currentLevel: this.currentLevel,
            currentScore: this.scoreManager.currentScore,
            gameState: this.currentState,
            timestamp: Date.now()
        };

        this.sessionManager.saveSession(sessionData);
    }

    /**
     * Resume from saved session
     * @returns {boolean} True if resumed from session
     */
    resumeFromSession() {
        const session = this.sessionManager.loadSession();
        if (session && session.currentLevel !== undefined) {
            this.loadLevel(session.currentLevel);
            return true;
        }
        return false;
    }

    /**
     * Apply game settings
     * @param {Object} settings - Settings to apply
     */
    applySettings(settings) {
        if (this.audioManager) {
            this.audioManager.setEnabled(settings.soundEnabled);
            this.audioManager.setHapticEnabled(settings.hapticEnabled);
        }

        // Apply accessibility settings
        if (settings.reducedMotion) {
            document.body.classList.add('reduced-motion');
        }

        if (settings.highContrast) {
            document.body.classList.add('high-contrast');
        }
    }

    /**
     * Update camera position with smooth following
     * @param {number} deltaTime - Time since last frame
     */
    updateCamera(deltaTime) {
        const target = this.getCameraTarget();
        
        // Apply bounds to target
        this.camera.targetX = Math.max(this.camera.bounds.minX, 
            Math.min(this.camera.bounds.maxX, target.x));
        this.camera.targetY = Math.max(this.camera.bounds.minY, 
            Math.min(this.camera.bounds.maxY, target.y));

        // Smooth interpolation
        const smoothing = this.camera.smoothing * (deltaTime / 16.67); // Normalize to 60fps
        this.camera.x += (this.camera.targetX - this.camera.x) * smoothing;
        this.camera.y += (this.camera.targetY - this.camera.y) * smoothing;
    }

    /**
     * Update UI elements with current game state
     */
    updateUI() {
        const scores = this.scoreManager.getScores();
        
        // Update score displays
        if (this.uiElements.currentScore) {
            this.uiElements.currentScore.textContent = scores.current.toLocaleString();
        }
        
        if (this.uiElements.highScore) {
            this.uiElements.highScore.textContent = scores.high.toLocaleString();
        }
        
        // Update level display
        if (this.uiElements.currentLevel) {
            this.uiElements.currentLevel.textContent = (this.currentLevel + 1).toString();
        }
        
        // Update birds count
        if (this.uiElements.birdsCount) {
            this.uiElements.birdsCount.textContent = this.remainingBirds.length.toString();
        }

        // Update pause button text
        if (this.uiElements.pauseBtn) {
            this.uiElements.pauseBtn.textContent = 
                this.currentState === GameState.PAUSED ? 'Resume' : 'Pause';
        }
    }

    /**
     * Handle keyboard shortcuts
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleKeyboardShortcuts(event) {
        switch (event.code) {
            case 'KeyR':
                if (event.ctrlKey || event.metaKey) {
                    event.preventDefault();
                    this.restartLevel();
                }
                break;
            case 'KeyP':
            case 'Space':
                if (this.currentState === GameState.AIMING || this.currentState === GameState.PAUSED) {
                    event.preventDefault();
                    this.togglePause();
                }
                break;
            case 'Escape':
                event.preventDefault();
                if (this.currentState === GameState.PAUSED) {
                    this.resume();
                } else {
                    this.pause();
                }
                break;
        }
    }

    /**
     * Handle window resize
     */
    handleResize() {
        // Responsive canvas is handled in setupResponsiveCanvas
        // This can be extended for additional resize logic
        if (this.renderer && this.renderer.handleResize) {
            this.renderer.handleResize();
        }
    }

    /**
     * Handle visibility change (tab switching)
     */
    handleVisibilityChange() {
        if (document.hidden && this.currentState !== GameState.PAUSED) {
            this.pause();
        }
    }

    /**
     * Toggle pause state
     */
    togglePause() {
        if (this.currentState === GameState.PAUSED) {
            this.resume();
        } else {
            this.pause();
        }
    }

    /**
     * Handle retry button click
     */
    handleRetry() {
        this.hideGameOverScreen();
        this.restartLevel();
    }

    /**
     * Handle next level button click
     */
    handleNextLevel() {
        this.hideGameOverScreen();
        this.nextLevel();
    }

    /**
     * Handle main menu button click
     */
    handleMainMenu() {
        this.hideGameOverScreen();
        this.returnToMenu();
    }

    /**
     * Show game over screen
     * @param {boolean} isWin - True if level was won
     */
    showGameOverScreen(isWin = false) {
        if (!this.uiElements.gameOverScreen) return;

        // Store current focus for restoration later
        this.lastFocusedElement = document.activeElement;

        const title = this.uiElements.gameOverTitle;
        const message = this.uiElements.gameOverMessage;
        const nextLevelBtn = this.uiElements.nextLevelBtn;

        if (title) {
            title.textContent = isWin ? 'Level Complete!' : 'Game Over';
        }

        if (message) {
            if (isWin) {
                const scores = this.scoreManager.getScores();
                message.textContent = `Score: ${scores.level.toLocaleString()}`;
            } else {
                message.textContent = 'Try again!';
            }
        }

        if (nextLevelBtn) {
            if (isWin && this.levelManager.hasNextLevel()) {
                nextLevelBtn.classList.remove('hidden');
                nextLevelBtn.setAttribute('aria-hidden', 'false');
            } else {
                nextLevelBtn.classList.add('hidden');
                nextLevelBtn.setAttribute('aria-hidden', 'true');
            }
        }

        // Show dialog with proper ARIA attributes
        this.uiElements.gameOverScreen.classList.remove('hidden');
        this.uiElements.gameOverScreen.setAttribute('aria-hidden', 'false');
        
        // Focus management for accessibility - focus first available button
        setTimeout(() => {
            if (isWin && nextLevelBtn && !nextLevelBtn.classList.contains('hidden')) {
                nextLevelBtn.focus();
            } else if (this.uiElements.retryBtn) {
                this.uiElements.retryBtn.focus();
            }
        }, 100);
    }

    /**
     * Hide game over screen
     */
    hideGameOverScreen() {
        if (this.uiElements.gameOverScreen) {
            this.uiElements.gameOverScreen.classList.add('hidden');
            this.uiElements.gameOverScreen.setAttribute('aria-hidden', 'true');
        }
        
        // Return focus to previously focused element or canvas
        if (this.lastFocusedElement && document.contains(this.lastFocusedElement)) {
            this.lastFocusedElement.focus();
        } else if (this.canvas) {
            this.canvas.focus();
        }
        
        this.lastFocusedElement = null;
    }

    /**
     * Show loading screen with progress updates
     * @param {string} message - Loading message
     */
    showLoadingScreen(message = 'Loading...') {
        const loadingScreen = document.getElementById('loading-screen');
        const loadingTitle = document.getElementById('loading-title');
        const loadingStatus = document.getElementById('loading-status');
        
        if (loadingScreen) {
            loadingScreen.style.display = 'flex';
            loadingScreen.setAttribute('aria-hidden', 'false');
        }
        
        if (loadingTitle) {
            loadingTitle.textContent = message;
        }
        
        if (loadingStatus) {
            loadingStatus.textContent = 'Initializing...';
        }
        
        // Announce loading to screen readers
        this.announceToScreenReader(`${message} Please wait.`, 'polite');
    }

    /**
     * Update loading progress
     * @param {number} progress - Progress percentage (0-100)
     * @param {string} message - Status message
     */
    updateLoadingProgress(progress, message) {
        const loadingProgress = document.getElementById('loading-progress');
        const loadingBar = loadingProgress?.parentElement;
        const loadingStatus = document.getElementById('loading-status');
        
        if (loadingProgress) {
            loadingProgress.style.width = `${progress}%`;
        }
        
        if (loadingBar) {
            loadingBar.setAttribute('aria-valuenow', progress);
        }
        
        if (loadingStatus) {
            loadingStatus.textContent = message;
        }
        
        // Announce major progress milestones
        if (progress % 25 === 0 && progress > 0) {
            this.announceToScreenReader(`Loading ${progress}% complete`, 'polite');
        }
    }

    /**
     * Hide loading screen
     */
    hideLoadingScreen() {
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen) {
            loadingScreen.style.display = 'none';
            loadingScreen.setAttribute('aria-hidden', 'true');
        }
        
        // Announce completion
        this.announceToScreenReader('Game loaded successfully', 'polite');
        
        // Focus on canvas for immediate gameplay
        if (this.canvas) {
            this.canvas.focus();
        }
    }

    /**
     * Toggle color-blind friendly mode
     */
    toggleColorBlindMode() {
        const isEnabled = document.body.classList.toggle('colorblind-mode');
        this.accessibilitySettings.colorBlindMode = isEnabled;
        
        // Save preference
        localStorage.setItem('angryBirds_colorBlindMode', isEnabled.toString());
        
        // Announce change
        const message = isEnabled ? 'Color-blind friendly mode enabled' : 'Color-blind friendly mode disabled';
        this.announceToScreenReader(message, 'polite');
        
        return isEnabled;
    }

    /**
     * Get accessibility settings
     * @returns {Object} Current accessibility settings
     */
    getAccessibilitySettings() {
        return { ...this.accessibilitySettings };
    }

    /**
     * Apply accessibility settings
     * @param {Object} settings - Settings to apply
     */
    applyAccessibilitySettings(settings) {
        if (settings.colorBlindMode !== undefined) {
            document.body.classList.toggle('colorblind-mode', settings.colorBlindMode);
            this.accessibilitySettings.colorBlindMode = settings.colorBlindMode;
        }
        
        if (settings.highContrast !== undefined) {
            document.body.classList.toggle('high-contrast', settings.highContrast);
            this.accessibilitySettings.highContrast = settings.highContrast;
        }
        
        if (settings.reducedMotion !== undefined) {
            document.body.classList.toggle('reduced-motion', settings.reducedMotion);
            this.accessibilitySettings.reducedMotion = settings.reducedMotion;
        }
        
        // Save settings
        localStorage.setItem('angryBirds_accessibilitySettings', JSON.stringify(this.accessibilitySettings));
    }

    /**
     * Set up accessibility panel functionality
     */
    setupAccessibilityPanel() {
        const panel = document.getElementById('accessibility-panel');
        const saveBtn = document.getElementById('accessibility-save');
        const cancelBtn = document.getElementById('accessibility-cancel');
        
        if (saveBtn) {
            saveBtn.addEventListener('click', () => this.saveAccessibilitySettings());
        }
        
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.hideAccessibilityPanel());
        }
        
        // Load saved settings
        this.loadAccessibilitySettings();
    }

    /**
     * Show accessibility settings panel
     */
    showAccessibilityPanel() {
        const panel = document.getElementById('accessibility-panel');
        if (!panel) return;

        // Store current focus
        this.lastFocusedElement = document.activeElement;

        // Update checkboxes with current settings
        this.updateAccessibilityCheckboxes();

        // Show panel
        panel.classList.remove('hidden');
        panel.setAttribute('aria-hidden', 'false');

        // Focus first checkbox
        const firstCheckbox = panel.querySelector('input[type="checkbox"]');
        if (firstCheckbox) {
            setTimeout(() => firstCheckbox.focus(), 100);
        }

        // Announce to screen readers
        this.announceToScreenReader('Accessibility settings panel opened', 'polite');
    }

    /**
     * Hide accessibility settings panel
     */
    hideAccessibilityPanel() {
        const panel = document.getElementById('accessibility-panel');
        if (!panel) return;

        panel.classList.add('hidden');
        panel.setAttribute('aria-hidden', 'true');

        // Restore focus
        if (this.lastFocusedElement && document.contains(this.lastFocusedElement)) {
            this.lastFocusedElement.focus();
        }

        this.lastFocusedElement = null;
    }

    /**
     * Update accessibility checkboxes with current settings
     */
    updateAccessibilityCheckboxes() {
        const colorBlindToggle = document.getElementById('colorblind-toggle');
        const highContrastToggle = document.getElementById('high-contrast-toggle');
        const reducedMotionToggle = document.getElementById('reduced-motion-toggle');
        const screenReaderToggle = document.getElementById('screen-reader-toggle');

        if (colorBlindToggle) {
            colorBlindToggle.checked = this.accessibilitySettings.colorBlindMode;
        }

        if (highContrastToggle) {
            highContrastToggle.checked = this.accessibilitySettings.highContrast;
        }

        if (reducedMotionToggle) {
            reducedMotionToggle.checked = this.accessibilitySettings.reducedMotion;
        }

        if (screenReaderToggle) {
            screenReaderToggle.checked = this.accessibilitySettings.screenReaderMode;
        }
    }

    /**
     * Save accessibility settings from panel
     */
    saveAccessibilitySettings() {
        const colorBlindToggle = document.getElementById('colorblind-toggle');
        const highContrastToggle = document.getElementById('high-contrast-toggle');
        const reducedMotionToggle = document.getElementById('reduced-motion-toggle');
        const screenReaderToggle = document.getElementById('screen-reader-toggle');

        const newSettings = {
            colorBlindMode: colorBlindToggle?.checked || false,
            highContrast: highContrastToggle?.checked || false,
            reducedMotion: reducedMotionToggle?.checked || false,
            screenReaderMode: screenReaderToggle?.checked || false
        };

        // Apply settings
        this.applyAccessibilitySettings(newSettings);

        // Announce changes
        const changes = [];
        if (newSettings.colorBlindMode !== this.accessibilitySettings.colorBlindMode) {
            changes.push(newSettings.colorBlindMode ? 'Color-blind mode enabled' : 'Color-blind mode disabled');
        }
        if (newSettings.highContrast !== this.accessibilitySettings.highContrast) {
            changes.push(newSettings.highContrast ? 'High contrast enabled' : 'High contrast disabled');
        }
        if (newSettings.reducedMotion !== this.accessibilitySettings.reducedMotion) {
            changes.push(newSettings.reducedMotion ? 'Reduced motion enabled' : 'Reduced motion disabled');
        }
        if (newSettings.screenReaderMode !== this.accessibilitySettings.screenReaderMode) {
            changes.push(newSettings.screenReaderMode ? 'Enhanced screen reader support enabled' : 'Enhanced screen reader support disabled');
        }

        if (changes.length > 0) {
            this.announceToScreenReader(`Settings saved. ${changes.join('. ')}`, 'assertive');
        } else {
            this.announceToScreenReader('Settings saved', 'polite');
        }

        // Update internal settings
        this.accessibilitySettings = { ...newSettings };

        // Hide panel
        this.hideAccessibilityPanel();
    }

    /**
     * Load accessibility settings from storage
     */
    loadAccessibilitySettings() {
        try {
            const saved = localStorage.getItem('angryBirds_accessibilitySettings');
            if (saved) {
                const settings = JSON.parse(saved);
                this.applyAccessibilitySettings(settings);
                this.accessibilitySettings = { ...this.accessibilitySettings, ...settings };
            }
        } catch (error) {
            console.warn('Failed to load accessibility settings:', error);
        }
    }

    /**
     * Clean up game resources
     */
    destroy() {
        this.stopGameLoop();
        
        // Save session before cleanup
        this.saveGameSession();
        
        if (this.inputManager) {
            this.inputManager.destroy();
        }
        
        if (this.audioManager) {
            this.audioManager.destroy();
        }

        // Remove event listeners
        window.removeEventListener('resize', this.handleResize);
        document.removeEventListener('visibilitychange', this.handleVisibilityChange);
        document.removeEventListener('keydown', this.handleKeyboardShortcuts);
    }
}

// Classes are now available globally (no exports needed for script tags)
// Initialization is handled by index.html