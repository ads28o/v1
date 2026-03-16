// ============================================================
// PLAYER ENTITY
// ============================================================

import { CONFIG } from './config.js';
import { AnatomySystem } from './systems/anatomy.js';
import { CombatSystem, CraftedWeapon } from './systems/combat.js';

class Player {
  constructor() {
    // Position in world coordinates
    this.x = 72000;  // Start near Paris
    this.z = 252000;
    this.y = 0;       // Will be set from terrain height

    // Movement
    this.vx = 0;
    this.vz = 0;
    this.vy = 0;
    this.rotation = 0; // radians
    this.isRunning = false;
    this.isSprinting = false;
    this.isGrounded = true;
    this.onHorse = false;

    // Stats
    this.stamina = CONFIG.MAX_STAMINA;
    this.maxStamina = CONFIG.MAX_STAMINA;
    this.staminaRegenDelay = 0;
    this.health = CONFIG.MAX_HEALTH;
    this.maxHealth = CONFIG.MAX_HEALTH;

    // Subsystems
    this.anatomy = new AnatomySystem();
    this.combat = new CombatSystem();

    // Inventory
    this.inventory = [];
    this.maxInventorySlots = 20;
    this.coins = 50; // starting money (silver pennies)

    // Equipment
    this.equipment = {
      weapon: null,
      shield: null,
      helmet: null,
      gorget: null,
      chestplate: null,
      pauldrons: null,
      gauntlets: null,
      greaves: null,
      boots: null,
    };

    // RPG Stats (skill-based, no classes)
    this.skills = {
      swordsmanship: 10,
      archery: 5,
      blocking: 8,
      dodging: 5,
      athletics: 10,
      crafting: 5,
      medicine: 3,
      persuasion: 5,
      stealth: 5,
      horsemanship: 5,
      faith: 70,
      trading: 5,
    };

    // Experience per skill (level up at thresholds)
    this.skillXP = {};
    for (const skill of Object.keys(this.skills)) {
      this.skillXP[skill] = 0;
    }

    // Create starter weapon
    this.equipment.weapon = new CraftedWeapon({
      name: 'Worn Arming Sword',
      bladeMaterial: 'iron',
      bladeType: 'arming_sword',
      tipShape: 'clipped',
      hiltMaterial: 'wood_leather_wrap',
      crossguard: 'straight',
      pommel: 'disc',
      sheath: 'leather',
    });

    // Give some starting equipment
    this.equipment.chestplate = { name: 'Padded Gambeson', ...CONFIG_ARMOR_LOOKUP.padded_gambeson };

    // Needs
    this.hunger = 100;   // 0 = starving
    this.thirst = 100;   // 0 = dehydrated
    this.fatigue = 0;    // 100 = exhausted
    this.morale = 70;    // psychological state
  }

  update(deltaTime, terrain, inputState) {
    // Get body effects
    const effects = this.anatomy.getAggregateEffects();
    if (effects.dead) return { dead: true };

    // Update combat system
    this.combat.update(deltaTime);

    // Update anatomy (bleeding, infection, recovery)
    const recoveryMod = this.isResting() ? 0.7 : (this.vx !== 0 || this.vz !== 0) ? 1.4 : 1.0;
    const medEvents = this.anatomy.update(deltaTime * CONFIG.TIME_SCALE, recoveryMod);

    // Movement
    this._updateMovement(deltaTime, terrain, inputState, effects);

    // Stamina
    this._updateStamina(deltaTime, effects);

    // Needs (game time)
    const gameTimeDelta = deltaTime * CONFIG.TIME_SCALE;
    this.hunger = Math.max(0, this.hunger - 0.15 * gameTimeDelta / 3600); // lose ~3.6/game-hour
    this.thirst = Math.max(0, this.thirst - 0.25 * gameTimeDelta / 3600);
    if (!this.isResting()) {
      this.fatigue = Math.min(100, this.fatigue + 0.1 * gameTimeDelta / 3600);
    }

    // Health effects from needs
    if (this.hunger < 10) this.health = Math.max(0, this.health - 0.5 * deltaTime);
    if (this.thirst < 10) this.health = Math.max(0, this.health - 1.0 * deltaTime);

    return { effects, medEvents };
  }

  _updateMovement(dt, terrain, input, effects) {
    if (this.combat.isDodging || this.combat.stunTimer > 0 || effects.paralyzed) {
      // Can't control movement while dodging/stunned/paralyzed
      this.x += this.vx * dt;
      this.z += this.vz * dt;
      this.vx *= 0.9;
      this.vz *= 0.9;
      return;
    }

    // Determine speed
    let maxSpeed = CONFIG.WALK_SPEED;
    if (this.onHorse) {
      if (this.isSprinting) maxSpeed = CONFIG.HORSE_GALLOP;
      else if (this.isRunning) maxSpeed = CONFIG.HORSE_CANTER;
      else maxSpeed = CONFIG.HORSE_WALK;
    } else {
      if (this.isSprinting && effects.canRun !== false) maxSpeed = CONFIG.SPRINT_SPEED;
      else if (this.isRunning && effects.canRun !== false) maxSpeed = CONFIG.RUN_SPEED;
    }

    // Apply body effects
    maxSpeed *= effects.moveSpeedMult;

    // Weight penalty
    const totalWeight = this._getTotalWeight();
    if (totalWeight > 30) {
      maxSpeed *= Math.max(0.5, 1 - (totalWeight - 30) / 60);
    }

    // Apply input direction
    let moveX = 0, moveZ = 0;
    if (input.forward) moveZ -= 1;
    if (input.backward) moveZ += 1;
    if (input.left) moveX -= 1;
    if (input.right) moveX += 1;

    if (moveX !== 0 || moveZ !== 0) {
      const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
      moveX /= len;
      moveZ /= len;

      // Rotate movement by camera angle
      const cos = Math.cos(this.rotation);
      const sin = Math.sin(this.rotation);
      const rx = moveX * cos - moveZ * sin;
      const rz = moveX * sin + moveZ * cos;

      this.vx = rx * maxSpeed;
      this.vz = rz * maxSpeed;
    } else {
      this.vx *= 0.85;
      this.vz *= 0.85;
      if (Math.abs(this.vx) < 0.01) this.vx = 0;
      if (Math.abs(this.vz) < 0.01) this.vz = 0;
    }

    // Update position
    const newX = this.x + this.vx * dt;
    const newZ = this.z + this.vz * dt;

    // Terrain collision
    if (terrain) {
      const newY = terrain.getHeightAt(newX, newZ);

      // Fall damage check
      if (this.isGrounded && this.y - newY > 2) {
        const fallHeight = this.y - newY;
        const fallResults = this.anatomy.applyFallDamage(fallHeight);
        // Events handled by caller
      }

      // Check water
      if (newY <= CONFIG.WATER_LEVEL && !this.onHorse) {
        // Can wade in shallow water, swimming not implemented yet
        if (newY < CONFIG.WATER_LEVEL - 1) {
          // Too deep, push back
          return;
        }
      }

      this.x = newX;
      this.z = newZ;
      this.y = Math.max(newY, CONFIG.WATER_LEVEL);
      this.isGrounded = true;
    } else {
      this.x = newX;
      this.z = newZ;
    }
  }

  _updateStamina(dt, effects) {
    // Stamina drain
    if (this.isSprinting && (this.vx !== 0 || this.vz !== 0)) {
      this.stamina -= CONFIG.SPRINT_COST * dt;
      this.staminaRegenDelay = 0.5;
      if (this.stamina <= 0) {
        this.stamina = 0;
        this.isSprinting = false;
      }
    } else if (this.staminaRegenDelay > 0) {
      this.staminaRegenDelay -= dt;
    } else {
      // Regen
      let regenRate = CONFIG.STAMINA_REGEN;
      // Breathing effects
      regenRate *= (1 + (effects.staminaRegen || 0) / 100);
      // Fatigue
      if (this.fatigue > 70) regenRate *= 0.5;
      if (this.hunger < 20) regenRate *= 0.7;

      this.stamina = Math.min(this.maxStamina, this.stamina + regenRate * dt);
    }
  }

  _getTotalWeight() {
    let weight = 0;
    for (const item of Object.values(this.equipment)) {
      if (item && item.weight) weight += item.weight;
    }
    for (const item of this.inventory) {
      if (item && item.weight) weight += item.weight;
    }
    return weight;
  }

  isResting() {
    return this.vx === 0 && this.vz === 0 && !this.combat.inCombat;
  }

  addSkillXP(skill, amount) {
    if (!this.skillXP[skill]) return;
    this.skillXP[skill] += amount;
    // Level up threshold: skill * 100
    while (this.skillXP[skill] >= this.skills[skill] * 100) {
      this.skillXP[skill] -= this.skills[skill] * 100;
      this.skills[skill]++;
      return { levelUp: true, skill, newLevel: this.skills[skill] };
    }
    return null;
  }

  addToInventory(item) {
    if (this.inventory.length >= this.maxInventorySlots) return false;
    this.inventory.push(item);
    return true;
  }

  removeFromInventory(index) {
    if (index >= 0 && index < this.inventory.length) {
      return this.inventory.splice(index, 1)[0];
    }
    return null;
  }

  getState() {
    return {
      position: { x: this.x, y: this.y, z: this.z },
      rotation: this.rotation,
      stamina: this.stamina,
      maxStamina: this.maxStamina,
      health: this.health,
      maxHealth: this.maxHealth,
      hunger: this.hunger,
      thirst: this.thirst,
      fatigue: this.fatigue,
      morale: this.morale,
      isRunning: this.isRunning,
      isSprinting: this.isSprinting,
      onHorse: this.onHorse,
      combat: this.combat.getState(),
      skills: { ...this.skills },
      coins: this.coins,
      injuries: this.anatomy.getInjurySummary(),
      anatomyEffects: this.anatomy.getAggregateEffects(),
      weapon: this.equipment.weapon ? {
        name: this.equipment.weapon.name,
        condition: this.equipment.weapon.getCondition(),
        sharpness: this.equipment.weapon.getSharpnessLabel(),
      } : null,
    };
  }
}

// Quick armor lookup helper
const CONFIG_ARMOR_LOOKUP = {
  padded_gambeson: { protection: 0.15, weight: 2, noise: 0, mobility: 0.95 },
  leather: { protection: 0.2, weight: 3, noise: 0.05, mobility: 0.92 },
  chainmail: { protection: 0.4, weight: 10, noise: 0.3, mobility: 0.8 },
  plate: { protection: 0.65, weight: 18, noise: 0.35, mobility: 0.65 },
};

export { Player };
