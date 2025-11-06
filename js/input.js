/**
 * Input System Module - Unified input handling for mouse, touch, and keyboard
 * Handles slingshot mechanics, trajectory preview, and accessibility controls
 */

/**
 * Manages slingshot aiming and launching mechanics
 */
class SlingshotController {
    constructor(canvas, renderer) {
        this.canvas = canvas;
        this.renderer = renderer;
        
        // Slingshot configuration
        this.basePosition = { x: 100, y: 505 }; // Base position in world coordinates (corrected to match bird position)
        this.maxPullDistance = 100; // Maximum pull distance
        this.minLaunchForce = 5; // Minimum force for launch (increased from test version)
        this.maxLaunchForce = 50; // Maximum launch force (increased from test version)
        
        // Current state
        this.isAiming = false;
        this.currentBirdPosition = null;
        this.pullVector = { x: 0, y: 0 };
        this.trajectory = [];
        
        // Bird reference
        this.currentBird = null;
    }

    /**
     * Start aiming process - EXACT FROM SIMPLE TEST
     * @param {Object} position - World position where aiming started
     * @param {Object} bird - Bird entity to launch
     */
    startAiming(position, bird) {
        if (!bird || bird.launched) return false;
        
        this.isAiming = true;
        this.currentBird = bird;
        this.currentBirdPosition = { ...this.basePosition };
        
        // Make bird static while aiming to prevent physics interference - FROM SIMPLE TEST
        if (window.Matter && window.Matter.Body && bird.body) {
            window.Matter.Body.setStatic(bird.body, true);
        }
        
        return true;
    }

    /**
     * Update aim position during drag - EXACT FROM SIMPLE TEST
     * @param {Object} position - Current world position
     */
    updateAim(position) {
        if (!this.isAiming || !this.currentBird) return;
        
        // Calculate pull from slingshot center - EXACT FROM SIMPLE TEST
        const slingshotX = this.basePosition.x;
        const slingshotY = this.basePosition.y;
        
        // Calculate pull vector (how far we're pulling back) - EXACT FROM SIMPLE TEST
        let pullX = position.x - slingshotX;
        let pullY = position.y - slingshotY;
        
        // Limit pull distance to make it more realistic - EXACT FROM SIMPLE TEST
        const maxPull = 100;
        const pullDistance = Math.sqrt(pullX * pullX + pullY * pullY);
        
        if (pullDistance > maxPull) {
            pullX = (pullX / pullDistance) * maxPull;
            pullY = (pullY / pullDistance) * maxPull;
        }
        
        // Prevent bird from going too far forward (unrealistic) - EXACT FROM SIMPLE TEST
        if (pullX > 50) pullX = 50;
        
        // Update bird position (bird moves with the pull) - EXACT FROM SIMPLE TEST
        if (window.Matter && window.Matter.Body && this.currentBird.body) {
            try {
                window.Matter.Body.setPosition(this.currentBird.body, {
                    x: slingshotX + pullX,
                    y: slingshotY + pullY
                });
                
                // Store pull vector for launch calculation
                this.pullVector.x = pullX;
                this.pullVector.y = pullY;
                
                // Update current bird position for rendering
                this.currentBirdPosition = {
                    x: slingshotX + pullX,
                    y: slingshotY + pullY
                };
            } catch (error) {
                console.warn('Error updating bird position:', error);
            }
        }
        
        // Calculate trajectory preview
        this.calculateTrajectory();
    }

    /**
     * Calculate trajectory preview based on current pull
     */
    calculateTrajectory() {
        if (!this.isAiming) {
            this.trajectory = [];
            return;
        }
        
        const launchVelocity = this.calculateLaunchVelocity();
        const gravity = 0.8; // Match physics engine gravity
        const timeStep = 0.1;
        const maxPoints = 20;
        
        this.trajectory = [];
        
        let x = this.currentBirdPosition.x;
        let y = this.currentBirdPosition.y;
        let vx = launchVelocity.x;
        let vy = launchVelocity.y;
        
        for (let i = 0; i < maxPoints; i++) {
            this.trajectory.push({ x, y });
            
            // Update position
            x += vx * timeStep;
            y += vy * timeStep;
            
            // Apply gravity
            vy += gravity * timeStep;
            
            // Stop if trajectory goes too far down or off screen
            if (y > this.basePosition.y + 200 || x > 1000) break;
        }
    }

    /**
     * Calculate launch velocity based on pull vector
     * @returns {Object} Velocity vector {x, y}
     */
    calculateLaunchVelocity() {
        // EXACT CALCULATION FROM SIMPLE TEST
        const pullDistance = Math.sqrt(this.pullVector.x ** 2 + this.pullVector.y ** 2);
        
        if (pullDistance === 0) {
            console.log('No pull distance - returning zero velocity');
            return { x: 0, y: 0 };
        }
        
        // Launch force is opposite to pull direction (slingshot physics) - EXACT FROM SIMPLE TEST
        const forceMultiplier = 0.0008;
        const launchForceX = -this.pullVector.x * forceMultiplier;
        const launchForceY = -this.pullVector.y * forceMultiplier;
        
        const velocity = {
            x: launchForceX * 1000,
            y: launchForceY * 1000
        };
        
        console.log('Slingshot: Pull vector:', this.pullVector);
        console.log('Slingshot: Calculated velocity:', velocity);
        
        // EXACT FROM SIMPLE TEST
        return velocity;
    }

    /**
     * Release bird and launch
     * @returns {Object|null} Launch velocity or null if invalid launch
     */
    releaseBird() {
        if (!this.isAiming || !this.currentBird) return null;
        
        const launchVelocity = this.calculateLaunchVelocity();
        const pullDistance = Math.sqrt(this.pullVector.x ** 2 + this.pullVector.y ** 2);
        
        // Check minimum pull distance for valid launch - EXACT FROM SIMPLE TEST
        if (pullDistance > 10) { // Minimum pull distance
            // Make bird dynamic again for launch - EXACT FROM SIMPLE TEST
            if (window.Matter && window.Matter.Body && this.currentBird.body) {
                try {
                    window.Matter.Body.setStatic(this.currentBird.body, false);
                } catch (error) {
                    console.error('Error making bird dynamic:', error);
                }
            }
            
            // Mark bird as launched
            this.currentBird.launched = true;
            
            // Reset state
            this.isAiming = false;
            this.currentBird = null;
            this.currentBirdPosition = null;
            this.pullVector = { x: 0, y: 0 };
            this.trajectory = [];
            
            return launchVelocity;
        } else {
            // Not enough force, return bird to original position - EXACT FROM SIMPLE TEST
            if (window.Matter && window.Matter.Body && this.currentBird.body) {
                try {
                    window.Matter.Body.setPosition(this.currentBird.body, this.basePosition);
                    window.Matter.Body.setStatic(this.currentBird.body, false);
                } catch (error) {
                    console.error('Error resetting bird position:', error);
                }
            }
            this.cancelAiming();
            return null;
        }
    }

    /**
     * Cancel aiming without launching
     */
    cancelAiming() {
        this.isAiming = false;
        this.currentBird = null;
        this.currentBirdPosition = null;
        this.pullVector = { x: 0, y: 0 };
        this.trajectory = [];
    }

    /**
     * Get current slingshot state for rendering
     * @returns {Object} Slingshot state
     */
    getSlingshotState() {
        return {
            aiming: this.isAiming,
            birdPosition: this.currentBirdPosition,
            trajectory: this.trajectory,
            pullDistance: Math.sqrt(this.pullVector.x * this.pullVector.x + this.pullVector.y * this.pullVector.y),
            maxPullDistance: this.maxPullDistance
        };
    }

    /**
     * Check if position is within slingshot interaction area
     * @param {Object} position - World position to check
     * @returns {boolean} True if within slingshot area
     */
    isInSlingshotArea(position) {
        const distance = Math.sqrt(
            Math.pow(position.x - this.basePosition.x, 2) + 
            Math.pow(position.y - this.basePosition.y, 2)
        );
        return distance <= this.maxPullDistance + 20; // Add some tolerance
    }
}

/**
 * Main input manager for unified input handling
 */
class InputManager {
    constructor(canvas, renderer) {
        this.canvas = canvas;
        this.renderer = renderer;
        this.slingshotController = new SlingshotController(canvas, renderer);
        
        // Input state tracking
        this.isPointerDown = false;
        this.lastPointerPosition = null;
        this.keyboardState = {};
        
        // Keyboard aiming state
        this.keyboardAiming = false;
        this.keyboardAimAngle = -Math.PI / 4; // Default 45 degrees up
        this.keyboardAimPower = 0.5; // Default 50% power
        
        // Event callbacks
        this.onBirdLaunch = null; // Callback for when bird is launched
        this.onSpecialActivate = null; // Callback for special ability activation
        
        this.setupEventListeners();
    }

    /**
     * Set up all input event listeners
     */
    setupEventListeners() {
        // Mouse events
        this.canvas.addEventListener('mousedown', this.handlePointerDown.bind(this));
        this.canvas.addEventListener('mousemove', this.handlePointerMove.bind(this));
        this.canvas.addEventListener('mouseup', this.handlePointerUp.bind(this));
        this.canvas.addEventListener('click', this.handleClick.bind(this));
        
        // Touch events
        this.canvas.addEventListener('touchstart', this.handleTouchStart.bind(this));
        this.canvas.addEventListener('touchmove', this.handleTouchMove.bind(this));
        this.canvas.addEventListener('touchend', this.handleTouchEnd.bind(this));
        
        // Prevent default touch behaviors
        this.canvas.addEventListener('touchstart', this.preventDefaultTouch.bind(this));
        this.canvas.addEventListener('touchmove', this.preventDefaultTouch.bind(this));
        this.canvas.addEventListener('touchend', this.preventDefaultTouch.bind(this));
        
        // Keyboard events
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        document.addEventListener('keyup', this.handleKeyUp.bind(this));
        
        // Context menu prevention
        this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    /**
     * Handle pointer down events (mouse/touch start)
     * @param {Event} event - Pointer event
     */
    handlePointerDown(event) {
        if (!this.currentBird || this.currentBird.launched) return;
        
        // Get canvas position directly like simple test
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        // Check if clicking near bird (larger area for easier interaction) - EXACT FROM SIMPLE TEST
        const birdPos = this.currentBird.body.position;
        const distance = Math.sqrt((x - birdPos.x) ** 2 + (y - birdPos.y) ** 2);
        
        if (distance < 50) { // Larger click area - EXACT FROM SIMPLE TEST
            this.isPointerDown = true;
            this.lastPointerPosition = { x, y };
            
            // Start aiming - EXACT FROM SIMPLE TEST
            this.slingshotController.startAiming({ x, y }, this.currentBird);
            console.log('Aim and release to launch the bird!');
        }
    }

    /**
     * Handle pointer move events (mouse/touch move)
     * @param {Event} event - Pointer event
     */
    handlePointerMove(event) {
        if (!this.isPointerDown || !this.currentBird || this.currentBird.launched) return;
        
        // Get canvas position directly like simple test - EXACT FROM SIMPLE TEST
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        this.lastPointerPosition = { x, y };
        this.slingshotController.updateAim({ x, y });
    }

    /**
     * Handle pointer up events (mouse/touch end)
     * @param {Event} event - Pointer event
     */
    handlePointerUp(event) {
        if (!this.isPointerDown) return;
        
        this.isPointerDown = false;
        
        const launchVelocity = this.slingshotController.releaseBird();
        console.log('Launch velocity calculated:', launchVelocity);
        if (launchVelocity && this.onBirdLaunch) {
            console.log('Calling launch callback with bird:', this.currentBird);
            this.onBirdLaunch(this.currentBird, launchVelocity);
        } else {
            console.log('No launch - velocity or callback missing');
        }
        
        this.lastPointerPosition = null;
    }

    /**
     * Handle click events for ability activation
     * @param {MouseEvent} event - Click event
     */
    handleClick(event) {
        // Only activate ability if bird is flying and not aiming
        if (!this.slingshotController.isAiming && this.currentBird && this.currentBird.launched && !this.currentBird.specialUsed) {
            this.activateSpecialAbility();
        }
    }

    /**
     * Handle touch start events
     * @param {TouchEvent} event - Touch event
     */
    handleTouchStart(event) {
        if (event.touches.length === 1) {
            const touch = event.touches[0];
            this.handlePointerDown(touch);
        }
    }

    /**
     * Handle touch move events
     * @param {TouchEvent} event - Touch event
     */
    handleTouchMove(event) {
        if (event.touches.length === 1) {
            const touch = event.touches[0];
            this.handlePointerMove(touch);
        }
    }

    /**
     * Handle touch end events
     * @param {TouchEvent} event - Touch event
     */
    handleTouchEnd(event) {
        if (event.changedTouches.length === 1) {
            const touch = event.changedTouches[0];
            this.handlePointerUp(touch);
        }
    }

    /**
     * Prevent default touch behaviors
     * @param {TouchEvent} event - Touch event
     */
    preventDefaultTouch(event) {
        event.preventDefault();
    }

    /**
     * Handle keyboard down events
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleKeyDown(event) {
        this.keyboardState[event.code] = true;
        
        switch (event.code) {
            case 'ArrowLeft':
                this.adjustKeyboardAim(-0.05, 0);
                event.preventDefault();
                break;
            case 'ArrowRight':
                this.adjustKeyboardAim(0.05, 0);
                event.preventDefault();
                break;
            case 'ArrowUp':
                this.adjustKeyboardAim(0, 0.05);
                event.preventDefault();
                break;
            case 'ArrowDown':
                this.adjustKeyboardAim(0, -0.05);
                event.preventDefault();
                break;
            case 'Space':
                // Use space for both launching and ability activation
                if (this.keyboardAiming) {
                    this.handleKeyboardLaunch();
                } else {
                    this.activateSpecialAbility();
                }
                event.preventDefault();
                break;
            case 'Enter':
                this.activateSpecialAbility();
                event.preventDefault();
                break;
            case 'Escape':
                this.cancelKeyboardAiming();
                event.preventDefault();
                break;
        }
    }

    /**
     * Handle keyboard up events
     * @param {KeyboardEvent} event - Keyboard event
     */
    handleKeyUp(event) {
        this.keyboardState[event.code] = false;
    }

    /**
     * Adjust keyboard aiming parameters
     * @param {number} angleChange - Change in aim angle
     * @param {number} powerChange - Change in aim power
     */
    adjustKeyboardAim(angleChange, powerChange) {
        if (!this.currentBird || this.currentBird.launched) return;
        
        this.keyboardAiming = true;
        
        // Adjust angle (clamp between -π and 0 for upward shots)
        this.keyboardAimAngle += angleChange;
        this.keyboardAimAngle = Math.max(-Math.PI, Math.min(0, this.keyboardAimAngle));
        
        // Adjust power (clamp between 0 and 1)
        this.keyboardAimPower += powerChange;
        this.keyboardAimPower = Math.max(0, Math.min(1, this.keyboardAimPower));
        
        // Update slingshot visualization
        this.updateKeyboardAiming();
    }

    /**
     * Update slingshot state for keyboard aiming
     */
    updateKeyboardAiming() {
        if (!this.keyboardAiming) return;
        
        const pullDistance = this.keyboardAimPower * this.slingshotController.maxPullDistance;
        const pullX = Math.cos(this.keyboardAimAngle) * pullDistance;
        const pullY = Math.sin(this.keyboardAimAngle) * pullDistance;
        
        const aimPosition = {
            x: this.slingshotController.basePosition.x + pullX,
            y: this.slingshotController.basePosition.y + pullY
        };
        
        this.slingshotController.startAiming(aimPosition, this.currentBird);
        this.slingshotController.updateAim(aimPosition);
    }

    /**
     * Handle keyboard launch
     */
    handleKeyboardLaunch() {
        if (!this.keyboardAiming || !this.currentBird) return;
        
        const launchVelocity = this.slingshotController.releaseBird();
        if (launchVelocity && this.onBirdLaunch) {
            this.onBirdLaunch(this.currentBird, launchVelocity);
        }
        
        this.keyboardAiming = false;
    }

    /**
     * Cancel keyboard aiming
     */
    cancelKeyboardAiming() {
        this.keyboardAiming = false;
        this.slingshotController.cancelAiming();
    }

    /**
     * Activate special ability for current bird
     */
    activateSpecialAbility() {
        if (this.currentBird && this.currentBird.launched && !this.currentBird.specialUsed && this.onSpecialActivate) {
            this.onSpecialActivate(this.currentBird);
        }
    }

    /**
     * Get pointer position from event (normalized for mouse/touch)
     * @param {Event} event - Mouse or touch event
     * @returns {Object} Position {x, y}
     */
    getPointerPosition(event) {
        const rect = this.canvas.getBoundingClientRect();
        
        // Handle both mouse and touch events
        const clientX = event.clientX !== undefined ? event.clientX : event.pageX;
        const clientY = event.clientY !== undefined ? event.clientY : event.pageY;
        
        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    }

    /**
     * Calculate launch vector from drag input
     * @param {Object} startPos - Start position
     * @param {Object} endPos - End position
     * @returns {Object} Launch vector {x, y, magnitude}
     */
    calculateLaunchVector(startPos, endPos) {
        const deltaX = endPos.x - startPos.x;
        const deltaY = endPos.y - startPos.y;
        const magnitude = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
        
        return {
            x: deltaX,
            y: deltaY,
            magnitude: magnitude
        };
    }

    /**
     * Set current bird for input handling
     * @param {Object} bird - Bird entity
     */
    setCurrentBird(bird) {
        this.currentBird = bird;
    }

    /**
     * Get current slingshot state
     * @returns {Object} Slingshot state
     */
    getSlingshotState() {
        return this.slingshotController.getSlingshotState();
    }

    /**
     * Check if currently aiming
     * @returns {boolean} True if aiming
     */
    isAiming() {
        return this.slingshotController.isAiming || this.keyboardAiming;
    }

    /**
     * Set callback for bird launch events
     * @param {Function} callback - Launch callback function
     */
    setLaunchCallback(callback) {
        this.onBirdLaunch = callback;
    }

    /**
     * Set callback for special ability activation
     * @param {Function} callback - Special ability callback function
     */
    setSpecialCallback(callback) {
        this.onSpecialActivate = callback;
    }

    /**
     * Clean up event listeners
     */
    destroy() {
        // Remove mouse events
        this.canvas.removeEventListener('mousedown', this.handlePointerDown);
        this.canvas.removeEventListener('mousemove', this.handlePointerMove);
        this.canvas.removeEventListener('mouseup', this.handlePointerUp);
        
        // Remove touch events
        this.canvas.removeEventListener('touchstart', this.handleTouchStart);
        this.canvas.removeEventListener('touchmove', this.handleTouchMove);
        this.canvas.removeEventListener('touchend', this.handleTouchEnd);
        
        // Remove keyboard events
        document.removeEventListener('keydown', this.handleKeyDown);
        document.removeEventListener('keyup', this.handleKeyUp);
    }
}

// Classes are now available globally (no exports needed for script tags)