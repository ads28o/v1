// ============================================================
// COMBAT SYSTEM — Souls-like with Locational Targeting
// ============================================================

import { CONFIG, WEAPON_COMPONENTS } from './config.js';

// Attack types with targeting zones
const ATTACK_TYPES = {
  // Light attacks
  slash_high: { zone: 'HEAD', type: 'slash', damage_mult: 1.0, speed: 1.0, stamina: CONFIG.ATTACK_COST, range: CONFIG.ATTACK_RANGE },
  slash_mid: { zone: 'TORSO', type: 'slash', damage_mult: 0.9, speed: 1.1, stamina: CONFIG.ATTACK_COST, range: CONFIG.ATTACK_RANGE },
  slash_low: { zone: 'random_leg', type: 'slash', damage_mult: 0.8, speed: 1.0, stamina: CONFIG.ATTACK_COST, range: CONFIG.ATTACK_RANGE },

  // Thrusts
  thrust_high: { zone: 'HEAD', type: 'pierce', damage_mult: 1.2, speed: 0.9, stamina: CONFIG.ATTACK_COST + 3, range: CONFIG.ATTACK_RANGE + 0.3 },
  thrust_mid: { zone: 'TORSO', type: 'pierce', damage_mult: 1.1, speed: 0.95, stamina: CONFIG.ATTACK_COST + 3, range: CONFIG.ATTACK_RANGE + 0.3 },
  thrust_low: { zone: 'random_leg', type: 'pierce', damage_mult: 0.9, speed: 1.0, stamina: CONFIG.ATTACK_COST + 3, range: CONFIG.ATTACK_RANGE + 0.3 },

  // Heavy attacks
  heavy_overhead: { zone: 'HEAD', type: 'slash', damage_mult: 1.8, speed: 0.5, stamina: CONFIG.HEAVY_ATTACK_COST, range: CONFIG.HEAVY_RANGE },
  heavy_sweep: { zone: 'TORSO', type: 'slash', damage_mult: 1.5, speed: 0.55, stamina: CONFIG.HEAVY_ATTACK_COST, range: CONFIG.HEAVY_RANGE },
  heavy_cleave: { zone: 'random_arm', type: 'slash', damage_mult: 1.6, speed: 0.5, stamina: CONFIG.HEAVY_ATTACK_COST, range: CONFIG.HEAVY_RANGE },

  // Special
  pommel_bash: { zone: 'HEAD', type: 'blunt', damage_mult: 0.5, speed: 1.3, stamina: 8, range: 1.5, stun: 1.5 },
  kick: { zone: 'TORSO', type: 'blunt', damage_mult: 0.3, speed: 1.2, stamina: 10, range: 1.5, knockback: 2, breakBlock: true },
  half_sword_thrust: { zone: 'TORSO', type: 'pierce', damage_mult: 1.4, speed: 0.7, stamina: CONFIG.ATTACK_COST + 5, range: 1.8, armor_pierce: 0.3 },

  // Grapple
  grab: { zone: 'TORSO', type: 'grapple', damage_mult: 0, speed: 0.8, stamina: 15, range: 1.2 },
  throw: { zone: 'full_body', type: 'blunt', damage_mult: 0.6, speed: 0.6, stamina: 20, range: 1.0, requires: 'grab', fall_height: 0.5 },
};

class CraftedWeapon {
  constructor(components) {
    this.components = components;
    this.name = components.name || 'Unnamed Sword';
    this.stats = this._calculateStats(components);
    this.durability = this.stats.maxDurability;
    this.sharpness = 1.0; // degrades with use
  }

  _calculateStats(c) {
    const blade = WEAPON_COMPONENTS.BLADE_MATERIALS[c.bladeMaterial] || WEAPON_COMPONENTS.BLADE_MATERIALS.iron;
    const bladeType = WEAPON_COMPONENTS.BLADE_TYPES[c.bladeType] || WEAPON_COMPONENTS.BLADE_TYPES.arming_sword;
    const tip = WEAPON_COMPONENTS.TIP_SHAPES[c.tipShape] || WEAPON_COMPONENTS.TIP_SHAPES.clipped;
    const hilt = WEAPON_COMPONENTS.HILT_MATERIALS[c.hiltMaterial] || WEAPON_COMPONENTS.HILT_MATERIALS.wood;
    const guard = WEAPON_COMPONENTS.CROSSGUARD_TYPES[c.crossguard] || WEAPON_COMPONENTS.CROSSGUARD_TYPES.straight;
    const pommel = WEAPON_COMPONENTS.POMMEL_TYPES[c.pommel] || WEAPON_COMPONENTS.POMMEL_TYPES.disc;
    const sheath = WEAPON_COMPONENTS.SHEATH_TYPES[c.sheath] || WEAPON_COMPONENTS.SHEATH_TYPES.none;

    // Calculate composite stats
    const totalWeight = (blade.weight * bladeType.weight) + hilt.weight + guard.weight + pommel.weight;

    return {
      // Damage
      baseDamage: 10 * blade.damage * bladeType.damage_mult,
      slashDamage: 10 * blade.damage * bladeType.damage_mult * (tip.slash || 1.0) * (bladeType.slash_bonus || 1.0),
      pierceDamage: 10 * blade.damage * bladeType.damage_mult * tip.pierce,

      // Speed (lighter = faster, better grip = faster)
      attackSpeed: bladeType.speed * (2.0 / (1.0 + totalWeight)) * hilt.grip * pommel.balance,
      thrustSpeed: bladeType.speed * tip.thrust_speed * (2.0 / (1.0 + totalWeight)),

      // Reach
      reach: CONFIG.ATTACK_RANGE * bladeType.reach,

      // Defense
      blockEfficiency: guard.block * hilt.grip,
      handProtection: guard.hand_protection,

      // Utility
      pommelBash: pommel.bash_damage,
      disarmBonus: guard.disarm_bonus || 0,
      drawSpeed: sheath.draw_speed,
      armorPierce: tip.pierce > 1.2 ? 0.15 : 0, // needle tips penetrate armor gaps

      // Durability
      maxDurability: 100 * blade.durability * hilt.durability,

      // Weight
      weight: totalWeight,

      // Stamina efficiency (lighter, better grip = less stamina per swing)
      staminaEfficiency: hilt.grip * hilt.comfort * pommel.balance / totalWeight,

      // Maintenance
      sharpenability: blade.sharpenability,
      rustResistance: sheath.rust_protection ? 1.5 : 1.0,
      preservation: sheath.preservation,

      // Cost
      totalCost: blade.cost + hilt.cost + guard.weight * 20 + pommel.weight * 15 + (sheath.cost || 0),

      // Superstition
      superstition: blade.superstition || null,
    };
  }

  calculateStrike(attackType, wielderStrength = 1.0, sharpnessMod = 1.0) {
    const atk = ATTACK_TYPES[attackType];
    if (!atk) return null;

    let damage;
    if (atk.type === 'slash') {
      damage = this.stats.slashDamage * atk.damage_mult * wielderStrength * this.sharpness * sharpnessMod;
    } else if (atk.type === 'pierce') {
      damage = this.stats.pierceDamage * atk.damage_mult * wielderStrength * this.sharpness * sharpnessMod;
    } else if (atk.type === 'blunt') {
      damage = this.stats.pommelBash * atk.damage_mult * wielderStrength;
    } else {
      damage = this.stats.baseDamage * atk.damage_mult * wielderStrength;
    }

    const staminaCost = atk.stamina / this.stats.staminaEfficiency;
    const speed = atk.speed * this.stats.attackSpeed;

    // Degrade weapon
    this.durability = Math.max(0, this.durability - 0.5);
    this.sharpness = Math.max(0.3, this.sharpness - 0.002);

    return {
      damage: Math.round(damage * 10) / 10,
      damageType: atk.type,
      targetZone: atk.zone,
      staminaCost: Math.round(staminaCost),
      windupTime: 1.0 / speed,
      reach: this.stats.reach * (atk.range / CONFIG.ATTACK_RANGE),
      knockback: atk.knockback || 0,
      stun: atk.stun || 0,
      breakBlock: atk.breakBlock || false,
      armorPierce: this.stats.armorPierce + (atk.armor_pierce || 0),
      fallHeight: atk.fall_height || 0,
    };
  }

  sharpen() {
    this.sharpness = Math.min(1.0, this.sharpness + this.stats.sharpenability * 0.3);
  }

  repair(quality = 0.5) {
    this.durability = Math.min(this.stats.maxDurability, this.durability + this.stats.maxDurability * quality);
  }

  getCondition() {
    const durPct = this.durability / this.stats.maxDurability;
    if (durPct > 0.8) return 'Excellent';
    if (durPct > 0.6) return 'Good';
    if (durPct > 0.4) return 'Worn';
    if (durPct > 0.2) return 'Damaged';
    return 'Nearly Broken';
  }

  getSharpnessLabel() {
    if (this.sharpness > 0.9) return 'Razor Sharp';
    if (this.sharpness > 0.7) return 'Sharp';
    if (this.sharpness > 0.5) return 'Adequate';
    if (this.sharpness > 0.35) return 'Dull';
    return 'Very Dull';
  }
}

class CombatSystem {
  constructor() {
    this.inCombat = false;
    this.lockedTarget = null;
    this.targetZone = 'TORSO'; // current aim zone
    this.isBlocking = false;
    this.isDodging = false;
    this.dodgeCooldown = 0;
    this.attackCooldown = 0;
    this.stunTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.lastAttackType = null;

    // Dodge i-frames
    this.iFrames = false;
    this.iFrameTimer = 0;

    // Parry window
    this.parryWindow = 0;
    this.parryWindowMax = 0.15; // 150ms parry window
    this.justParried = false;
  }

  update(deltaTime) {
    if (this.attackCooldown > 0) this.attackCooldown -= deltaTime;
    if (this.dodgeCooldown > 0) this.dodgeCooldown -= deltaTime;
    if (this.stunTimer > 0) this.stunTimer -= deltaTime;
    if (this.comboTimer > 0) {
      this.comboTimer -= deltaTime;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.iFrameTimer > 0) {
      this.iFrameTimer -= deltaTime;
      if (this.iFrameTimer <= 0) this.iFrames = false;
    }
    if (this.parryWindow > 0) {
      this.parryWindow -= deltaTime;
    }
  }

  canAttack(stamina) {
    return this.attackCooldown <= 0 && this.stunTimer <= 0 && !this.isDodging && stamina > 5;
  }

  canDodge(stamina) {
    return this.dodgeCooldown <= 0 && this.stunTimer <= 0 && !this.isDodging && stamina >= CONFIG.DODGE_COST;
  }

  canBlock() {
    return this.stunTimer <= 0 && !this.isDodging;
  }

  executeAttack(weapon, attackType, wielderEffects) {
    if (!weapon) return null;

    // Check arm usability
    const armStrength = wielderEffects.rightArm_usable !== false ?
      (1 + (wielderEffects.rightArm_strength || 0) / 100) : 0.2;

    if (armStrength < 0.3) return { failed: true, reason: 'Arm too injured to swing effectively' };

    const strike = weapon.calculateStrike(attackType, armStrength, 1.0);
    if (!strike) return null;

    this.attackCooldown = strike.windupTime;
    this.comboTimer = 1.0;
    this.comboCount++;
    this.lastAttackType = attackType;

    // Combo damage bonus (diminishing)
    if (this.comboCount > 1) {
      strike.damage *= 1 + Math.min(0.3, this.comboCount * 0.08);
    }

    return strike;
  }

  executeDodge() {
    this.isDodging = true;
    this.dodgeCooldown = CONFIG.DODGE_COOLDOWN;
    this.iFrames = true;
    this.iFrameTimer = 0.25; // 250ms of invincibility

    setTimeout(() => {
      this.isDodging = false;
    }, CONFIG.DODGE_DURATION * 1000);

    return { speed: CONFIG.DODGE_SPEED, duration: CONFIG.DODGE_DURATION };
  }

  startBlock() {
    this.isBlocking = true;
    this.parryWindow = this.parryWindowMax;
  }

  endBlock() {
    this.isBlocking = false;
    this.parryWindow = 0;
    this.justParried = false;
  }

  receiveHit(incomingStrike, armor, anatomy, shieldEquipped) {
    // Check i-frames
    if (this.iFrames) {
      return { dodged: true };
    }

    // Check parry
    if (this.isBlocking && this.parryWindow > 0) {
      this.justParried = true;
      return {
        parried: true,
        riposteWindow: 0.5,
        staggerAttacker: 1.0,
      };
    }

    // Check block
    if (this.isBlocking) {
      const blockEff = shieldEquipped ? 0.8 : 0.3;
      const blockedDamage = incomingStrike.damage * blockEff;
      const throughDamage = incomingStrike.damage - blockedDamage;

      // Stamina cost for blocking
      const blockStaminaCost = CONFIG.BLOCK_COST_PER_HIT * (incomingStrike.damage / 10);

      // If attack breaks block
      if (incomingStrike.breakBlock) {
        this.isBlocking = false;
        this.stunTimer = 1.0;
        // Full damage goes through
        return this._applyDamage(incomingStrike, armor, anatomy);
      }

      if (throughDamage > 2) {
        // Partial damage through block to arms
        anatomy.strikeRegion('LEFT_ARM', throughDamage * 0.5, 'blunt');
      }

      return {
        blocked: true,
        staminaCost: blockStaminaCost,
        throughDamage: throughDamage,
      };
    }

    // Unmitigated hit
    return this._applyDamage(incomingStrike, armor, anatomy);
  }

  _applyDamage(strike, armor, anatomy) {
    // Resolve target zone
    let regionKey = strike.targetZone;
    if (regionKey === 'random_leg') {
      regionKey = Math.random() < 0.5 ? 'LEFT_LEG' : 'RIGHT_LEG';
    } else if (regionKey === 'random_arm') {
      regionKey = Math.random() < 0.5 ? 'LEFT_ARM' : 'RIGHT_ARM';
    }

    // Calculate armor reduction
    const armorSlot = ANATOMY[regionKey]?.armorSlot;
    let armorReduction = 0;
    if (armor && armorSlot && armor[armorSlot]) {
      armorReduction = armor[armorSlot].protection;
      // Armor piercing reduces armor effectiveness
      if (strike.armorPierce) {
        armorReduction *= (1 - strike.armorPierce);
      }
    }

    // Apply to anatomy
    const result = anatomy.strikeRegion(regionKey, strike.damage, strike.damageType, armorReduction);

    if (result) {
      // Knockback
      if (strike.knockback) result.knockback = strike.knockback;
      // Stun
      if (strike.stun) {
        this.stunTimer = strike.stun;
        result.stunned = true;
      }
    }

    return result;
  }

  setTargetZone(zone) {
    this.targetZone = zone;
  }

  cycleTargetZone() {
    const zones = ['HEAD', 'TORSO', 'LEFT_ARM', 'RIGHT_ARM', 'LEFT_LEG', 'RIGHT_LEG'];
    const idx = zones.indexOf(this.targetZone);
    this.targetZone = zones[(idx + 1) % zones.length];
    return this.targetZone;
  }

  getState() {
    return {
      inCombat: this.inCombat,
      targetZone: this.targetZone,
      isBlocking: this.isBlocking,
      isDodging: this.isDodging,
      iFrames: this.iFrames,
      stunned: this.stunTimer > 0,
      canAttack: this.attackCooldown <= 0 && this.stunTimer <= 0,
      comboCount: this.comboCount,
    };
  }
}

export { CombatSystem, CraftedWeapon, ATTACK_TYPES };
