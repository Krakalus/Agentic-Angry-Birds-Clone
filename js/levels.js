/**
 * Level System Module - Level configuration loading and management
 * Handles level definitions, loading functionality, and procedural generation
 */

/**
 * Seeded random number generator for reproducible level generation
 */
class SeededRandom {
    constructor(seed) {
        this.seed = seed;
    }

    /**
     * Generate next random number (0-1)
     * @returns {number} Random number between 0 and 1
     */
    next() {
        this.seed = (this.seed * 9301 + 49297) % 233280;
        return this.seed / 233280;
    }

    /**
     * Generate random integer between min and max (inclusive)
     * @param {number} min - Minimum value
     * @param {number} max - Maximum value
     * @returns {number} Random integer
     */
    nextInt(min, max) {
        return Math.floor(this.next() * (max - min + 1)) + min;
    }

    /**
     * Generate random float between min and max
     * @param {number} min - Minimum value
     * @param {number} max - Maximum value
     * @returns {number} Random float
     */
    nextFloat(min, max) {
        return this.next() * (max - min) + min;
    }
}

/**
 * Level configuration and management class
 */
class LevelManager {
    constructor() {
        this.levels = [];
        this.currentLevelIndex = 0;
        this.initializeLevels();
    }

    /**
     * Initialize predefined levels with increasing complexity
     */
    initializeLevels() {
        this.levels = [
            // Level 1: Simple introduction
            {
                levelId: 1,
                name: "First Strike",
                targetPigs: 3,
                birdsAvailable: [
                    { type: "red", count: 3 }
                ],
                structures: [
                    {
                        type: "simple_tower",
                        position: { x: 600, y: 400 },
                        blocks: [
                            { material: "wood", shape: "rectangle", size: { w: 50, h: 20 }, position: { x: 0, y: 60 } },
                            { material: "wood", shape: "rectangle", size: { w: 50, h: 20 }, position: { x: 0, y: 40 } },
                            { material: "wood", shape: "rectangle", size: { w: 50, h: 20 }, position: { x: 0, y: 20 } },
                            { material: "wood", shape: "rectangle", size: { w: 50, h: 20 }, position: { x: 0, y: 0 } }
                        ]
                    }
                ],
                pigs: [
                    { position: { x: 600, y: 350 } },
                    { position: { x: 580, y: 380 } },
                    { position: { x: 620, y: 380 } }
                ],
                seed: 12345
            },

            // Level 2: Mixed materials and blue bird
            {
                levelId: 2,
                name: "Ice Fortress",
                targetPigs: 4,
                birdsAvailable: [
                    { type: "red", count: 2 },
                    { type: "blue", count: 1 }
                ],
                structures: [
                    {
                        type: "fortress",
                        position: { x: 550, y: 400 },
                        blocks: [
                            // Base foundation
                            { material: "stone", shape: "rectangle", size: { w: 80, h: 30 }, position: { x: 0, y: 80 } },
                            // Ice walls
                            { material: "ice", shape: "rectangle", size: { w: 20, h: 60 }, position: { x: -30, y: 20 } },
                            { material: "ice", shape: "rectangle", size: { w: 20, h: 60 }, position: { x: 30, y: 20 } },
                            // Wood roof
                            { material: "wood", shape: "rectangle", size: { w: 80, h: 15 }, position: { x: 0, y: -20 } }
                        ]
                    },
                    {
                        type: "side_tower",
                        position: { x: 650, y: 450 },
                        blocks: [
                            { material: "wood", shape: "rectangle", size: { w: 30, h: 20 }, position: { x: 0, y: 40 } },
                            { material: "ice", shape: "rectangle", size: { w: 30, h: 20 }, position: { x: 0, y: 20 } },
                            { material: "wood", shape: "rectangle", size: { w: 30, h: 20 }, position: { x: 0, y: 0 } }
                        ]
                    }
                ],
                pigs: [
                    { position: { x: 550, y: 350 } },
                    { position: { x: 520, y: 380 } },
                    { position: { x: 580, y: 380 } },
                    { position: { x: 650, y: 410 } }
                ],
                seed: 23456
            },

            // Level 3: Complex structure with all bird types
            {
                levelId: 3,
                name: "Castle Siege",
                targetPigs: 5,
                birdsAvailable: [
                    { type: "red", count: 2 },
                    { type: "blue", count: 1 },
                    { type: "yellow", count: 1 }
                ],
                structures: [
                    {
                        type: "castle",
                        position: { x: 500, y: 400 },
                        blocks: [
                            // Foundation
                            { material: "stone", shape: "rectangle", size: { w: 120, h: 40 }, position: { x: 0, y: 100 } },
                            // Left tower
                            { material: "stone", shape: "rectangle", size: { w: 30, h: 80 }, position: { x: -45, y: 20 } },
                            { material: "wood", shape: "rectangle", size: { w: 35, h: 15 }, position: { x: -45, y: -30 } },
                            // Right tower
                            { material: "stone", shape: "rectangle", size: { w: 30, h: 80 }, position: { x: 45, y: 20 } },
                            { material: "wood", shape: "rectangle", size: { w: 35, h: 15 }, position: { x: 45, y: -30 } },
                            // Center wall
                            { material: "ice", shape: "rectangle", size: { w: 60, h: 60 }, position: { x: 0, y: 40 } },
                            // Gate
                            { material: "wood", shape: "rectangle", size: { w: 40, h: 20 }, position: { x: 0, y: 80 } }
                        ]
                    },
                    {
                        type: "outer_wall",
                        position: { x: 650, y: 450 },
                        blocks: [
                            { material: "wood", shape: "rectangle", size: { w: 20, h: 50 }, position: { x: 0, y: 25 } },
                            { material: "ice", shape: "rectangle", size: { w: 40, h: 20 }, position: { x: 0, y: -5 } }
                        ]
                    }
                ],
                pigs: [
                    { position: { x: 500, y: 320 } }, // Center pig
                    { position: { x: 455, y: 360 } }, // Left tower pig
                    { position: { x: 545, y: 360 } }, // Right tower pig
                    { position: { x: 500, y: 380 } }, // Gate pig
                    { position: { x: 650, y: 420 } }  // Outer wall pig
                ],
                seed: 34567
            }
        ];
    }

    /**
     * Get level configuration by index
     * @param {number} levelIndex - Level index (0-based)
     * @returns {Object|null} Level configuration or null if not found
     */
    getLevel(levelIndex) {
        if (levelIndex < 0 || levelIndex >= this.levels.length) {
            return null;
        }
        return this.levels[levelIndex];
    }

    /**
     * Get current level configuration
     * @returns {Object|null} Current level configuration
     */
    getCurrentLevel() {
        return this.getLevel(this.currentLevelIndex);
    }

    /**
     * Set current level index
     * @param {number} levelIndex - Level index to set
     * @returns {boolean} True if level exists and was set
     */
    setCurrentLevel(levelIndex) {
        if (levelIndex >= 0 && levelIndex < this.levels.length) {
            this.currentLevelIndex = levelIndex;
            return true;
        }
        return false;
    }

    /**
     * Get total number of levels
     * @returns {number} Total level count
     */
    getLevelCount() {
        return this.levels.length;
    }

    /**
     * Check if there is a next level available
     * @returns {boolean} True if there is a next level
     */
    hasNextLevel() {
        return this.currentLevelIndex < this.levels.length - 1;
    }

    /**
     * Advance to next level
     * @returns {boolean} True if advanced, false if at last level
     */
    nextLevel() {
        if (this.hasNextLevel()) {
            this.currentLevelIndex++;
            return true;
        }
        return false;
    }

    /**
     * Load and parse level configuration, creating physics entities
     * @param {Object} physicsManager - Physics manager instance
     * @param {number} levelIndex - Level index to load (optional, uses current if not provided)
     * @returns {Object} Level loading result with entities and validation info
     */
    loadLevel(physicsManager, levelIndex = null) {
        const targetLevelIndex = levelIndex !== null ? levelIndex : this.currentLevelIndex;
        const levelConfig = this.getLevel(targetLevelIndex);
        
        if (!levelConfig) {
            throw new Error(`Level ${targetLevelIndex} not found`);
        }

        // Reset physics world
        physicsManager.reset();

        const loadResult = {
            levelId: levelConfig.levelId,
            name: levelConfig.name,
            targetPigs: levelConfig.targetPigs,
            birdsAvailable: [...levelConfig.birdsAvailable],
            entities: {
                birds: [],
                blocks: [],
                pigs: []
            },
            validation: {
                pigCountMatch: false,
                structuresPlaced: 0,
                totalBlocks: 0
            }
        };

        try {
            // Apply procedural generation if seed is provided
            if (levelConfig.seed) {
                this.applyProceduralGeneration(levelConfig);
            }

            // Create birds - position them properly in the slingshot area
            const slingshotPosition = { x: 100, y: 505 };
            let birdOffset = 0;
            
            levelConfig.birdsAvailable.forEach(birdGroup => {
                for (let i = 0; i < birdGroup.count; i++) {
                    const birdPosition = {
                        x: slingshotPosition.x - 40 - (birdOffset * 35),
                        y: slingshotPosition.y
                    };
                    
                    const bird = physicsManager.createBird(birdGroup.type, birdPosition);
                    loadResult.entities.birds.push(bird);
                    birdOffset++;
                }
            });

            // Create structures and blocks
            levelConfig.structures.forEach(structure => {
                structure.blocks.forEach(blockConfig => {
                    const worldPosition = {
                        x: structure.position.x + blockConfig.position.x,
                        y: structure.position.y - blockConfig.position.y // Flip Y for physics coordinates
                    };

                    const block = physicsManager.createBlock(
                        blockConfig.material,
                        worldPosition,
                        { width: blockConfig.size.w, height: blockConfig.size.h }
                    );
                    
                    loadResult.entities.blocks.push(block);
                    loadResult.validation.totalBlocks++;
                });
                
                loadResult.validation.structuresPlaced++;
            });

            // Create pigs
            levelConfig.pigs.forEach(pigConfig => {
                const pig = physicsManager.createPig(pigConfig.position);
                loadResult.entities.pigs.push(pig);
            });

            // Validate pig count
            loadResult.validation.pigCountMatch = 
                loadResult.entities.pigs.length === levelConfig.targetPigs;

            if (!loadResult.validation.pigCountMatch) {
                console.warn(`Pig count mismatch: expected ${levelConfig.targetPigs}, got ${loadResult.entities.pigs.length}`);
            }

            console.log(`Level ${levelConfig.levelId} loaded successfully:`, {
                birds: loadResult.entities.birds.length,
                blocks: loadResult.entities.blocks.length,
                pigs: loadResult.entities.pigs.length,
                structures: loadResult.validation.structuresPlaced
            });

            return loadResult;

        } catch (error) {
            console.error(`Failed to load level ${levelConfig.levelId}:`, error);
            throw error;
        }
    }

    /**
     * Apply procedural generation to level configuration
     * @param {Object} levelConfig - Level configuration to modify
     */
    applyProceduralGeneration(levelConfig) {
        const random = new SeededRandom(levelConfig.seed);
        
        // Add slight randomization to pig positions
        levelConfig.pigs.forEach(pig => {
            const offsetX = random.nextFloat(-10, 10);
            const offsetY = random.nextFloat(-5, 5);
            
            pig.position.x += offsetX;
            pig.position.y += offsetY;
        });

        // Add random variation to some block materials (10% chance)
        levelConfig.structures.forEach(structure => {
            structure.blocks.forEach(block => {
                if (random.next() < 0.1) { // 10% chance
                    const materials = ['wood', 'ice', 'stone'];
                    const currentIndex = materials.indexOf(block.material);
                    
                    // Randomly pick a different material
                    let newIndex;
                    do {
                        newIndex = random.nextInt(0, materials.length - 1);
                    } while (newIndex === currentIndex);
                    
                    block.material = materials[newIndex];
                }
            });
        });

        // Add small position variations to structures (±5 pixels)
        levelConfig.structures.forEach(structure => {
            const offsetX = random.nextFloat(-5, 5);
            const offsetY = random.nextFloat(-3, 3);
            
            structure.position.x += offsetX;
            structure.position.y += offsetY;
        });
    }

    /**
     * Validate level configuration structure
     * @param {Object} levelConfig - Level configuration to validate
     * @returns {Object} Validation result with errors and warnings
     */
    validateLevelConfig(levelConfig) {
        const validation = {
            valid: true,
            errors: [],
            warnings: []
        };

        // Required fields
        const requiredFields = ['levelId', 'targetPigs', 'birdsAvailable', 'structures', 'pigs'];
        requiredFields.forEach(field => {
            if (!levelConfig.hasOwnProperty(field)) {
                validation.errors.push(`Missing required field: ${field}`);
                validation.valid = false;
            }
        });

        if (!validation.valid) {
            return validation;
        }

        // Validate pig count matches target
        if (levelConfig.pigs.length !== levelConfig.targetPigs) {
            validation.errors.push(
                `Pig count mismatch: expected ${levelConfig.targetPigs}, got ${levelConfig.pigs.length}`
            );
            validation.valid = false;
        }

        // Validate birds available
        if (!Array.isArray(levelConfig.birdsAvailable) || levelConfig.birdsAvailable.length === 0) {
            validation.errors.push('birdsAvailable must be a non-empty array');
            validation.valid = false;
        } else {
            levelConfig.birdsAvailable.forEach((birdGroup, index) => {
                if (!birdGroup.type || !birdGroup.count) {
                    validation.errors.push(`Invalid bird group at index ${index}: missing type or count`);
                    validation.valid = false;
                }
                
                const validTypes = ['red', 'blue', 'yellow'];
                if (!validTypes.includes(birdGroup.type)) {
                    validation.errors.push(`Invalid bird type: ${birdGroup.type}`);
                    validation.valid = false;
                }
                
                if (birdGroup.count <= 0) {
                    validation.errors.push(`Bird count must be positive: ${birdGroup.count}`);
                    validation.valid = false;
                }
            });
        }

        // Validate structures
        if (!Array.isArray(levelConfig.structures) || levelConfig.structures.length === 0) {
            validation.warnings.push('No structures defined - level may be too easy');
        } else {
            levelConfig.structures.forEach((structure, index) => {
                if (!structure.position || typeof structure.position.x !== 'number' || typeof structure.position.y !== 'number') {
                    validation.errors.push(`Invalid structure position at index ${index}`);
                    validation.valid = false;
                }
                
                if (!Array.isArray(structure.blocks)) {
                    validation.errors.push(`Structure at index ${index} must have blocks array`);
                    validation.valid = false;
                } else {
                    structure.blocks.forEach((block, blockIndex) => {
                        const validMaterials = ['wood', 'ice', 'stone'];
                        if (!validMaterials.includes(block.material)) {
                            validation.errors.push(`Invalid block material at structure ${index}, block ${blockIndex}: ${block.material}`);
                            validation.valid = false;
                        }
                        
                        if (!block.size || !block.size.w || !block.size.h) {
                            validation.errors.push(`Invalid block size at structure ${index}, block ${blockIndex}`);
                            validation.valid = false;
                        }
                        
                        if (!block.position || typeof block.position.x !== 'number' || typeof block.position.y !== 'number') {
                            validation.errors.push(`Invalid block position at structure ${index}, block ${blockIndex}`);
                            validation.valid = false;
                        }
                    });
                }
            });
        }

        // Validate pigs
        levelConfig.pigs.forEach((pig, index) => {
            if (!pig.position || typeof pig.position.x !== 'number' || typeof pig.position.y !== 'number') {
                validation.errors.push(`Invalid pig position at index ${index}`);
                validation.valid = false;
            }
        });

        // Performance warnings
        const totalBlocks = levelConfig.structures.reduce((sum, structure) => sum + structure.blocks.length, 0);
        if (totalBlocks > 50) {
            validation.warnings.push(`High block count (${totalBlocks}) may impact performance`);
        }

        const totalBirds = levelConfig.birdsAvailable.reduce((sum, group) => sum + group.count, 0);
        if (totalBirds > 10) {
            validation.warnings.push(`High bird count (${totalBirds}) may make level too easy`);
        }

        return validation;
    }

    /**
     * Get level statistics
     * @param {number} levelIndex - Level index (optional, uses current if not provided)
     * @returns {Object} Level statistics
     */
    getLevelStats(levelIndex = null) {
        const targetLevelIndex = levelIndex !== null ? levelIndex : this.currentLevelIndex;
        const levelConfig = this.getLevel(targetLevelIndex);
        
        if (!levelConfig) {
            return null;
        }

        const totalBirds = levelConfig.birdsAvailable.reduce((sum, group) => sum + group.count, 0);
        const totalBlocks = levelConfig.structures.reduce((sum, structure) => sum + structure.blocks.length, 0);
        
        const materialCounts = {};
        levelConfig.structures.forEach(structure => {
            structure.blocks.forEach(block => {
                materialCounts[block.material] = (materialCounts[block.material] || 0) + 1;
            });
        });

        const birdTypeCounts = {};
        levelConfig.birdsAvailable.forEach(group => {
            birdTypeCounts[group.type] = group.count;
        });

        return {
            levelId: levelConfig.levelId,
            name: levelConfig.name || `Level ${levelConfig.levelId}`,
            difficulty: this.calculateDifficulty(levelConfig),
            totalBirds,
            totalBlocks,
            targetPigs: levelConfig.targetPigs,
            structures: levelConfig.structures.length,
            materialCounts,
            birdTypeCounts,
            hasSeed: !!levelConfig.seed
        };
    }

    /**
     * Calculate level difficulty score
     * @param {Object} levelConfig - Level configuration
     * @returns {number} Difficulty score (1-10)
     */
    calculateDifficulty(levelConfig) {
        let difficulty = 1;
        
        const totalBirds = levelConfig.birdsAvailable.reduce((sum, group) => sum + group.count, 0);
        const totalBlocks = levelConfig.structures.reduce((sum, structure) => sum + structure.blocks.length, 0);
        
        // Base difficulty from pig count
        difficulty += levelConfig.targetPigs * 0.5;
        
        // Adjust for bird-to-pig ratio (fewer birds = harder)
        const birdToPigRatio = totalBirds / levelConfig.targetPigs;
        if (birdToPigRatio < 1) {
            difficulty += 3;
        } else if (birdToPigRatio < 1.5) {
            difficulty += 1;
        }
        
        // Adjust for block density
        const blockToPigRatio = totalBlocks / levelConfig.targetPigs;
        difficulty += Math.min(blockToPigRatio * 0.2, 2);
        
        // Material difficulty bonus
        let materialBonus = 0;
        levelConfig.structures.forEach(structure => {
            structure.blocks.forEach(block => {
                switch (block.material) {
                    case 'stone': materialBonus += 0.3; break;
                    case 'ice': materialBonus += 0.1; break;
                    case 'wood': materialBonus += 0.2; break;
                }
            });
        });
        difficulty += Math.min(materialBonus, 3);
        
        return Math.min(Math.max(Math.round(difficulty), 1), 10);
    }

    /**
     * Export level configuration as JSON
     * @param {number} levelIndex - Level index to export
     * @returns {string} JSON string of level configuration
     */
    exportLevel(levelIndex) {
        const levelConfig = this.getLevel(levelIndex);
        if (!levelConfig) {
            throw new Error(`Level ${levelIndex} not found`);
        }
        
        return JSON.stringify(levelConfig, null, 2);
    }

    /**
     * Import level configuration from JSON
     * @param {string} jsonString - JSON string of level configuration
     * @returns {boolean} True if imported successfully
     */
    importLevel(jsonString) {
        try {
            const levelConfig = JSON.parse(jsonString);
            const validation = this.validateLevelConfig(levelConfig);
            
            if (!validation.valid) {
                console.error('Invalid level configuration:', validation.errors);
                return false;
            }
            
            // Add to levels array
            this.levels.push(levelConfig);
            
            if (validation.warnings.length > 0) {
                console.warn('Level imported with warnings:', validation.warnings);
            }
            
            return true;
        } catch (error) {
            console.error('Failed to import level:', error);
            return false;
        }
    }

    /**
     * Generate a dynamic level based on level number
     * @param {number} levelNum - Level number for difficulty scaling
     * @returns {Object} Generated level configuration
     */
    generateDynamicLevel(levelNum) {
        const seed = levelNum * 12345;
        const random = new SeededRandom(seed);
        
        // Level difficulty scaling
        const numPigs = Math.min(2 + Math.floor(levelNum / 2), 6);
        const numStructures = Math.min(1 + Math.floor(levelNum / 3), 3);
        
        // Generate birds for this level
        const birdsAvailable = this.generateBirdsForLevel(levelNum);
        
        // Generate structures
        const structures = this.generateStructures(numStructures, random);
        
        // Generate pigs
        const pigs = this.generatePigs(numPigs, random);
        
        return {
            levelId: levelNum,
            name: `Dynamic Level ${levelNum}`,
            targetPigs: numPigs,
            birdsAvailable: birdsAvailable,
            structures: structures,
            pigs: pigs,
            seed: seed,
            isDynamic: true
        };
    }

    /**
     * Generate birds for a level based on progression
     * @param {number} levelNum - Level number
     * @returns {Array} Array of bird configurations
     */
    generateBirdsForLevel(levelNum) {
        const birds = [
            { type: "red", count: 2 } // Always start with 2 red birds
        ];
        
        if (levelNum >= 2) birds.push({ type: "blue", count: 1 }); // Add blue bird from level 2
        if (levelNum >= 3) birds.push({ type: "yellow", count: 1 }); // Add yellow bird from level 3
        if (levelNum >= 5) birds.push({ type: "black", count: 1 }); // Add black bird from level 5
        if (levelNum >= 4) birds[0].count = 3; // Extra red bird for harder levels
        
        return birds;
    }

    /**
     * Generate structures for a level
     * @param {number} numStructures - Number of structures to generate
     * @param {SeededRandom} random - Seeded random generator
     * @returns {Array} Array of structure configurations
     */
    generateStructures(numStructures, random) {
        const structures = [];
        const structureTypes = ['tower', 'wall', 'pyramid'];
        const blockTypes = ['wood', 'ice', 'stone'];
        
        for (let i = 0; i < numStructures; i++) {
            const x = 500 + (i * 150) + (random.nextFloat(-50, 50));
            const structureType = structureTypes[random.nextInt(0, structureTypes.length - 1)];
            const blockType = blockTypes[random.nextInt(0, blockTypes.length - 1)];
            
            const structure = {
                type: structureType,
                position: { x: x, y: 560 }, // Position structures above ground (ground at y: 580)
                blocks: this.generateStructureBlocks(structureType, blockType, random)
            };
            
            structures.push(structure);
        }
        
        return structures;
    }

    /**
     * Generate blocks for a specific structure type
     * @param {string} structureType - Type of structure
     * @param {string} blockType - Material type for blocks
     * @param {SeededRandom} random - Seeded random generator
     * @returns {Array} Array of block configurations
     */
    generateStructureBlocks(structureType, blockType, random) {
        const blocks = [];
        
        switch (structureType) {
            case 'tower':
                const height = 3 + random.nextInt(0, 2);
                for (let i = 0; i < height; i++) {
                    blocks.push({
                        material: blockType,
                        shape: "rectangle",
                        size: { w: 50, h: 20 },
                        position: { x: 0, y: i * 25 }
                    });
                }
                break;
                
            case 'wall':
                const width = 2 + random.nextInt(0, 1);
                const wallHeight = 2 + random.nextInt(0, 1);
                for (let i = 0; i < width; i++) {
                    for (let j = 0; j < wallHeight; j++) {
                        blocks.push({
                            material: blockType,
                            shape: "rectangle",
                            size: { w: 25, h: 20 },
                            position: { x: i * 30, y: j * 25 }
                        });
                    }
                }
                break;
                
            case 'pyramid':
                const levels = 2 + random.nextInt(0, 1);
                for (let level = 0; level < levels; level++) {
                    const blocksInLevel = levels - level;
                    for (let i = 0; i < blocksInLevel; i++) {
                        blocks.push({
                            material: blockType,
                            shape: "rectangle",
                            size: { w: 25, h: 20 },
                            position: { 
                                x: (i - (blocksInLevel - 1) / 2) * 30, 
                                y: level * 25 
                            }
                        });
                    }
                }
                break;
        }
        
        return blocks;
    }

    /**
     * Generate pigs for a level
     * @param {number} numPigs - Number of pigs to generate
     * @param {SeededRandom} random - Seeded random generator
     * @returns {Array} Array of pig configurations
     */
    generatePigs(numPigs, random) {
        const pigs = [];
        
        for (let i = 0; i < numPigs; i++) {
            const x = 500 + random.nextFloat(0, 250);
            // Position pigs safely above ground (ground is at y: 580, so pig center should be around 560)
            const y = 500 + random.nextFloat(0, 60); // y: 500-560 range
            
            pigs.push({
                position: { x: x, y: y }
            });
        }
        
        return pigs;
    }

    /**
     * Load a level with dynamic generation fallback
     * @param {PhysicsManager} physicsManager - Physics manager instance
     * @param {number} levelIndex - Level index to load
     * @returns {Object} Level loading result
     */
    loadLevelWithDynamicFallback(physicsManager, levelIndex = null) {
        const targetLevelIndex = levelIndex !== null ? levelIndex : this.currentLevelIndex;
        
        // Try to load predefined level first
        let levelConfig = this.getLevel(targetLevelIndex);
        
        // If no predefined level exists, generate a dynamic one
        if (!levelConfig) {
            console.log(`No predefined level ${targetLevelIndex}, generating dynamic level`);
            levelConfig = this.generateDynamicLevel(targetLevelIndex + 1);
        }
        
        // Use the existing loadLevel method with the generated config
        const originalLevels = this.levels;
        this.levels = [levelConfig]; // Temporarily replace levels
        this.currentLevelIndex = 0;
        
        const result = this.loadLevel(physicsManager, 0);
        
        // Restore original levels
        this.levels = originalLevels;
        this.currentLevelIndex = targetLevelIndex;
        
        return result;
    }
}

// Classes are now available globally (no exports needed for script tags)