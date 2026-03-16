// ============================================================
// ANATOMY & MEDICAL SYSTEM
// Realistic body part tracking with 1400s medicine
// ============================================================

import { ANATOMY, MEDICINE, FALL_DAMAGE } from './config.js';

class BodyPart {
  constructor(def, parentRegion) {
    this.id = def.id;
    this.label = def.label;
    this.maxHP = def.maxHP;
    this.hp = def.maxHP;
    this.region = parentRegion;
    this.vital = def.vital || false;
    this.internal = def.internal || false;
    this.fractureThreshold = def.fractureThreshold || 999;
    this.possibleInjuries = def.injuries || [];
    this.effectDefs = def.effects || {};

    // Current state
    this.injuries = []; // [{type, severity, bleedRate, infected, infectionStage, dayInflicted, treated}]
    this.isBroken = false;
    this.isUsable = true;
    this.healingProgress = {}; // injury index -> progress 0-1
  }

  applyDamage(amount, damageType, armorReduction = 0) {
    const actualDamage = Math.max(1, amount * (1 - armorReduction));
    this.hp = Math.max(0, this.hp - actualDamage);

    // Determine injury type based on damage amount and type
    const injury = this._determineInjury(actualDamage, damageType);
    if (injury) {
      this.injuries.push(injury);
      this._applyInjuryEffects(injury);
    }

    return {
      part: this.id,
      label: this.label,
      damage: actualDamage,
      injury: injury,
      partHP: this.hp,
      fatal: this.vital && this.hp <= 0,
    };
  }

  _determineInjury(damage, damageType) {
    // damageType: 'slash', 'pierce', 'blunt', 'fall', 'crush'
    let type = 'bruise';
    let severity = 1;
    let bleedRate = 0;

    if (damageType === 'slash') {
      if (damage < 5) { type = 'cut'; severity = 1; bleedRate = 0.2; }
      else if (damage < 12) { type = 'cut'; severity = 2; bleedRate = 0.5; }
      else { type = 'deep_cut'; severity = 3; bleedRate = 1.0; }
    } else if (damageType === 'pierce') {
      if (damage < 6) { type = 'cut'; severity = 1; bleedRate = 0.3; }
      else if (damage < 15) { type = 'puncture'; severity = 2; bleedRate = 0.8; }
      else { type = 'puncture'; severity = 3; bleedRate = 1.5; }
    } else if (damageType === 'blunt' || damageType === 'fall') {
      if (damage < 5) { type = 'bruise'; severity = 1; }
      else if (damage < this.fractureThreshold) { type = 'bruise'; severity = 2; }
      else if (damage < this.fractureThreshold * 1.5) { type = 'fracture'; severity = 3; }
      else { type = 'break'; severity = 4; }
    } else if (damageType === 'crush') {
      if (damage < 8) { type = 'bruise'; severity = 2; }
      else if (damage < 15) { type = 'fracture'; severity = 3; }
      else { type = 'crush'; severity = 4; }
    }

    // Only apply injuries this part can have
    if (!this.possibleInjuries.includes(type)) {
      // Downgrade to closest available
      if (this.possibleInjuries.includes('bruise')) type = 'bruise';
      else return null;
    }

    return {
      type,
      severity,
      bleedRate,
      infected: false,
      infectionStage: 'clean',
      dayInflicted: 0, // set by caller
      treated: false,
      treatmentType: null,
      recoveryDaysRemaining: 0,
      permanent: false,
    };
  }

  _applyInjuryEffects(injury) {
    if (injury.type === 'break' || injury.type === 'crush') {
      this.isBroken = true;
    }
    if (injury.type === 'fracture' || injury.type === 'break') {
      // Check if this affects usability
      const effects = this.effectDefs[injury.type];
      if (effects) {
        if (effects.leftArm_usable === false || effects.rightArm_usable === false) {
          this.isUsable = false;
        }
      }
    }
  }

  getActiveEffects() {
    const effects = {};
    for (const injury of this.injuries) {
      const injuryEffects = this.effectDefs[injury.type];
      if (injuryEffects) {
        for (const [key, value] of Object.entries(injuryEffects)) {
          if (typeof value === 'number') {
            effects[key] = (effects[key] || 0) + value;
          } else if (typeof value === 'boolean') {
            effects[key] = value;
          }
        }
      }
    }
    return effects;
  }

  updateRecovery(gameDeltaHours, recoveryModifier = 1.0) {
    const events = [];
    for (let i = this.injuries.length - 1; i >= 0; i--) {
      const injury = this.injuries[i];
      if (injury.treated && injury.recoveryDaysRemaining > 0) {
        const recoveryPerHour = 1 / (injury.recoveryDaysRemaining * 24);
        if (!this.healingProgress[i]) this.healingProgress[i] = 0;
        this.healingProgress[i] += recoveryPerHour * gameDeltaHours / recoveryModifier;

        if (this.healingProgress[i] >= 1.0) {
          events.push({ type: 'healed', part: this.label, injury: injury.type });
          this.injuries.splice(i, 1);
          delete this.healingProgress[i];
          // Re-evaluate state
          this.isBroken = this.injuries.some(inj => inj.type === 'break' || inj.type === 'crush');
          this.isUsable = !this.injuries.some(inj => {
            const eff = this.effectDefs[inj.type];
            return eff && (eff.leftArm_usable === false || eff.rightArm_usable === false);
          });
        }
      }
    }
    return events;
  }

  updateBleeding(gameDeltaSeconds) {
    let totalBleed = 0;
    for (const injury of this.injuries) {
      if (injury.bleedRate > 0 && !injury.bleedStopped) {
        totalBleed += injury.bleedRate * gameDeltaSeconds / 60; // bleedRate is per minute
      }
    }
    return totalBleed;
  }

  updateInfection(gameDeltaHours) {
    const events = [];
    for (const injury of this.injuries) {
      if (injury.infectionStage === 'clean' && !injury.treated && injury.bleedRate > 0) {
        // Untreated wounds can become infected
        const infectionChance = 0.02 * gameDeltaHours; // 2% per game hour
        if (Math.random() < infectionChance) {
          injury.infectionStage = 'inflamed';
          injury.infected = true;
          events.push({ type: 'infection_start', part: this.label, injury: injury.type });
        }
      } else if (injury.infected) {
        const stage = MEDICINE.INFECTION.stages;
        const currentIdx = stage.indexOf(injury.infectionStage);
        if (currentIdx < stage.length - 1) {
          const progressionChance = (MEDICINE.INFECTION.progression_chance[injury.infectionStage] || 0) * gameDeltaHours / 24;
          if (Math.random() < progressionChance) {
            injury.infectionStage = stage[currentIdx + 1];
            events.push({ type: 'infection_progress', part: this.label, stage: injury.infectionStage });
          }
        }
      }
    }
    return events;
  }

  getStatus() {
    return {
      id: this.id,
      label: this.label,
      hp: this.hp,
      maxHP: this.maxHP,
      hpPercent: this.hp / this.maxHP,
      injuries: this.injuries.map(i => ({
        type: i.type,
        severity: i.severity,
        infected: i.infected,
        infectionStage: i.infectionStage,
        treated: i.treated,
        bleeding: i.bleedRate > 0 && !i.bleedStopped,
      })),
      isBroken: this.isBroken,
      isUsable: this.isUsable,
      effects: this.getActiveEffects(),
    };
  }
}

class AnatomySystem {
  constructor() {
    this.bodyParts = {};
    this.regions = {};
    this.bloodLevel = 100; // 0 = dead from blood loss
    this.painLevel = 0;    // 0-100
    this.consciousness = 100; // 0 = unconscious
    this.totalInjuries = 0;

    this._initBody();
  }

  _initBody() {
    for (const [regionKey, regionDef] of Object.entries(ANATOMY)) {
      this.regions[regionKey] = {
        id: regionDef.id,
        label: regionDef.label,
        armorSlot: regionDef.armorSlot,
        vital: regionDef.vital || false,
      };

      for (const [partKey, partDef] of Object.entries(regionDef.parts)) {
        const fullKey = `${regionKey}.${partKey}`;
        this.bodyParts[fullKey] = new BodyPart(partDef, regionKey);
      }
    }
  }

  // Strike a specific body part
  strike(regionKey, partKey, damage, damageType, armorReduction = 0) {
    const fullKey = `${regionKey}.${partKey}`;
    const part = this.bodyParts[fullKey];
    if (!part) return null;

    const result = part.applyDamage(damage, damageType, armorReduction);
    this.totalInjuries++;

    // Update pain
    if (result.injury) {
      this.painLevel = Math.min(100, this.painLevel + result.injury.severity * 10);
      if (this.painLevel > 80) {
        this.consciousness = Math.max(0, this.consciousness - 10);
      }
    }

    return result;
  }

  // Random strike to a region (enemy hits general area)
  strikeRegion(regionKey, damage, damageType, armorReduction = 0) {
    const parts = Object.entries(this.bodyParts).filter(([k]) => k.startsWith(regionKey));
    if (parts.length === 0) return null;

    // Weight toward larger/outer parts
    const nonInternal = parts.filter(([, p]) => !p.internal);
    const target = nonInternal.length > 0 ? nonInternal : parts;
    const [key, part] = target[Math.floor(Math.random() * target.length)];

    return this.strike(
      key.split('.')[0],
      key.split('.')[1],
      damage,
      damageType,
      armorReduction
    );
  }

  // Apply fall damage
  applyFallDamage(heightMeters, surface = 'dirt') {
    const surfaceMod = (FALL_DAMAGE.landing_surface[surface] || { multiplier: 1.0 }).multiplier;
    const effectiveHeight = heightMeters * surfaceMod;

    if (effectiveHeight < FALL_DAMAGE.safe_height) return [];

    const results = [];

    // Find matching height tier
    let tier = FALL_DAMAGE.injury_curve[0];
    for (const t of FALL_DAMAGE.injury_curve) {
      if (effectiveHeight >= t.height) tier = t;
    }

    for (const injuryDef of tier.injuries) {
      if (Math.random() < injuryDef.chance) {
        if (injuryDef.part === 'death') {
          results.push({ fatal: true, cause: 'fall' });
          continue;
        }
        // Resolve random part references
        let regionKey, partKey;
        if (injuryDef.part.startsWith('random_')) {
          const partType = injuryDef.part.replace('random_', '');
          const side = Math.random() < 0.5 ? 'LEFT' : 'RIGHT';
          regionKey = `${side}_LEG`;
          partKey = partType.toUpperCase();
        } else {
          regionKey = 'TORSO';
          partKey = injuryDef.part.toUpperCase();
        }
        const result = this.strike(regionKey, partKey, heightMeters * 2, 'fall');
        if (result) results.push(result);
      }
    }

    return results;
  }

  // Medical treatment
  treatInjury(bodyPartKey, procedureId, practitioner) {
    const part = this.bodyParts[bodyPartKey];
    if (!part) return { success: false, reason: 'Invalid body part' };

    const procedure = MEDICINE.PROCEDURES[procedureId];
    if (!procedure) return { success: false, reason: 'Unknown procedure' };

    const practDef = MEDICINE.PRACTITIONERS[practitioner];
    if (!practDef) return { success: false, reason: 'Unknown practitioner type' };

    // Find untreated injury that this procedure can treat
    const injuryIdx = part.injuries.findIndex(
      i => !i.treated && (procedure.treats.includes(i.type) || procedure.treats.includes('any_non_structural'))
    );
    if (injuryIdx < 0) return { success: false, reason: 'No treatable injury found' };

    const injury = part.injuries[injuryIdx];

    // Calculate success
    let successChance = procedure.success_rate + (practDef.successModifier / 100);
    successChance = Math.max(0.05, Math.min(0.95, successChance));

    const succeeded = Math.random() < successChance;

    if (succeeded) {
      injury.treated = true;
      injury.treatmentType = procedureId;
      injury.recoveryDaysRemaining = procedure.recovery_days[injury.type] || procedure.recovery_days.any || 14;

      if (procedure.stops_bleeding) {
        injury.bleedRate = 0;
        injury.bleedStopped = true;
      }

      // Infection from procedure
      const infectionChance = procedure.infection_chance || 0;
      if (Math.random() < infectionChance) {
        injury.infected = true;
        injury.infectionStage = 'inflamed';
      }

      // Pain during procedure
      this.painLevel = Math.min(100, this.painLevel + (procedure.pain_during || 0) * 0.3);

      return {
        success: true,
        procedure: procedure.label,
        bodyPart: part.label,
        injury: injury.type,
        recoveryDays: injury.recoveryDaysRemaining,
        infectionRisk: infectionChance,
        gotInfected: injury.infected,
      };
    } else {
      // Failed procedure
      this.painLevel = Math.min(100, this.painLevel + (procedure.pain_during || 0) * 0.5);

      // Death chance during dangerous procedures
      if (procedure.death_chance_during && Math.random() < procedure.death_chance_during) {
        return { success: false, fatal: true, reason: 'Patient did not survive the procedure' };
      }

      return {
        success: false,
        reason: 'Procedure failed',
        procedure: procedure.label,
        bodyPart: part.label,
      };
    }
  }

  // Update bleeding, infection, recovery each frame
  update(gameDeltaSeconds, recoveryModifier = 1.0) {
    const events = [];
    const gameDeltaHours = gameDeltaSeconds / 3600;

    let totalBleed = 0;
    for (const [key, part] of Object.entries(this.bodyParts)) {
      // Bleeding
      totalBleed += part.updateBleeding(gameDeltaSeconds);

      // Infection (check less frequently)
      if (gameDeltaHours > 0.01) {
        events.push(...part.updateInfection(gameDeltaHours));
      }

      // Recovery
      events.push(...part.updateRecovery(gameDeltaHours, recoveryModifier));
    }

    // Blood loss
    if (totalBleed > 0) {
      this.bloodLevel = Math.max(0, this.bloodLevel - totalBleed);
      if (this.bloodLevel < 30) {
        this.consciousness = Math.max(0, this.consciousness - 5 * gameDeltaSeconds);
        events.push({ type: 'severe_blood_loss', level: this.bloodLevel });
      }
      if (this.bloodLevel <= 0) {
        events.push({ type: 'death', cause: 'blood_loss' });
      }
    }

    // Natural blood regeneration (slow)
    if (totalBleed === 0 && this.bloodLevel < 100) {
      this.bloodLevel = Math.min(100, this.bloodLevel + 0.5 * gameDeltaHours);
    }

    // Pain natural reduction
    this.painLevel = Math.max(0, this.painLevel - 2 * gameDeltaHours);

    // Consciousness recovery
    if (this.painLevel < 60 && this.bloodLevel > 30) {
      this.consciousness = Math.min(100, this.consciousness + 5 * gameDeltaHours);
    }

    return events;
  }

  // Get aggregate effects on player stats
  getAggregateEffects() {
    const effects = {
      moveSpeed: 0,
      canRun: true,
      canDodge: true,
      leftArm_usable: true,
      rightArm_usable: true,
      leftArm_strength: 0,
      rightArm_strength: 0,
      leftGrip: 0,
      rightGrip: 0,
      vision: 0,
      aimAccuracy: 0,
      breathing: 0,
      staminaRegen: 0,
      pain: this.painLevel,
      consciousness: this.consciousness,
      bloodLevel: this.bloodLevel,
    };

    for (const part of Object.values(this.bodyParts)) {
      const partEffects = part.getActiveEffects();
      for (const [key, value] of Object.entries(partEffects)) {
        if (typeof value === 'boolean') {
          if (value === false && effects[key] === true) effects[key] = false;
          if (key === 'death') effects.dead = true;
          if (key === 'paralysis') effects.paralyzed = true;
        } else if (typeof value === 'number') {
          effects[key] = (effects[key] || 0) + value;
        }
      }
    }

    // Calculate effective movement speed modifier
    effects.moveSpeedMult = Math.max(0, 1 + effects.moveSpeed / 100);
    if (!effects.canRun) effects.moveSpeedMult = Math.min(effects.moveSpeedMult, 0.4);
    if (effects.paralyzed) effects.moveSpeedMult = 0;

    // Pain affects everything
    if (effects.pain > 50) {
      effects.moveSpeedMult *= (1 - (effects.pain - 50) / 200);
      effects.aimAccuracy -= (effects.pain - 50) * 0.3;
    }

    // Low consciousness
    if (effects.consciousness < 50) {
      effects.moveSpeedMult *= effects.consciousness / 50;
      effects.vision -= (50 - effects.consciousness);
    }

    return effects;
  }

  getFullStatus() {
    const status = {};
    for (const [key, part] of Object.entries(this.bodyParts)) {
      status[key] = part.getStatus();
    }
    return {
      parts: status,
      bloodLevel: this.bloodLevel,
      painLevel: this.painLevel,
      consciousness: this.consciousness,
      aggregateEffects: this.getAggregateEffects(),
    };
  }

  // Get injuries summary for UI
  getInjurySummary() {
    const injuries = [];
    for (const [key, part] of Object.entries(this.bodyParts)) {
      for (const injury of part.injuries) {
        injuries.push({
          partId: key,
          partLabel: part.label,
          type: injury.type,
          severity: injury.severity,
          infected: injury.infected,
          infectionStage: injury.infectionStage,
          treated: injury.treated,
          bleeding: injury.bleedRate > 0 && !injury.bleedStopped,
        });
      }
    }
    return injuries;
  }
}

export { AnatomySystem, BodyPart };
