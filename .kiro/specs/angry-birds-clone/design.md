# Design Document

## Overview

The Angry Birds clone is architected as a single-page web application using HTML5 Canvas for rendering, Matter.js for 2D physics simulation, and modular ES6 JavaScript for game logic. The design emphasizes performance, cross-platform compatibility, and extensibility through a clean separation of concerns between physics, rendering, game state, and user interface systems.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[index.html] --> B[Game Engine Core]
    B --> C[Physics System]
    B --> D[Render System] 
    B --> E[Input System]
    B --> F[Audio System]
    B --> G[Level System]
    
    C --> H[Matter.js Engine]
    D --> I[HTML5 Canvas]
    E --> J[Mouse/Touch Handler]
    F --> K[Web Audio API]
    G --> L[JSON Level Configs]
    
    B --> M[Game State Manager]
    M --> N[Score System]
    M --> O[UI Controller]
```

### Module Structure

- **game.js**: Main game loop, state management, and coordination
- **physics.js**: Matter.js integration, collision handling, entity management  
- **ui.js**: Canvas rendering, HUD updates, visual effects
- **levels.js**: Level loading, configuration parsing, layout generation
- **input.js**: Unified input handling for mouse/touch/keyboard
- **audio.js**: Sound effect management and Web Audio API integration

## Components and Interfaces

### Physics System (physics.js)

**Core Responsibilities:**
- Initialize and configure Matter.js engine with optimized settings
- Create and manage physics bodies for birds, blocks, and pigs
- Handle collision detection and response
- Implement destruction mechanics with damage thresholds

**Key Classes:**

```javascript
class PhysicsManager {
  constructor(canvas)
  createBird(type, position)
  createBlock(material, position, dimensions)
  createPig(position)
  handleCollision(event)
  destroyBody(body)
  step(deltaTime)
}

class CollisionHandler {
  calculateDamage(collision)
  applyDestruction(body, damage)
  triggerChainReaction(epicenter)
}
```

**Matter.js Configuration:**
- Engine gravity: { x: 0, y: 0.8 }
- Render options disabled (using custom Canvas renderer)
- Collision detection: broadphase optimization enabled
- Body sleeping: enabled for performance
- Constraint stiffness: 0.8 for realistic joint behavior

### Rendering System (ui.js)

**Core Responsibilities:**
- Manage HTML5 Canvas rendering pipeline
- Draw game entities with appropriate sprites/shapes
- Handle responsive scaling and viewport adaptation
- Render UI overlays and particle effects

**Key Classes:**

```javascript
class Renderer {
  constructor(canvas)
  drawBird(bird)
  drawBlock(block) 
  drawPig(pig)
  drawSlingshot(position, tension)
  drawParticles(effects)
  updateHUD(gameState)
}

class ParticleSystem {
  createExplosion(position, intensity)
  createDebris(material, position)
  update(deltaTime)
  render(context)
}
```

**Rendering Pipeline:**
1. Clear canvas with background gradient
2. Draw static environment (ground, slingshot base)
3. Draw physics bodies in world coordinates
4. Apply camera transformations for follow-cam
5. Render particle effects and UI overlays
6. Update at 60 FPS using requestAnimationFrame

### Game State Management (game.js)

**Core Responsibilities:**
- Coordinate all game systems
- Manage level progression and win/lose conditions
- Handle game loop timing and state transitions
- Persist game data to localStorage

**State Machine:**

```mermaid
stateDiagram-v2
    [*] --> MainMenu
    MainMenu --> Loading
    Loading --> Playing
    Playing --> Aiming
    Aiming --> Launching
    Launching --> Flying
    Flying --> Settling
    Settling --> Evaluating
    Evaluating --> LevelComplete
    Evaluating --> GameOver
    Evaluating --> Aiming
    LevelComplete --> Loading
    GameOver --> MainMenu
```

**Key Classes:**

```javascript
class GameManager {
  constructor()
  loadLevel(levelIndex)
  launchBird(velocity)
  checkWinCondition()
  checkLoseCondition()
  updateScore(points)
  saveProgress()
}

class ScoreManager {
  calculateBlockScore(material)
  calculatePigScore()
  calculateBonusScore(birdsRemaining)
  persistHighScore()
}
```

### Input System (input.js)

**Core Responsibilities:**
- Normalize mouse and touch inputs
- Handle slingshot aiming mechanics
- Provide keyboard accessibility
- Prevent default browser behaviors on mobile

**Key Classes:**

```javascript
class InputManager {
  constructor(canvas)
  handlePointerDown(event)
  handlePointerMove(event)
  handlePointerUp(event)
  handleKeyboard(event)
  calculateLaunchVector(startPos, endPos)
}

class SlingshotController {
  startAiming(position)
  updateAim(position)
  releaseBird()
  getTrajectoryPreview()
}
```

### Level System (levels.js)

**Core Responsibilities:**
- Load and parse JSON level configurations
- Generate procedural layouts with seeded randomization
- Validate level integrity and pig counts
- Handle level progression

**Level Configuration Format:**

```json
{
  "levelId": 1,
  "targetPigs": 3,
  "birdsAvailable": [
    {"type": "red", "count": 2},
    {"type": "blue", "count": 1}
  ],
  "structures": [
    {
      "type": "tower",
      "position": {"x": 600, "y": 400},
      "blocks": [
        {"material": "wood", "shape": "rectangle", "size": {"w": 50, "h": 20}},
        {"material": "ice", "shape": "rectangle", "size": {"w": 50, "h": 20}}
      ]
    }
  ],
  "pigs": [
    {"position": {"x": 625, "y": 350}},
    {"position": {"x": 575, "y": 350}},
    {"position": {"x": 600, "y": 300}}
  ]
}
```

## Data Models

### Entity Base Class

```javascript
class Entity {
  constructor(type, position, body) {
    this.id = generateId()
    this.type = type
    this.position = position
    this.body = body // Matter.js body reference
    this.destroyed = false
  }
}
```

### Bird Types

```javascript
class Bird extends Entity {
  constructor(type, position) {
    super('bird', position, createBirdBody(type, position))
    this.birdType = type // 'red', 'blue', 'yellow'
    this.specialUsed = false
    this.launched = false
  }
  
  activateSpecial() {
    if (this.specialUsed) return
    
    switch(this.birdType) {
      case 'blue': return this.split()
      case 'yellow': return this.accelerate()
    }
  }
}
```

### Block Materials

```javascript
class Block extends Entity {
  constructor(material, position, dimensions) {
    super('block', position, createBlockBody(material, position, dimensions))
    this.material = material // 'wood', 'ice', 'stone'
    this.health = this.getMaxHealth()
    this.damageThreshold = this.getDamageThreshold()
  }
  
  getMaxHealth() {
    const healthMap = { wood: 100, ice: 60, stone: 200 }
    return healthMap[this.material]
  }
  
  getDamageThreshold() {
    const thresholdMap = { wood: 50, ice: 30, stone: 100 }
    return thresholdMap[this.material]
  }
}
```

### Pig Entity

```javascript
class Pig extends Entity {
  constructor(position) {
    super('pig', position, createPigBody(position))
    this.points = 1000
    this.hitByBird = false
  }
  
  destroy() {
    this.destroyed = true
    // Trigger explosion particle effect
    // Award points
    // Remove from physics world
  }
}
```

## Error Handling

### Graceful Degradation Strategy

1. **Physics Engine Failure**: Fall back to simplified kinematic simulation
2. **Audio API Unavailable**: Continue with silent mode, show visual indicators
3. **Canvas Not Supported**: Display fallback message with browser upgrade suggestions
4. **Touch Events Missing**: Provide mouse-only controls with instructions
5. **localStorage Unavailable**: Use session-based scoring without persistence

### Error Logging and Recovery

```javascript
class ErrorHandler {
  static handlePhysicsError(error) {
    console.warn('Physics engine error:', error)
    // Switch to simplified collision detection
    return new SimplePhysics()
  }
  
  static handleRenderError(error) {
    console.error('Rendering error:', error)
    // Reduce visual effects, continue with basic shapes
    return { particlesEnabled: false, effectsReduced: true }
  }
  
  static handleInputError(error) {
    console.warn('Input handling error:', error)
    // Fall back to keyboard-only controls
    return new KeyboardOnlyInput()
  }
}
```

## Testing Strategy

### Unit Testing Approach

**Physics Module Tests:**
- Collision detection accuracy with known inputs
- Damage calculation for different materials and impact forces
- Bird special ability activation and effects
- Body creation and destruction lifecycle

**Game Logic Tests:**
- Score calculation with various destruction scenarios
- Win/lose condition evaluation
- Level progression and state transitions
- Input vector calculations for slingshot mechanics

**Rendering Tests:**
- Canvas scaling and responsive behavior
- Particle system performance under load
- UI element positioning and updates
- Animation frame timing and consistency

### Integration Testing

**Cross-Module Interaction:**
- Physics events triggering UI updates
- Input handling affecting physics simulation
- Level loading populating physics world correctly
- Audio synchronization with game events

**Performance Testing:**
- Frame rate maintenance under maximum entity load (50+ bodies)
- Memory usage during extended gameplay sessions
- Mobile device performance across different screen sizes
- Network loading times for assets and configurations

### End-to-End Testing

**Complete Gameplay Scenarios:**
- Full level completion with all bird types
- Chain reaction destruction sequences
- Mobile touch controls throughout entire level
- Score persistence across browser sessions
- Error recovery from simulated failures

**Accessibility Testing:**
- Keyboard-only navigation and gameplay
- Screen reader compatibility for UI elements
- Color contrast validation for visual elements
- Touch target sizing for mobile accessibility

### Automated Testing Pipeline

```javascript
// Jest configuration for unit tests
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/vendor/**',
    '!src/**/*.test.js'
  ],
  coverageThreshold: {
    global: {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90
    }
  }
}
```

**Test Categories:**
- **Unit Tests**: Individual function and class testing (90%+ coverage target)
- **Integration Tests**: Module interaction validation
- **Performance Tests**: Frame rate and memory benchmarks  
- **E2E Tests**: Full user journey simulation using Puppeteer
- **Accessibility Tests**: WCAG 2.1 AA compliance validation

The testing strategy ensures robust functionality while maintaining the performance requirements specified in the requirements document.