// ============================================================
// REALM OF THE IRON CROWN — Master Configuration
// ============================================================

const CONFIG = {
  // --- World Scale (1:10 of real Europe) ---
  WORLD_WIDTH: 400000,
  WORLD_HEIGHT: 350000,
  WORLD_SCALE: 0.1,

  // --- Time (1:10 ratio) ---
  TIME_SCALE: 10,
  DAWN_HOUR: 5.5,
  SUNRISE_HOUR: 6.5,
  SUNSET_HOUR: 19.5,
  DUSK_HOUR: 20.5,
  START_HOUR: 8,
  START_DAY: 15,
  START_MONTH: 3,
  START_YEAR: 1347,

  // --- Chunks ---
  CHUNK_SIZE: 256,
  RENDER_DISTANCE: 6,
  LOD_LEVELS: [
    { dist: 2, segments: 32 },
    { dist: 4, segments: 16 },
    { dist: 6, segments: 8 },
  ],

  // --- Player ---
  PLAYER_HEIGHT: 1.75,
  WALK_SPEED: 1.4,
  RUN_SPEED: 3.5,
  SPRINT_SPEED: 6.0,
  DODGE_SPEED: 8.0,
  DODGE_DURATION: 0.4,
  DODGE_COOLDOWN: 0.6,

  // --- Horse ---
  HORSE_WALK: 2.0,
  HORSE_TROT: 4.5,
  HORSE_CANTER: 8.3,
  HORSE_GALLOP: 13.9,

  // --- Stamina ---
  MAX_STAMINA: 100,
  STAMINA_REGEN: 15,
  SPRINT_COST: 20,
  DODGE_COST: 25,
  ATTACK_COST: 12,
  HEAVY_ATTACK_COST: 28,
  BLOCK_COST_PER_HIT: 10,

  // --- Combat ---
  ATTACK_RANGE: 2.5,
  HEAVY_RANGE: 3.0,
  ARROW_SPEED: 40,
  ARROW_RANGE: 80,
  LOCK_ON_RANGE: 15,

  // --- Camera ---
  CAM_DIST: 6,
  CAM_HEIGHT: 3,
  CAM_SMOOTH: 0.08,
  CAM_ROT_SPEED: 0.003,

  // --- Rendering ---
  FOG_NEAR: 150,
  FOG_FAR: 900,
  SHADOW_MAP: 2048,
  TERRAIN_MAX_H: 300,
  WATER_LEVEL: 5,
  SNOW_LEVEL: 250,
};

// ============================================================
// ANATOMY — Full Body Part Definitions
// Every character has this structure
// ============================================================

const ANATOMY = {
  HEAD: {
    id: 'head',
    label: 'Head',
    maxHP: 30,
    armorSlot: 'helmet',
    vital: true,
    deathThreshold: 0,
    parts: {
      SKULL: {
        id: 'skull', label: 'Skull', maxHP: 25,
        fractureThreshold: 12,
        injuries: ['bruise', 'cut', 'fracture', 'crush'],
        effects: {
          fracture: { consciousness: -50, vision: -30, moveSpeed: -20 },
          crush: { death: true },
        }
      },
      JAW: {
        id: 'jaw', label: 'Jaw', maxHP: 15,
        fractureThreshold: 8,
        injuries: ['bruise', 'fracture', 'dislocation'],
        effects: {
          fracture: { speech: false, eating: -80 },
          dislocation: { speech: false, pain: 40 },
        }
      },
      LEFT_EYE: {
        id: 'left_eye', label: 'Left Eye', maxHP: 5,
        injuries: ['bruise', 'swollen_shut', 'blinded'],
        effects: {
          swollen_shut: { vision: -25, aimAccuracy: -15 },
          blinded: { vision: -40, aimAccuracy: -30, permanent: true },
        }
      },
      RIGHT_EYE: {
        id: 'right_eye', label: 'Right Eye', maxHP: 5,
        injuries: ['bruise', 'swollen_shut', 'blinded'],
        effects: {
          swollen_shut: { vision: -25, aimAccuracy: -15 },
          blinded: { vision: -40, aimAccuracy: -30, permanent: true },
        }
      },
      NOSE: {
        id: 'nose', label: 'Nose', maxHP: 8,
        fractureThreshold: 5,
        injuries: ['bruise', 'fracture'],
        effects: { fracture: { pain: 20, breathing: -10 } }
      },
      NECK: {
        id: 'neck', label: 'Neck', maxHP: 15,
        vital: true,
        injuries: ['bruise', 'cut', 'deep_cut'],
        effects: {
          deep_cut: { bleedRate: 3.0, death_if_untreated_minutes: 5 },
        }
      },
    }
  },

  TORSO: {
    id: 'torso',
    label: 'Torso',
    maxHP: 80,
    armorSlot: 'chestplate',
    vital: true,
    deathThreshold: 0,
    parts: {
      CHEST: {
        id: 'chest', label: 'Chest', maxHP: 40,
        injuries: ['bruise', 'cut', 'deep_cut', 'rib_fracture', 'rib_break'],
        effects: {
          rib_fracture: { pain: 30, breathing: -20, moveSpeed: -10, staminaRegen: -20 },
          rib_break: { pain: 50, breathing: -40, moveSpeed: -25, staminaRegen: -40 },
        }
      },
      ABDOMEN: {
        id: 'abdomen', label: 'Abdomen', maxHP: 30,
        vital: true,
        injuries: ['bruise', 'cut', 'deep_cut', 'puncture'],
        effects: {
          puncture: { bleedRate: 2.0, infection_chance: 0.7, pain: 60 },
        }
      },
      LEFT_SHOULDER: {
        id: 'left_shoulder', label: 'Left Shoulder', maxHP: 20,
        injuries: ['bruise', 'cut', 'dislocation', 'fracture'],
        effects: {
          dislocation: { leftArm_usable: false, pain: 40 },
          fracture: { leftArm_usable: false, pain: 50, moveSpeed: -5 },
        }
      },
      RIGHT_SHOULDER: {
        id: 'right_shoulder', label: 'Right Shoulder', maxHP: 20,
        injuries: ['bruise', 'cut', 'dislocation', 'fracture'],
        effects: {
          dislocation: { rightArm_usable: false, pain: 40 },
          fracture: { rightArm_usable: false, pain: 50, moveSpeed: -5 },
        }
      },
      SPINE: {
        id: 'spine', label: 'Spine', maxHP: 25,
        vital: true,
        injuries: ['bruise', 'fracture', 'break'],
        effects: {
          fracture: { moveSpeed: -50, pain: 80 },
          break: { paralysis: true, moveSpeed: -100 },
        }
      },
      // Internal organs (damaged by deep penetration)
      LEFT_LUNG: {
        id: 'left_lung', label: 'Left Lung', maxHP: 15, internal: true,
        vital: true,
        injuries: ['puncture', 'collapse'],
        effects: {
          puncture: { breathing: -40, staminaRegen: -50, bleedRate: 1.5 },
          collapse: { breathing: -60, staminaRegen: -80, death_if_untreated_minutes: 30 },
        }
      },
      RIGHT_LUNG: {
        id: 'right_lung', label: 'Right Lung', maxHP: 15, internal: true,
        vital: true,
        injuries: ['puncture', 'collapse'],
        effects: {
          puncture: { breathing: -40, staminaRegen: -50, bleedRate: 1.5 },
          collapse: { breathing: -60, staminaRegen: -80, death_if_untreated_minutes: 30 },
        }
      },
      LIVER: {
        id: 'liver', label: 'Liver', maxHP: 12, internal: true,
        vital: true,
        injuries: ['laceration'],
        effects: {
          laceration: { bleedRate: 4.0, death_if_untreated_minutes: 15 },
        }
      },
      STOMACH: {
        id: 'stomach', label: 'Stomach', maxHP: 12, internal: true,
        injuries: ['puncture'],
        effects: {
          puncture: { infection_chance: 0.9, pain: 50, death_if_untreated_minutes: 60 },
        }
      },
    }
  },

  LEFT_ARM: {
    id: 'left_arm',
    label: 'Left Arm',
    maxHP: 35,
    armorSlot: 'gauntlets',
    parts: {
      UPPER_ARM: {
        id: 'left_upper_arm', label: 'Left Upper Arm', maxHP: 18,
        fractureThreshold: 10,
        injuries: ['bruise', 'cut', 'deep_cut', 'fracture', 'break'],
        effects: {
          fracture: { leftArm_strength: -50, pain: 35 },
          break: { leftArm_usable: false, pain: 60 },
        }
      },
      FOREARM: {
        id: 'left_forearm', label: 'Left Forearm', maxHP: 15,
        fractureThreshold: 8,
        injuries: ['bruise', 'cut', 'deep_cut', 'fracture', 'break'],
        effects: {
          fracture: { leftArm_strength: -40, shield_block: -30, pain: 30 },
          break: { leftArm_usable: false, pain: 55 },
        }
      },
      HAND: {
        id: 'left_hand', label: 'Left Hand', maxHP: 10,
        injuries: ['bruise', 'cut', 'fracture', 'finger_break'],
        effects: {
          fracture: { leftGrip: -60, pain: 25 },
          finger_break: { leftGrip: -30, pain: 20 },
        }
      },
    }
  },

  RIGHT_ARM: {
    id: 'right_arm',
    label: 'Right Arm',
    maxHP: 35,
    armorSlot: 'gauntlets',
    parts: {
      UPPER_ARM: {
        id: 'right_upper_arm', label: 'Right Upper Arm', maxHP: 18,
        fractureThreshold: 10,
        injuries: ['bruise', 'cut', 'deep_cut', 'fracture', 'break'],
        effects: {
          fracture: { rightArm_strength: -50, pain: 35 },
          break: { rightArm_usable: false, pain: 60 },
        }
      },
      FOREARM: {
        id: 'right_forearm', label: 'Right Forearm', maxHP: 15,
        fractureThreshold: 8,
        injuries: ['bruise', 'cut', 'deep_cut', 'fracture', 'break'],
        effects: {
          fracture: { rightArm_strength: -40, weapon_control: -30, pain: 30 },
          break: { rightArm_usable: false, pain: 55 },
        }
      },
      HAND: {
        id: 'right_hand', label: 'Right Hand', maxHP: 10,
        injuries: ['bruise', 'cut', 'fracture', 'finger_break'],
        effects: {
          fracture: { rightGrip: -60, pain: 25 },
          finger_break: { rightGrip: -30, pain: 20 },
        }
      },
    }
  },

  LEFT_LEG: {
    id: 'left_leg',
    label: 'Left Leg',
    maxHP: 40,
    armorSlot: 'greaves',
    parts: {
      THIGH: {
        id: 'left_thigh', label: 'Left Thigh', maxHP: 20,
        fractureThreshold: 14,
        injuries: ['bruise', 'cut', 'deep_cut', 'fracture', 'break'],
        effects: {
          fracture: { moveSpeed: -30, pain: 40 },
          break: { moveSpeed: -60, canRun: false, pain: 70 },
          deep_cut: { bleedRate: 1.5, moveSpeed: -20 },
        }
      },
      KNEE: {
        id: 'left_knee', label: 'Left Knee', maxHP: 12,
        injuries: ['bruise', 'dislocation', 'fracture'],
        effects: {
          dislocation: { moveSpeed: -40, canRun: false, pain: 45 },
          fracture: { moveSpeed: -50, canRun: false, canDodge: false, pain: 55 },
        }
      },
      SHIN: {
        id: 'left_shin', label: 'Left Shin', maxHP: 15,
        fractureThreshold: 10,
        injuries: ['bruise', 'cut', 'fracture', 'break'],
        effects: {
          fracture: { moveSpeed: -25, pain: 35 },
          break: { moveSpeed: -55, canRun: false, pain: 60 },
        }
      },
      FOOT: {
        id: 'left_foot', label: 'Left Foot', maxHP: 10,
        injuries: ['bruise', 'cut', 'fracture'],
        effects: {
          fracture: { moveSpeed: -20, pain: 25 },
        }
      },
    }
  },

  RIGHT_LEG: {
    id: 'right_leg',
    label: 'Right Leg',
    maxHP: 40,
    armorSlot: 'greaves',
    parts: {
      THIGH: {
        id: 'right_thigh', label: 'Right Thigh', maxHP: 20,
        fractureThreshold: 14,
        injuries: ['bruise', 'cut', 'deep_cut', 'fracture', 'break'],
        effects: {
          fracture: { moveSpeed: -30, pain: 40 },
          break: { moveSpeed: -60, canRun: false, pain: 70 },
          deep_cut: { bleedRate: 1.5, moveSpeed: -20 },
        }
      },
      KNEE: {
        id: 'right_knee', label: 'Right Knee', maxHP: 12,
        injuries: ['bruise', 'dislocation', 'fracture'],
        effects: {
          dislocation: { moveSpeed: -40, canRun: false, pain: 45 },
          fracture: { moveSpeed: -50, canRun: false, canDodge: false, pain: 55 },
        }
      },
      SHIN: {
        id: 'right_shin', label: 'Right Shin', maxHP: 15,
        fractureThreshold: 10,
        injuries: ['bruise', 'cut', 'fracture', 'break'],
        effects: {
          fracture: { moveSpeed: -25, pain: 35 },
          break: { moveSpeed: -55, canRun: false, pain: 60 },
        }
      },
      FOOT: {
        id: 'right_foot', label: 'Right Foot', maxHP: 10,
        injuries: ['bruise', 'cut', 'fracture'],
        effects: {
          fracture: { moveSpeed: -20, pain: 25 },
        }
      },
    }
  },
};

// ============================================================
// MEDIEVAL MEDICINE — 1400s Procedures & Recovery
// ============================================================

const MEDICINE = {
  // --- Practitioner Types ---
  PRACTITIONERS: {
    BARBER_SURGEON: {
      id: 'barber_surgeon',
      label: 'Barber-Surgeon',
      skills: ['amputation', 'cauterization', 'bone_setting', 'wound_stitching', 'trepanning', 'tooth_extraction'],
      costMultiplier: 1.0,
      availability: 'town',
      successModifier: 0,
    },
    MONK_HERBALIST: {
      id: 'monk_herbalist',
      label: 'Monk Herbalist',
      skills: ['poultice', 'herbal_remedy', 'prayer_healing', 'fever_treatment', 'poison_treatment'],
      costMultiplier: 0.3,  // charity but donations expected
      availability: 'monastery',
      successModifier: 5,   // slightly better hygiene in monasteries
    },
    VILLAGE_HEALER: {
      id: 'village_healer',
      label: 'Village Healer',
      skills: ['poultice', 'bone_setting', 'herbal_remedy', 'wound_stitching'],
      costMultiplier: 0.5,
      availability: 'village',
      successModifier: -10,
    },
    UNIVERSITY_PHYSICIAN: {
      id: 'physician',
      label: 'University Physician',
      skills: ['diagnosis', 'humoral_balancing', 'bloodletting', 'prescription'],
      costMultiplier: 3.0,
      availability: 'city',
      successModifier: 5,
    },
    SELF: {
      id: 'self',
      label: 'Self-Treatment',
      skills: ['basic_bandage', 'splint', 'herbal_remedy'],
      costMultiplier: 0,
      availability: 'anywhere',
      successModifier: -25,
    },
  },

  // --- Procedures ---
  PROCEDURES: {
    basic_bandage: {
      label: 'Bandage Wound',
      treats: ['cut', 'deep_cut'],
      duration_game_hours: 0.25,
      success_rate: 0.85,
      infection_chance: 0.3,
      recovery_days: { cut: 5, deep_cut: 14 },
      pain_during: 10,
      requirements: ['cloth_bandage'],
    },
    wound_stitching: {
      label: 'Stitch Wound',
      treats: ['deep_cut'],
      duration_game_hours: 0.5,
      success_rate: 0.7,
      infection_chance: 0.35,
      recovery_days: { deep_cut: 10 },
      pain_during: 40,
      requirements: ['needle', 'thread'],
    },
    cauterization: {
      label: 'Cauterize with Hot Iron',
      treats: ['deep_cut', 'puncture'],
      duration_game_hours: 0.1,
      success_rate: 0.75,
      infection_chance: 0.15,  // actually reduces infection
      recovery_days: { deep_cut: 12, puncture: 16 },
      pain_during: 90,
      requirements: ['hot_iron'],
      stops_bleeding: true,
    },
    bone_setting: {
      label: 'Set Bone',
      treats: ['fracture', 'break', 'dislocation'],
      duration_game_hours: 1,
      success_rate: 0.6,
      infection_chance: 0.05,
      recovery_days: { fracture: 21, break: 42, dislocation: 7 },
      pain_during: 70,
      requirements: ['splint_wood', 'cloth_bandage'],
      misalignment_chance: 0.3,  // permanent stat reduction if misaligned
    },
    amputation: {
      label: 'Amputation',
      treats: ['break', 'crush', 'gangrene'],
      duration_game_hours: 2,
      success_rate: 0.55,
      infection_chance: 0.45,
      recovery_days: { any: 60 },
      pain_during: 100,
      requirements: ['saw', 'hot_iron', 'cloth_bandage', 'strong_spirits'],
      permanent: true,
      death_chance_during: 0.15,
    },
    trepanning: {
      label: 'Trepanning (Skull Drilling)',
      treats: ['skull_fracture', 'brain_swelling'],
      duration_game_hours: 3,
      success_rate: 0.45,
      infection_chance: 0.5,
      recovery_days: { any: 30 },
      pain_during: 95,
      requirements: ['trepan_drill', 'cloth_bandage'],
      death_chance_during: 0.25,
    },
    poultice: {
      label: 'Herbal Poultice',
      treats: ['bruise', 'cut', 'swollen_shut', 'infection_early'],
      duration_game_hours: 0.5,
      success_rate: 0.6,
      infection_chance: 0.1,
      recovery_days: { bruise: 3, cut: 7, swollen_shut: 5, infection_early: 7 },
      pain_during: 5,
      requirements: ['herbs'],
    },
    herbal_remedy: {
      label: 'Herbal Draught',
      treats: ['fever', 'infection_early', 'pain'],
      duration_game_hours: 0.1,
      success_rate: 0.5,
      recovery_days: { fever: 3, infection_early: 5 },
      pain_during: 0,
      requirements: ['medicinal_herbs'],
      pain_relief: 20,
    },
    bloodletting: {
      label: 'Bloodletting (Humoral Balance)',
      treats: ['fever', 'infection_early', 'headache'],
      duration_game_hours: 1,
      success_rate: 0.3,  // historically not very effective
      recovery_days: { fever: 4, infection_early: 6 },
      pain_during: 15,
      requirements: ['lancet', 'bowl'],
      side_effects: { stamina_max: -10, duration_days: 3 },
    },
    prayer_healing: {
      label: 'Prayer & Blessing',
      treats: ['any_non_structural'],
      duration_game_hours: 1,
      success_rate: 0.1,   // placebo, but superstition system can boost
      recovery_days: { any: 0 },
      pain_during: 0,
      requirements: [],
      morale_boost: 20,
      superstition_boost: true,  // effectiveness scales with faith stat
    },
    splint: {
      label: 'Apply Splint',
      treats: ['fracture'],
      duration_game_hours: 0.5,
      success_rate: 0.65,
      recovery_days: { fracture: 28 },
      pain_during: 30,
      requirements: ['splint_wood', 'cloth_bandage'],
    },
  },

  // --- Infection System ---
  INFECTION: {
    check_interval_hours: 6,
    stages: ['clean', 'inflamed', 'infected', 'septic', 'gangrene'],
    progression_chance: { clean: 0, inflamed: 0.3, infected: 0.4, septic: 0.5 },
    effects: {
      inflamed: { pain: 10, fever_chance: 0.2 },
      infected: { pain: 25, fever_chance: 0.6, hp_drain: 0.5 },
      septic: { pain: 50, fever: true, hp_drain: 2.0, death_chance_per_day: 0.15 },
      gangrene: { pain: 40, requires_amputation: true, death_chance_per_day: 0.3 },
    },
  },

  // --- Recovery Modifiers ---
  RECOVERY: {
    rest_modifier: 0.7,        // resting in bed speeds recovery (lower = faster)
    travel_modifier: 1.4,      // traveling slows recovery
    well_fed_modifier: 0.85,
    starving_modifier: 1.8,
    monastery_modifier: 0.75,  // cleanest conditions available
    field_modifier: 1.5,       // outdoors
  },
};

// ============================================================
// WEAPON CRAFTING — Component System
// ============================================================

const WEAPON_COMPONENTS = {
  BLADE_MATERIALS: {
    iron: { damage: 1.0, durability: 0.8, weight: 1.0, sharpenability: 0.6, cost: 5 },
    low_carbon_steel: { damage: 1.2, durability: 1.0, weight: 0.95, sharpenability: 0.8, cost: 12 },
    high_carbon_steel: { damage: 1.5, durability: 0.9, weight: 0.9, sharpenability: 1.0, cost: 25 },
    pattern_welded: { damage: 1.4, durability: 1.3, weight: 0.92, sharpenability: 0.9, cost: 40 },
    damascus: { damage: 1.6, durability: 1.2, weight: 0.88, sharpenability: 1.1, cost: 80 },
    meteorite_iron: { damage: 1.3, durability: 1.5, weight: 1.1, sharpenability: 0.7, cost: 150, superstition: 'blessed' },
  },

  BLADE_TYPES: {
    short_straight: { length: 0.4, damage_mult: 0.7, speed: 1.3, reach: 0.7, weight: 0.6 },
    arming_sword: { length: 0.75, damage_mult: 1.0, speed: 1.0, reach: 1.0, weight: 1.0 },
    longsword: { length: 0.95, damage_mult: 1.2, speed: 0.85, reach: 1.3, weight: 1.4 },
    greatsword: { length: 1.2, damage_mult: 1.5, speed: 0.6, reach: 1.6, weight: 2.0 },
    falchion: { length: 0.7, damage_mult: 1.1, speed: 0.95, reach: 0.9, weight: 1.1, slash_bonus: 1.3 },
    messer: { length: 0.8, damage_mult: 1.15, speed: 0.9, reach: 1.0, weight: 1.2, slash_bonus: 1.2 },
  },

  TIP_SHAPES: {
    acute_point: { pierce: 1.4, slash: 0.8, thrust_speed: 1.2, desc: 'Narrow, excellent for thrusting through mail' },
    rounded: { pierce: 0.6, slash: 1.2, thrust_speed: 0.9, desc: 'Broad, better for cutting' },
    clipped: { pierce: 1.1, slash: 1.0, thrust_speed: 1.0, desc: 'Balanced point for versatile use' },
    spatulate: { pierce: 0.8, slash: 1.3, thrust_speed: 0.85, desc: 'Wide tip, devastating slashes' },
    needle: { pierce: 1.6, slash: 0.5, thrust_speed: 1.3, desc: 'Extremely narrow, made for gaps in armor' },
  },

  HILT_MATERIALS: {
    wood: { grip: 0.8, durability: 0.6, weight: 0.3, comfort: 0.7, cost: 1 },
    wood_leather_wrap: { grip: 1.0, durability: 0.8, weight: 0.35, comfort: 1.0, cost: 3 },
    bone: { grip: 0.9, durability: 0.7, weight: 0.35, comfort: 0.6, cost: 2 },
    wire_wrapped: { grip: 1.2, durability: 1.0, weight: 0.4, comfort: 0.8, cost: 8 },
    cord_wrapped: { grip: 1.1, durability: 0.7, weight: 0.3, comfort: 0.9, cost: 4 },
    shagreen: { grip: 1.3, durability: 0.9, weight: 0.35, comfort: 1.1, cost: 15 },
  },

  CROSSGUARD_TYPES: {
    none: { block: 0, weight: 0, hand_protection: 0 },
    straight: { block: 1.0, weight: 0.15, hand_protection: 0.7 },
    curved_down: { block: 1.1, weight: 0.18, hand_protection: 0.8, disarm_bonus: 0.1 },
    ring_guard: { block: 0.9, weight: 0.12, hand_protection: 0.9 },
    complex_hilt: { block: 1.3, weight: 0.25, hand_protection: 1.0, disarm_bonus: 0.15 },
    knuckle_bow: { block: 1.2, weight: 0.2, hand_protection: 1.0 },
  },

  POMMEL_TYPES: {
    disc: { balance: 1.0, bash_damage: 3, weight: 0.2 },
    wheel: { balance: 1.1, bash_damage: 4, weight: 0.25 },
    scent_stopper: { balance: 0.9, bash_damage: 5, weight: 0.3 },
    fishtail: { balance: 1.15, bash_damage: 2, weight: 0.15 },
    brazil_nut: { balance: 1.05, bash_damage: 4, weight: 0.22 },
    weighted_sphere: { balance: 0.85, bash_damage: 6, weight: 0.35 },
  },

  SHEATH_TYPES: {
    none: { draw_speed: 1.0, preservation: 0, cost: 0 },
    leather: { draw_speed: 0.9, preservation: 0.7, cost: 3 },
    wood_leather: { draw_speed: 0.85, preservation: 0.9, cost: 8 },
    fur_lined: { draw_speed: 0.8, preservation: 1.0, cost: 12, cold_protection: true },
    oiled_leather: { draw_speed: 0.88, preservation: 1.1, cost: 10, rust_protection: true },
  },
};

// ============================================================
// SUPERSTITION & FAITH — 1400s Catholic Europe
// ============================================================

const SUPERSTITION = {
  // Player's faith/superstition stat (0-100)
  // Higher = more affected by omens, more benefit from blessings
  DEFAULT_FAITH: 70,

  OMENS: {
    black_cat: {
      type: 'bad', label: 'Black Cat Crossed Your Path',
      effect: { luck: -10, duration_hours: 6 },
      npc_reaction: 'fearful',
      counter: 'sign_of_cross',
    },
    raven_flock: {
      type: 'bad', label: 'A Murder of Ravens',
      effect: { luck: -15, combat_accuracy: -5, duration_hours: 12 },
      npc_reaction: 'anxious',
      counter: 'prayer',
    },
    owl_daylight: {
      type: 'bad', label: 'Owl Seen in Daylight',
      effect: { luck: -20, duration_hours: 24 },
      npc_reaction: 'panic',
      counter: 'church_visit',
    },
    solar_eclipse: {
      type: 'terrible', label: 'The Sun Has Gone Dark!',
      effect: { luck: -40, morale: -30, duration_hours: 48 },
      npc_reaction: 'mass_panic',
      counter: 'pilgrimage',
      global: true,
    },
    rainbow: {
      type: 'good', label: 'Rainbow After Storm',
      effect: { luck: 10, morale: 15, duration_hours: 6 },
      npc_reaction: 'hopeful',
    },
    white_deer: {
      type: 'blessed', label: 'A White Stag!',
      effect: { luck: 25, morale: 20, duration_hours: 24 },
      npc_reaction: 'awestruck',
    },
    comet: {
      type: 'terrible', label: 'A Star with a Tail Burns Across the Sky',
      effect: { luck: -30, morale: -20, duration_hours: 72 },
      npc_reaction: 'mass_panic',
      counter: 'pilgrimage',
      global: true,
    },
    broken_mirror: {
      type: 'bad', label: 'Shattered Looking Glass',
      effect: { luck: -15, duration_hours: 168 }, // 7 days!
      counter: 'church_donation',
    },
    horseshoe_found: {
      type: 'good', label: 'Found a Horseshoe',
      effect: { luck: 15, duration_hours: 48 },
    },
    full_moon: {
      type: 'eerie', label: 'Full Moon Rises',
      effect: { npc_aggression: 10, wolf_spawn: true },
      npc_reaction: 'superstitious',
    },
    church_bells: {
      type: 'good', label: 'Church Bells Ring at Dawn',
      effect: { luck: 5, morale: 10, faith_boost: 2, duration_hours: 12 },
    },
    dead_bird: {
      type: 'bad', label: 'Dead Bird at Your Feet',
      effect: { luck: -8, morale: -5, duration_hours: 6 },
      counter: 'sign_of_cross',
    },
    friday_13th: {
      type: 'terrible', label: 'Friday the Thirteenth',
      effect: { luck: -25, duration_hours: 24 },
      npc_reaction: 'fearful',
      global: true,
    },
  },

  COUNTERS: {
    sign_of_cross: { time_seconds: 2, removes_effect: 0.5, faith_req: 20 },
    prayer: { time_seconds: 30, removes_effect: 0.7, faith_req: 40 },
    church_visit: { time_seconds: 300, removes_effect: 0.9, faith_req: 30 },
    church_donation: { time_seconds: 60, removes_effect: 0.8, faith_req: 20, cost: 'varies' },
    pilgrimage: { time_seconds: 0, removes_effect: 1.0, faith_req: 50, requires: 'travel_to_shrine' },
    holy_relic: { time_seconds: 10, removes_effect: 1.0, faith_req: 10, requires: 'relic_item' },
  },

  // Church mechanics
  CHURCH: {
    confession: {
      duration_minutes: 10,
      effects: { morale: 15, faith: 5, guilt: -30 },
      cooldown_days: 7,
    },
    mass: {
      duration_minutes: 60,
      effects: { morale: 20, faith: 10, luck: 5 },
      available: 'sunday',
    },
    tithe: {
      cost_percent: 10,
      effects: { faith: 3, reputation_church: 5 },
      frequency: 'weekly',
    },
    blessing: {
      cost: 5,
      effects: { luck: 8, duration_hours: 24 },
      requires: 'priest',
    },
    saints_relic: {
      types: ['bone_fragment', 'cloth_piece', 'vial_of_blood', 'saints_tooth'],
      effects: { faith: 5, luck: 10, prayer_power: 1.5 },
      cost: 'very_expensive',
      authenticity_chance: 0.15, // most relics were fake!
      superstition_effect: 'works_if_believed', // faith stat determines effectiveness
    },
  },

  // NPC superstitious behaviors
  NPC_BELIEFS: {
    wont_travel_at_night: 0.7,       // 70% of NPCs
    avoids_crossroads_at_midnight: 0.5,
    spits_when_sees_magpie: 0.4,
    wont_walk_under_ladder: 0.6,
    carries_charm: 0.3,
    fears_left_handed: 0.2,
    fears_redheads: 0.15,
    fears_deformed: 0.4,
    fears_foreigners: 0.35,
    respects_clergy: 0.8,
    fears_witchcraft_accusation: 0.9,
  },
};

// ============================================================
// EUROPEAN GEOGRAPHY — Major Landmarks & Settlements (1347)
// Coordinates in game units (1:10 scale, origin = SW corner)
// Rough mapping: x = 0-400000 (W to E), z = 0-350000 (S to N)
// ============================================================

const EUROPE_DATA = {
  REGIONS: {
    england: { center: [50000, 290000], radius: 30000, kingdom: 'Kingdom of England' },
    france: { center: [70000, 240000], radius: 50000, kingdom: 'Kingdom of France' },
    castile: { center: [45000, 170000], radius: 35000, kingdom: 'Kingdom of Castile' },
    aragon: { center: [70000, 175000], radius: 20000, kingdom: 'Kingdom of Aragon' },
    hre: { center: [140000, 260000], radius: 60000, kingdom: 'Holy Roman Empire' },
    italy_north: { center: [130000, 220000], radius: 25000, kingdom: 'Various Italian States' },
    papal_states: { center: [135000, 200000], radius: 15000, kingdom: 'Papal States' },
    naples: { center: [145000, 185000], radius: 20000, kingdom: 'Kingdom of Naples' },
    poland: { center: [200000, 275000], radius: 35000, kingdom: 'Kingdom of Poland' },
    hungary: { center: [200000, 240000], radius: 30000, kingdom: 'Kingdom of Hungary' },
    scandinavia: { center: [140000, 320000], radius: 50000, kingdom: 'Scandinavian Kingdoms' },
    scotland: { center: [45000, 310000], radius: 15000, kingdom: 'Kingdom of Scotland' },
    ireland: { center: [30000, 295000], radius: 12000, kingdom: 'Lordship of Ireland' },
    portugal: { center: [30000, 175000], radius: 12000, kingdom: 'Kingdom of Portugal' },
    byzantium: { center: [270000, 200000], radius: 25000, kingdom: 'Byzantine Empire' },
    serbia: { center: [220000, 215000], radius: 15000, kingdom: 'Serbian Empire' },
    golden_horde: { center: [320000, 270000], radius: 60000, kingdom: 'Golden Horde' },
  },

  MAJOR_CITIES: [
    { name: 'London', x: 50000, z: 285000, pop: 80000, type: 'capital', kingdom: 'england' },
    { name: 'Paris', x: 72000, z: 252000, pop: 200000, type: 'capital', kingdom: 'france' },
    { name: 'Rome', x: 135000, z: 198000, pop: 30000, type: 'holy_city', kingdom: 'papal_states' },
    { name: 'Avignon', x: 88000, z: 218000, pop: 40000, type: 'papal_seat', kingdom: 'papal_states' },
    { name: 'Constantinople', x: 270000, z: 200000, pop: 100000, type: 'capital', kingdom: 'byzantium' },
    { name: 'Venice', x: 135000, z: 228000, pop: 110000, type: 'trade_hub', kingdom: 'italy_north' },
    { name: 'Florence', x: 128000, z: 215000, pop: 95000, type: 'trade_hub', kingdom: 'italy_north' },
    { name: 'Genoa', x: 115000, z: 222000, pop: 75000, type: 'port', kingdom: 'italy_north' },
    { name: 'Barcelona', x: 72000, z: 185000, pop: 35000, type: 'port', kingdom: 'aragon' },
    { name: 'Toledo', x: 48000, z: 175000, pop: 30000, type: 'city', kingdom: 'castile' },
    { name: 'Lisbon', x: 28000, z: 175000, pop: 35000, type: 'port', kingdom: 'portugal' },
    { name: 'Bruges', x: 77000, z: 275000, pop: 45000, type: 'trade_hub', kingdom: 'france' },
    { name: 'Ghent', x: 80000, z: 275000, pop: 60000, type: 'trade_hub', kingdom: 'france' },
    { name: 'Cologne', x: 110000, z: 270000, pop: 40000, type: 'city', kingdom: 'hre' },
    { name: 'Prague', x: 160000, z: 265000, pop: 40000, type: 'capital', kingdom: 'hre' },
    { name: 'Vienna', x: 170000, z: 250000, pop: 25000, type: 'city', kingdom: 'hre' },
    { name: 'Krakow', x: 195000, z: 265000, pop: 20000, type: 'capital', kingdom: 'poland' },
    { name: 'Buda', x: 195000, z: 245000, pop: 25000, type: 'capital', kingdom: 'hungary' },
    { name: 'Milan', x: 120000, z: 228000, pop: 100000, type: 'city', kingdom: 'italy_north' },
    { name: 'Naples', x: 145000, z: 190000, pop: 60000, type: 'capital', kingdom: 'naples' },
    { name: 'Edinburgh', x: 45000, z: 310000, pop: 10000, type: 'capital', kingdom: 'scotland' },
    { name: 'Dublin', x: 30000, z: 295000, pop: 8000, type: 'city', kingdom: 'ireland' },
    { name: 'Seville', x: 40000, z: 165000, pop: 25000, type: 'city', kingdom: 'castile' },
    { name: 'Nuremberg', x: 130000, z: 262000, pop: 20000, type: 'trade_hub', kingdom: 'hre' },
    { name: 'Hamburg', x: 120000, z: 290000, pop: 15000, type: 'port', kingdom: 'hre' },
    { name: 'Lubeck', x: 125000, z: 295000, pop: 25000, type: 'trade_hub', kingdom: 'hre' },
    { name: 'Bordeaux', x: 60000, z: 225000, pop: 30000, type: 'port', kingdom: 'france' },
    { name: 'Lyon', x: 88000, z: 230000, pop: 25000, type: 'city', kingdom: 'france' },
    { name: 'Marseille', x: 90000, z: 215000, pop: 15000, type: 'port', kingdom: 'france' },
    { name: 'Palermo', x: 140000, z: 178000, pop: 50000, type: 'city', kingdom: 'naples' },
    { name: 'Santiago de Compostela', x: 28000, z: 185000, pop: 10000, type: 'pilgrimage', kingdom: 'castile' },
    { name: 'Canterbury', x: 55000, z: 283000, pop: 10000, type: 'pilgrimage', kingdom: 'england' },
    { name: 'York', x: 50000, z: 295000, pop: 12000, type: 'city', kingdom: 'england' },
    { name: 'Sarai', x: 320000, z: 260000, pop: 75000, type: 'capital', kingdom: 'golden_horde' },
    { name: 'Novgorod', x: 230000, z: 310000, pop: 30000, type: 'trade_hub', kingdom: 'golden_horde' },
    { name: 'Kiev', x: 240000, z: 270000, pop: 20000, type: 'city', kingdom: 'golden_horde' },
    { name: 'Stockholm', x: 155000, z: 315000, pop: 6000, type: 'city', kingdom: 'scandinavia' },
    { name: 'Bergen', x: 100000, z: 320000, pop: 7000, type: 'port', kingdom: 'scandinavia' },
    { name: 'Zurich', x: 115000, z: 245000, pop: 10000, type: 'city', kingdom: 'hre' },
  ],

  // Major rivers (simplified waypoints in game coordinates)
  RIVERS: {
    thames: { name: 'Thames', points: [[45000,285000],[50000,285000],[55000,283000]], width: 80 },
    seine: { name: 'Seine', points: [[62000,252000],[72000,252000],[78000,248000]], width: 100 },
    rhine: { name: 'Rhine', points: [[110000,248000],[115000,260000],[110000,270000],[115000,290000]], width: 150 },
    danube: { name: 'Danube', points: [[120000,250000],[170000,250000],[200000,240000],[250000,220000],[270000,210000]], width: 200 },
    loire: { name: 'Loire', points: [[55000,240000],[65000,238000],[80000,235000]], width: 120 },
    rhone: { name: 'Rhône', points: [[88000,245000],[88000,230000],[90000,215000]], width: 130 },
    po: { name: 'Po', points: [[110000,225000],[120000,225000],[135000,225000]], width: 100 },
    elbe: { name: 'Elbe', points: [[120000,265000],[120000,280000],[120000,290000]], width: 120 },
    vistula: { name: 'Vistula', points: [[195000,265000],[195000,280000],[200000,295000]], width: 110 },
    dnieper: { name: 'Dnieper', points: [[240000,270000],[240000,250000],[240000,230000]], width: 150 },
    volga: { name: 'Volga', points: [[300000,310000],[310000,280000],[320000,260000]], width: 250 },
    tiber: { name: 'Tiber', points: [[130000,210000],[135000,200000],[135000,195000]], width: 60 },
    tagus: { name: 'Tagus', points: [[28000,175000],[38000,175000],[50000,175000]], width: 120 },
    ebro: { name: 'Ebro', points: [[55000,185000],[65000,183000],[75000,183000]], width: 80 },
    garonne: { name: 'Garonne', points: [[55000,225000],[62000,222000],[70000,218000]], width: 90 },
  },

  // Mountain ranges (center point + extent)
  MOUNTAINS: {
    alps: { points: [[100000,240000],[120000,235000],[140000,240000]], height: 280, width: 15000 },
    pyrenees: { points: [[55000,195000],[70000,195000],[80000,195000]], height: 250, width: 8000 },
    carpathians: { points: [[180000,255000],[200000,240000],[220000,230000]], height: 200, width: 12000 },
    apennines: { points: [[125000,220000],[135000,210000],[140000,195000]], height: 180, width: 6000 },
    scottish_highlands: { points: [[40000,310000],[48000,315000]], height: 120, width: 8000 },
    scandinavian: { points: [[100000,320000],[120000,330000],[140000,340000]], height: 200, width: 15000 },
    cantabrian: { points: [[32000,190000],[42000,190000]], height: 160, width: 5000 },
    massif_central: { points: [[75000,230000],[82000,225000]], height: 140, width: 10000 },
  },

  // Seas and coasts (bounding boxes for water)
  WATER_BODIES: {
    atlantic: { type: 'ocean', bounds: [0, 160000, 25000, 340000] },
    north_sea: { type: 'sea', bounds: [40000, 280000, 120000, 340000] },
    english_channel: { type: 'sea', bounds: [40000, 275000, 75000, 285000] },
    mediterranean: { type: 'sea', bounds: [30000, 160000, 280000, 200000] },
    baltic: { type: 'sea', bounds: [125000, 290000, 200000, 330000] },
    black_sea: { type: 'sea', bounds: [250000, 210000, 330000, 240000] },
    adriatic: { type: 'sea', bounds: [138000, 195000, 165000, 230000] },
    tyrrhenian: { type: 'sea', bounds: [120000, 178000, 140000, 200000] },
    bay_of_biscay: { type: 'sea', bounds: [30000, 210000, 58000, 250000] },
  },
};

// ============================================================
// ARMOR SYSTEM
// ============================================================

const ARMOR = {
  MATERIALS: {
    cloth: { protection: 0.05, weight: 0.5, cost: 2, noise: 0, mobility: 1.0 },
    padded_gambeson: { protection: 0.15, weight: 2, cost: 8, noise: 0, mobility: 0.95 },
    leather: { protection: 0.2, weight: 3, cost: 12, noise: 0.05, mobility: 0.92 },
    studded_leather: { protection: 0.25, weight: 4, cost: 18, noise: 0.1, mobility: 0.9 },
    chainmail: { protection: 0.4, weight: 10, cost: 80, noise: 0.3, mobility: 0.8 },
    brigandine: { protection: 0.45, weight: 9, cost: 60, noise: 0.15, mobility: 0.82 },
    splint: { protection: 0.5, weight: 12, cost: 50, noise: 0.25, mobility: 0.75 },
    plate: { protection: 0.65, weight: 18, cost: 200, noise: 0.35, mobility: 0.65 },
    full_plate: { protection: 0.75, weight: 25, cost: 500, noise: 0.4, mobility: 0.55 },
  },
  SLOTS: ['helmet', 'gorget', 'chestplate', 'pauldrons', 'gauntlets', 'greaves', 'boots', 'shield'],
};

// ============================================================
// FALL DAMAGE — Realistic
// ============================================================

const FALL_DAMAGE = {
  // height in meters -> injury outcomes
  safe_height: 1.5,
  injury_curve: [
    { height: 2, injuries: [{ part: 'random_leg', type: 'bruise', chance: 0.3 }] },
    { height: 3, injuries: [
      { part: 'random_leg', type: 'bruise', chance: 0.6 },
      { part: 'random_foot', type: 'fracture', chance: 0.2 },
    ]},
    { height: 5, injuries: [
      { part: 'random_leg', type: 'fracture', chance: 0.5 },
      { part: 'random_foot', type: 'fracture', chance: 0.4 },
      { part: 'random_knee', type: 'dislocation', chance: 0.3 },
    ]},
    { height: 8, injuries: [
      { part: 'random_leg', type: 'break', chance: 0.6 },
      { part: 'spine', type: 'fracture', chance: 0.2 },
      { part: 'random_arm', type: 'fracture', chance: 0.3 },
    ]},
    { height: 12, injuries: [
      { part: 'random_leg', type: 'break', chance: 0.8 },
      { part: 'spine', type: 'fracture', chance: 0.5 },
      { part: 'skull', type: 'fracture', chance: 0.3 },
    ]},
    { height: 20, injuries: [
      { part: 'spine', type: 'break', chance: 0.7 },
      { part: 'skull', type: 'fracture', chance: 0.5 },
      { part: 'death', chance: 0.4 },
    ]},
  ],
  landing_surface: {
    stone: { multiplier: 1.3 },
    dirt: { multiplier: 1.0 },
    grass: { multiplier: 0.9 },
    water_shallow: { multiplier: 0.7 },
    water_deep: { multiplier: 0.4 },
    hay: { multiplier: 0.3 },
    snow: { multiplier: 0.5 },
  },
  armor_reduction: 0.15,  // heavy armor slightly reduces fall injury chance
};

export { CONFIG, ANATOMY, MEDICINE, WEAPON_COMPONENTS, SUPERSTITION, EUROPE_DATA, ARMOR, FALL_DAMAGE };
