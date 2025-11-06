/**
 * UI and Rendering System Module - HTML5 Canvas rendering and visual effects
 * Handles canvas drawing, responsive scaling, particle effects, and HUD management
 */

/**
 * Particle system for explosion and debris effects
 */
class ParticleSystem {
    constructor() {
        this.particles = [];
        this.maxParticles = 100;
        this.optimized = false;
    }

    /**
     * Create explosion effect at position
     * @param {Object} position - {x, y} position
     * @param {number} intensity - Explosion intensity (0-1)
     * @param {string} color - Particle color
     */
    createExplosion(position, intensity = 1, color = '#ff6b35') {
        const particleCount = Math.floor(10 * intensity);
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.5;
            const speed = (2 + Math.random() * 3) * intensity;
            
            this.particles.push({
                x: position.x,
                y: position.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 1.0,
                maxLife: 0.5 + Math.random() * 0.5,
                size: 2 + Math.random() * 4,
                color: color,
                gravity: 0.1
            });
        }
        
        // Remove excess particles
        if (this.particles.length > this.maxParticles) {
            this.particles.splice(0, this.particles.length - this.maxParticles);
        }
    }

    /**
     * Create debris effect for destroyed blocks
     * @param {string} material - Block material type
     * @param {Object} position - {x, y} position
     * @param {Object} size - {width, height} original block size
     */
    createDebris(material, position, size) {
        const colors = {
            wood: '#8B4513',
            ice: '#87CEEB',
            stone: '#696969'
        };
        
        const debrisCount = 6;
        const color = colors[material] || '#8B4513';
        
        for (let i = 0; i < debrisCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 2;
            
            this.particles.push({
                x: position.x + (Math.random() - 0.5) * size.width,
                y: position.y + (Math.random() - 0.5) * size.height,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1, // Initial upward velocity
                life: 1.0,
                maxLife: 1.0 + Math.random() * 1.0,
                size: 2 + Math.random() * 3,
                color: color,
                gravity: 0.15,
                rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.2
            });
        }
    }

    /**
     * Update particle system
     * @param {number} deltaTime - Time step in seconds
     */
    update(deltaTime) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            
            // Update position
            particle.x += particle.vx;
            particle.y += particle.vy;
            
            // Apply gravity
            particle.vy += particle.gravity;
            
            // Update rotation if applicable
            if (particle.rotation !== undefined) {
                particle.rotation += particle.rotationSpeed;
            }
            
            // Update life
            particle.life -= deltaTime / particle.maxLife;
            
            // Remove dead particles
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    /**
     * Render all particles
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     */
    render(ctx) {
        ctx.save();
        
        this.particles.forEach(particle => {
            const alpha = Math.max(0, particle.life);
            ctx.globalAlpha = alpha;
            
            ctx.fillStyle = particle.color;
            
            if (particle.rotation !== undefined) {
                ctx.save();
                ctx.translate(particle.x, particle.y);
                ctx.rotate(particle.rotation);
                ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
                ctx.restore();
            } else {
                ctx.beginPath();
                ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        ctx.restore();
    }

    /**
     * Clear all particles
     */
    clear() {
        this.particles = [];
    }

    /**
     * Get current particle count
     * @returns {number} Number of active particles
     */
    getParticleCount() {
        return this.particles.length;
    }
}

/**
 * Main renderer class for HTML5 Canvas drawing
 */
class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particleSystem = new ParticleSystem();
        
        // Viewport and scaling
        this.baseWidth = 800;
        this.baseHeight = 600;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        
        // Camera system
        this.camera = {
            x: 0,
            y: 0,
            targetX: 0,
            targetY: 0,
            smoothing: 0.1
        };
        
        // HUD elements
        this.hudElements = {
            score: 0,
            highScore: 0,
            level: 1,
            birdsRemaining: 3
        };
        
        this.initializeCanvas();
        this.setupEventListeners();
    }

    /**
     * Initialize canvas with proper scaling
     */
    initializeCanvas() {
        this.updateCanvasSize();
        
        // Set canvas properties for crisp rendering
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
    }

    /**
     * Set up event listeners for responsive design
     */
    setupEventListeners() {
        window.addEventListener('resize', () => {
            this.updateCanvasSize();
        });
    }

    /**
     * Update canvas size and scaling for responsive design
     */
    updateCanvasSize() {
        const container = this.canvas.parentElement;
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;
        
        // Calculate scale to fit while maintaining aspect ratio
        const scaleX = containerWidth / this.baseWidth;
        const scaleY = containerHeight / this.baseHeight;
        this.scale = Math.min(scaleX, scaleY);
        
        // Calculate actual canvas size
        const canvasWidth = this.baseWidth * this.scale;
        const canvasHeight = this.baseHeight * this.scale;
        
        // Set canvas size
        this.canvas.width = canvasWidth;
        this.canvas.height = canvasHeight;
        
        // Calculate centering offsets
        this.offsetX = (containerWidth - canvasWidth) / 2;
        this.offsetY = (containerHeight - canvasHeight) / 2;
        
        // Update canvas style
        this.canvas.style.left = `${this.offsetX}px`;
        this.canvas.style.top = `${this.offsetY}px`;
        
        console.log(`Canvas resized: ${canvasWidth}x${canvasHeight}, scale: ${this.scale}`);
    }

    /**
     * Convert screen coordinates to world coordinates
     * @param {number} screenX - Screen X coordinate
     * @param {number} screenY - Screen Y coordinate
     * @returns {Object} World coordinates {x, y}
     */
    screenToWorld(screenX, screenY) {
        const rect = this.canvas.getBoundingClientRect();
        const canvasX = screenX - rect.left;
        const canvasY = screenY - rect.top;
        
        return {
            x: (canvasX / this.scale) + this.camera.x,
            y: (canvasY / this.scale) + this.camera.y
        };
    }

    /**
     * Convert world coordinates to screen coordinates
     * @param {number} worldX - World X coordinate
     * @param {number} worldY - World Y coordinate
     * @returns {Object} Screen coordinates {x, y}
     */
    worldToScreen(worldX, worldY) {
        return {
            x: (worldX - this.camera.x) * this.scale,
            y: (worldY - this.camera.y) * this.scale
        };
    }

    /**
     * Update camera position with smooth following
     * @param {Object} target - Target position {x, y}
     */
    updateCamera(target) {
        if (target) {
            this.camera.targetX = target.x - this.baseWidth / 2;
            this.camera.targetY = target.y - this.baseHeight / 2;
        }
        
        // Smooth camera movement
        this.camera.x += (this.camera.targetX - this.camera.x) * this.camera.smoothing;
        this.camera.y += (this.camera.targetY - this.camera.y) * this.camera.smoothing;
        
        // Clamp camera to reasonable bounds
        this.camera.x = Math.max(-200, Math.min(1000, this.camera.x));
        this.camera.y = Math.max(-100, Math.min(200, this.camera.y));
    }

    /**
     * Clear canvas and draw background
     */
    clearCanvas() {
        this.ctx.save();
        
        // Clear entire canvas
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw sky gradient background
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#87CEEB'); // Sky blue
        gradient.addColorStop(1, '#98FB98'); // Light green
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.restore();
    }

    /**
     * Draw ground and static environment elements
     */
    drawEnvironment() {
        this.ctx.save();
        this.ctx.scale(this.scale, this.scale);
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        // Draw ground
        this.ctx.fillStyle = '#8B4513'; // Brown ground
        this.ctx.fillRect(-500, this.baseHeight - 50, 2000, 100);
        
        // Draw grass on ground
        this.ctx.fillStyle = '#228B22';
        this.ctx.fillRect(-500, this.baseHeight - 60, 2000, 20);
        
        // Draw slingshot base
        this.drawSlingshotBase();
        
        this.ctx.restore();
    }

    /**
     * Draw slingshot base structure
     */
    drawSlingshotBase() {
        const baseX = 100;
        const baseY = this.baseHeight - 60;
        
        this.ctx.save();
        
        // Base platform
        this.ctx.fillStyle = '#654321';
        this.ctx.fillRect(baseX - 30, baseY - 10, 60, 30);
        
        // Stem (angled slightly back)
        this.ctx.fillStyle = '#8B4513';
        this.ctx.translate(baseX, baseY - 30);
        this.ctx.rotate(-0.1); // Slight backward angle
        this.ctx.fillRect(-4, -20, 8, 40);
        this.ctx.restore();
        
        // Left post (angled outward)
        this.ctx.save();
        this.ctx.translate(85, baseY - 65);
        this.ctx.rotate(-0.5); // Angle outward
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(-4, -17.5, 8, 35);
        this.ctx.restore();
        
        // Right post (angled outward)
        this.ctx.save();
        this.ctx.translate(115, baseY - 65);
        this.ctx.rotate(0.5); // Angle outward
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(-4, -17.5, 8, 35);
        this.ctx.restore();
    }

    /**
     * Draw slingshot with elastic band and bird
     * @param {Object} slingshotState - Current slingshot state
     */
    drawSlingshot(slingshotState) {
        if (!slingshotState) return;
        
        this.ctx.save();
        this.ctx.scale(this.scale, this.scale);
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        const baseX = 100;
        const baseY = this.baseHeight - 60;
        const leftPostX = 85; // Match angled Y-shaped slingshot
        const rightPostX = 115; // Match angled Y-shaped slingshot
        const postTopY = baseY - 82; // Adjusted for angled posts
        
        if (slingshotState.aiming && slingshotState.birdPosition) {
            // Draw elastic bands
            this.ctx.strokeStyle = '#8B4513';
            this.ctx.lineWidth = 3;
            
            this.ctx.beginPath();
            this.ctx.moveTo(leftPostX, postTopY);
            this.ctx.lineTo(slingshotState.birdPosition.x, slingshotState.birdPosition.y);
            this.ctx.lineTo(rightPostX, postTopY);
            this.ctx.stroke();
            
            // Draw trajectory preview if available
            if (slingshotState.trajectory) {
                this.drawTrajectoryPreview(slingshotState.trajectory);
            }
        }
        
        this.ctx.restore();
    }

    /**
     * Draw trajectory preview line
     * @param {Array} trajectory - Array of trajectory points
     */
    drawTrajectoryPreview(trajectory) {
        if (!trajectory || trajectory.length < 2) return;
        
        this.ctx.save();
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([5, 5]);
        
        this.ctx.beginPath();
        this.ctx.moveTo(trajectory[0].x, trajectory[0].y);
        
        for (let i = 1; i < Math.min(trajectory.length, 20); i++) {
            this.ctx.lineTo(trajectory[i].x, trajectory[i].y);
        }
        
        this.ctx.stroke();
        this.ctx.restore();
    }

    /**
     * Draw a bird entity
     * @param {Object} bird - Bird entity
     */
    drawBird(bird) {
        if (!bird || !bird.body) return;
        
        this.ctx.save();
        this.ctx.scale(this.scale, this.scale);
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        const pos = bird.body.position;
        const radius = 15;
        
        // Bird colors by type
        const colors = {
            red: '#DC143C',
            blue: '#4169E1',
            yellow: '#FFD700'
        };
        
        const color = colors[bird.birdType] || colors.red;
        
        // Draw bird body
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw bird outline
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Draw simple eye
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(pos.x + 5, pos.y - 3, 4, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#000000';
        this.ctx.beginPath();
        this.ctx.arc(pos.x + 6, pos.y - 3, 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw beak
        this.ctx.fillStyle = '#FFA500';
        this.ctx.beginPath();
        this.ctx.moveTo(pos.x + radius - 2, pos.y);
        this.ctx.lineTo(pos.x + radius + 8, pos.y - 2);
        this.ctx.lineTo(pos.x + radius + 8, pos.y + 2);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.restore();
    }

    /**
     * Draw a block entity
     * @param {Object} block - Block entity
     */
    drawBlock(block) {
        if (!block || !block.body) return;
        
        this.ctx.save();
        this.ctx.scale(this.scale, this.scale);
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        const pos = block.body.position;
        const angle = block.body.angle || 0;
        
        // Get block dimensions (assuming rectangular blocks)
        const width = 50; // Default width
        const height = 20; // Default height
        
        // Block colors and patterns by material
        const materials = {
            wood: { color: '#8B4513', pattern: '#A0522D' },
            ice: { color: '#87CEEB', pattern: '#B0E0E6' },
            stone: { color: '#696969', pattern: '#808080' }
        };
        
        const material = materials[block.material] || materials.wood;
        
        this.ctx.translate(pos.x, pos.y);
        this.ctx.rotate(angle);
        
        // Draw block base
        this.ctx.fillStyle = material.color;
        this.ctx.fillRect(-width / 2, -height / 2, width, height);
        
        // Draw material pattern/texture
        this.ctx.fillStyle = material.pattern;
        if (block.material === 'wood') {
            // Wood grain lines
            for (let i = -width / 2 + 5; i < width / 2; i += 10) {
                this.ctx.fillRect(i, -height / 2, 2, height);
            }
        } else if (block.material === 'ice') {
            // Ice crystal pattern
            this.ctx.strokeStyle = material.pattern;
            this.ctx.lineWidth = 1;
            this.ctx.beginPath();
            this.ctx.moveTo(-width / 2, -height / 2);
            this.ctx.lineTo(width / 2, height / 2);
            this.ctx.moveTo(width / 2, -height / 2);
            this.ctx.lineTo(-width / 2, height / 2);
            this.ctx.stroke();
        } else if (block.material === 'stone') {
            // Stone speckles
            for (let i = 0; i < 5; i++) {
                const x = (Math.random() - 0.5) * width * 0.8;
                const y = (Math.random() - 0.5) * height * 0.8;
                this.ctx.fillRect(x, y, 2, 2);
            }
        }
        
        // Draw block outline
        this.ctx.strokeStyle = '#000000';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(-width / 2, -height / 2, width, height);
        
        this.ctx.restore();
    }

    /**
     * Draw a pig entity
     * @param {Object} pig - Pig entity
     */
    drawPig(pig) {
        if (!pig || !pig.body) return;
        
        this.ctx.save();
        this.ctx.scale(this.scale, this.scale);
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        const pos = pig.body.position;
        const radius = 20;
        
        // Draw pig body
        this.ctx.fillStyle = '#90EE90'; // Light green
        this.ctx.beginPath();
        this.ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw pig outline
        this.ctx.strokeStyle = '#228B22'; // Dark green
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        // Draw eyes
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.beginPath();
        this.ctx.arc(pos.x - 6, pos.y - 5, 4, 0, Math.PI * 2);
        this.ctx.arc(pos.x + 6, pos.y - 5, 4, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.fillStyle = '#000000';
        this.ctx.beginPath();
        this.ctx.arc(pos.x - 6, pos.y - 5, 2, 0, Math.PI * 2);
        this.ctx.arc(pos.x + 6, pos.y - 5, 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw snout
        this.ctx.fillStyle = '#FFB6C1'; // Light pink
        this.ctx.beginPath();
        this.ctx.ellipse(pos.x, pos.y + 5, 8, 6, 0, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Draw nostrils
        this.ctx.fillStyle = '#000000';
        this.ctx.beginPath();
        this.ctx.arc(pos.x - 3, pos.y + 5, 1, 0, Math.PI * 2);
        this.ctx.arc(pos.x + 3, pos.y + 5, 1, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.restore();
    }

    /**
     * Update and render particle effects
     * @param {number} deltaTime - Time step in seconds
     */
    updateParticles(deltaTime) {
        this.particleSystem.update(deltaTime);
        
        this.ctx.save();
        this.ctx.scale(this.scale, this.scale);
        this.ctx.translate(-this.camera.x, -this.camera.y);
        
        this.particleSystem.render(this.ctx);
        
        this.ctx.restore();
    }

    /**
     * Update HUD elements
     * @param {Object} gameState - Current game state
     */
    updateHUD(gameState) {
        if (gameState.score !== undefined) this.hudElements.score = gameState.score;
        if (gameState.highScore !== undefined) this.hudElements.highScore = gameState.highScore;
        if (gameState.level !== undefined) this.hudElements.level = gameState.level;
        if (gameState.birdsRemaining !== undefined) this.hudElements.birdsRemaining = gameState.birdsRemaining;
        
        // Update DOM elements
        this.updateHUDElement('current-score', this.hudElements.score);
        this.updateHUDElement('high-score', this.hudElements.highScore);
        this.updateHUDElement('current-level', this.hudElements.level);
        this.updateHUDElement('birds-count', this.hudElements.birdsRemaining);
        
        // Update bird type display if available
        if (gameState.birdTypes) {
            this.updateBirdTypeDisplay(gameState.birdTypes);
        }
    }

    /**
     * Update individual HUD element in DOM
     * @param {string} elementId - DOM element ID
     * @param {*} value - Value to display
     */
    updateHUDElement(elementId, value) {
        const element = document.getElementById(elementId);
        if (element && element.textContent !== String(value)) {
            const oldValue = parseInt(element.textContent) || 0;
            const newValue = parseInt(value) || 0;
            
            element.textContent = value;
            
            // Add update animation with color feedback
            if (elementId === 'current-score' && newValue > oldValue) {
                // Positive score change - green flash and scale
                element.style.color = '#28a745';
                element.style.transform = 'scale(1.2)';
                element.style.textShadow = '0 0 10px #28a745';
                
                setTimeout(() => {
                    element.style.color = '';
                    element.style.transform = 'scale(1)';
                    element.style.textShadow = '';
                }, 300);
            } else if (elementId === 'current-score' && newValue < oldValue) {
                // Negative score change - red flash
                element.style.color = '#dc3545';
                element.style.transform = 'scale(1.1)';
                element.style.textShadow = '0 0 8px #dc3545';
                
                setTimeout(() => {
                    element.style.color = '';
                    element.style.transform = 'scale(1)';
                    element.style.textShadow = '';
                }, 300);
            } else {
                // Standard update animation
                element.style.transform = 'scale(1.1)';
                setTimeout(() => {
                    element.style.transform = 'scale(1)';
                }, 150);
            }
        }
    }

    /**
     * Render complete frame
     * @param {Object} gameState - Current game state with entities
     * @param {number} deltaTime - Time step in seconds
     */
    render(gameState, deltaTime = 0.016) {
        // Clear canvas and draw background
        this.clearCanvas();
        
        // Update camera if following a target
        if (gameState.cameraTarget) {
            this.updateCamera(gameState.cameraTarget);
        }
        
        // Draw environment
        this.drawEnvironment();
        
        // Draw slingshot
        if (gameState.slingshot) {
            this.drawSlingshot(gameState.slingshot);
        }
        
        // Draw game entities
        if (gameState.entities) {
            // Draw blocks first (background)
            gameState.entities
                .filter(entity => entity.type === 'block' && !entity.destroyed)
                .forEach(block => this.drawBlock(block));
            
            // Draw pigs
            gameState.entities
                .filter(entity => entity.type === 'pig' && !entity.destroyed)
                .forEach(pig => this.drawPig(pig));
            
            // Draw birds last (foreground)
            gameState.entities
                .filter(entity => entity.type === 'bird' && !entity.destroyed)
                .forEach(bird => this.drawBirdWithAbility(bird));
        }
        
        // Update and render particles
        this.updateParticles(deltaTime);
        
        // Update HUD
        this.updateHUD(gameState);
    }

    /**
     * Create floating score effect at position
     * @param {Object} position - World position {x, y}
     * @param {number} points - Points to display
     * @param {string} color - Text color (optional)
     */
    createScoreEffect(position, points, color = '#FFD700') {
        // Convert world position to screen position
        const screenPos = this.worldToScreen(position);
        
        // Create floating text element
        const scoreElement = document.createElement('div');
        scoreElement.textContent = points > 0 ? `+${points}` : `${points}`;
        scoreElement.style.cssText = `
            position: absolute;
            left: ${screenPos.x}px;
            top: ${screenPos.y}px;
            color: ${color};
            font-size: 24px;
            font-weight: bold;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.8);
            pointer-events: none;
            z-index: 1000;
            transform: translate(-50%, -50%);
            animation: floatScore 2s ease-out forwards;
        `;
        
        // Add CSS animation if not already defined
        if (!document.getElementById('score-animation-style')) {
            const style = document.createElement('style');
            style.id = 'score-animation-style';
            style.textContent = `
                @keyframes floatScore {
                    0% {
                        opacity: 1;
                        transform: translate(-50%, -50%) scale(1);
                    }
                    50% {
                        opacity: 1;
                        transform: translate(-50%, -80px) scale(1.2);
                    }
                    100% {
                        opacity: 0;
                        transform: translate(-50%, -120px) scale(0.8);
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Add to DOM
        document.body.appendChild(scoreElement);
        
        // Remove after animation
        setTimeout(() => {
            if (scoreElement.parentNode) {
                scoreElement.parentNode.removeChild(scoreElement);
            }
        }, 2000);
    }

    /**
     * Convert world coordinates to screen coordinates
     * @param {Object} worldPos - World position {x, y}
     * @returns {Object} Screen position {x, y}
     */
    worldToScreen(worldPos) {
        const canvasRect = this.canvas.getBoundingClientRect();
        const screenX = (worldPos.x + this.camera.x) * this.scale + canvasRect.left;
        const screenY = (worldPos.y + this.camera.y) * this.scale + canvasRect.top;
        
        return { x: screenX, y: screenY };
    }

    /**
     * Trigger explosion effect
     * @param {Object} position - Explosion position {x, y}
     * @param {number} intensity - Explosion intensity
     * @param {string} color - Particle color
     */
    createExplosion(position, intensity = 1, color = '#ff6b35') {
        this.particleSystem.createExplosion(position, intensity, color);
    }

    /**
     * Trigger debris effect
     * @param {string} material - Material type
     * @param {Object} position - Position {x, y}
     * @param {Object} size - Size {width, height}
     */
    createDebris(material, position, size = { width: 50, height: 20 }) {
        this.particleSystem.createDebris(material, position, size);
    }

    /**
     * Get current canvas scale
     * @returns {number} Current scale factor
     */
    getScale() {
        return this.scale;
    }

    /**
     * Get camera position
     * @returns {Object} Camera position {x, y}
     */
    getCameraPosition() {
        return { x: this.camera.x, y: this.camera.y };
    }

    /**
     * Set camera position directly
     * @param {number} x - X position
     * @param {number} y - Y position
     */
    setCameraPosition(x, y) {
        this.camera.x = x;
        this.camera.y = y;
        this.camera.targetX = x;
        this.camera.targetY = y;
    }

    /**
     * Update bird type display in HUD
     * @param {Array} birdTypes - Array of bird type objects with type and count
     */
    updateBirdTypeDisplay(birdTypes) {
        const birdTypesContainer = document.getElementById('bird-types');
        if (!birdTypesContainer) return;

        // Clear existing display
        birdTypesContainer.innerHTML = '';

        // Create bird type indicators
        birdTypes.forEach(birdType => {
            const birdElement = document.createElement('div');
            birdElement.className = 'bird-type-indicator';
            birdElement.innerHTML = `
                <div class="bird-icon bird-${birdType.type}"></div>
                <span class="bird-count">${birdType.count}</span>
            `;
            birdTypesContainer.appendChild(birdElement);
        });
    }

    /**
     * Draw bird with special ability indicator
     * @param {Object} bird - Bird entity
     */
    drawBirdWithAbility(bird) {
        if (!bird || !bird.body) return;
        
        // Draw the regular bird first
        this.drawBird(bird);
        
        // Add special ability indicator if bird is launched and ability not used
        if (bird.launched && !bird.specialUsed && bird.birdType !== 'red') {
            this.ctx.save();
            this.ctx.scale(this.scale, this.scale);
            this.ctx.translate(-this.camera.x, -this.camera.y);
            
            const pos = bird.body.position;
            
            // Draw ability indicator (glowing ring)
            this.ctx.strokeStyle = bird.birdType === 'blue' ? '#4169E1' : '#FFD700';
            this.ctx.lineWidth = 3;
            this.ctx.globalAlpha = 0.7 + 0.3 * Math.sin(Date.now() * 0.01); // Pulsing effect
            
            this.ctx.beginPath();
            this.ctx.arc(pos.x, pos.y, 25, 0, Math.PI * 2);
            this.ctx.stroke();
            
            this.ctx.restore();
        }
    }

    /**
     * Create visual effect for bird special ability activation
     * @param {Object} bird - Bird that activated ability
     * @param {string} abilityType - Type of ability ('split', 'accelerate')
     */
    createAbilityEffect(bird, abilityType) {
        if (!bird || !bird.body) return;

        const position = bird.body.position;
        
        switch (abilityType) {
            case 'split':
                // Blue explosion effect for split
                this.createExplosion(position, 0.8, '#4169E1');
                break;
            case 'accelerate':
                // Yellow trail effect for acceleration
                this.createExplosion(position, 0.5, '#FFD700');
                break;
        }
    }

    /**
     * Get particle system for external access
     * @returns {ParticleSystem} The particle system instance
     */
    getParticleSystem() {
        return this.particleSystem;
    }

    /**
     * Apply rendering optimizations for better performance
     * @param {Object} optimizations - Optimization settings
     */
    applyOptimizations(optimizations) {
        try {
            if (optimizations.particlesEnabled === false) {
                this.particleSystem.maxParticles = 20; // Reduce particle count
                this.particleSystem.particles = []; // Clear existing particles
            }
            
            if (optimizations.effectsReduced) {
                this.effectsReduced = true;
                // Disable expensive visual effects
                this.enableShadows = false;
                this.enableGradients = false;
            }
            
            if (optimizations.lowQualityMode) {
                this.lowQualityMode = true;
                // Reduce rendering quality
                this.ctx.imageSmoothingEnabled = false;
                this.ctx.imageSmoothingQuality = 'low';
            }
            
            if (optimizations.skipAnimations) {
                this.skipAnimations = true;
                // Disable HUD animations and transitions
            }
            
            console.log('Rendering optimizations applied:', optimizations);
            
        } catch (error) {
            console.warn('Failed to apply rendering optimizations:', error);
        }
    }

    /**
     * Get current rendering performance metrics
     * @returns {Object} Performance metrics
     */
    getRenderingMetrics() {
        return {
            particleCount: this.particleSystem.particles.length,
            maxParticles: this.particleSystem.maxParticles,
            effectsReduced: this.effectsReduced || false,
            lowQualityMode: this.lowQualityMode || false,
            skipAnimations: this.skipAnimations || false,
            canvasSize: {
                width: this.canvas.width,
                height: this.canvas.height
            },
            scale: this.scale
        };
    }

    /**
     * Optimize particle system for better performance
     */
    optimizeParticles() {
        // Reduce particle count if too many
        if (this.particleSystem.particles.length > 50) {
            this.particleSystem.particles.splice(0, this.particleSystem.particles.length - 50);
        }
        
        // Remove particles that are barely visible
        this.particleSystem.particles = this.particleSystem.particles.filter(particle => {
            return particle.life > 0.1 && particle.size > 0.5;
        });
    }

    /**
     * Enable low-quality rendering mode
     */
    enableLowQualityMode() {
        this.lowQualityMode = true;
        this.ctx.imageSmoothingEnabled = false;
        this.particleSystem.maxParticles = 20;
        this.effectsReduced = true;
        
        console.log('Low quality rendering mode enabled');
    }

    /**
     * Disable low-quality rendering mode
     */
    disableLowQualityMode() {
        this.lowQualityMode = false;
        this.ctx.imageSmoothingEnabled = true;
        this.ctx.imageSmoothingQuality = 'high';
        this.particleSystem.maxParticles = 100;
        this.effectsReduced = false;
        
        console.log('Low quality rendering mode disabled');
    }

    /**
     * Reduce visual effects for performance
     */
    reduceEffects() {
        this.effectsReduced = true;
        this.particleSystem.maxParticles = Math.min(this.particleSystem.maxParticles, 30);
        
        // Clear some existing particles
        if (this.particleSystem.particles.length > 30) {
            this.particleSystem.particles.splice(0, this.particleSystem.particles.length - 30);
        }
    }

    /**
     * Restore full visual effects
     */
    restoreEffects() {
        this.effectsReduced = false;
        this.particleSystem.maxParticles = 100;
    }
}

// Classes are now available globally (no exports needed for script tags)