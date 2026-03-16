// ============================================================
// TIME SYSTEM — 1:10 Scale with Medieval Calendar
// ============================================================

import { CONFIG, SUPERSTITION } from './config.js';

const MONTH_NAMES = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];
const MONTH_DAYS = [31,28,31,30,31,30,31,31,30,31,30,31];
const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

// Saints' feast days (simplified, major ones)
const FEAST_DAYS = {
  '1-1': 'Feast of the Circumcision',
  '1-6': 'Epiphany',
  '2-2': 'Candlemas',
  '3-25': 'Feast of the Annunciation',
  '6-24': 'Feast of St John the Baptist',
  '8-15': 'Assumption of the Blessed Virgin',
  '9-29': 'Michaelmas',
  '11-1': 'All Saints\' Day',
  '11-2': 'All Souls\' Day',
  '12-25': 'Christmas Day',
  '12-26': 'Feast of St Stephen',
};

class TimeSystem {
  constructor() {
    this.gameSeconds = 0;
    this.hour = CONFIG.START_HOUR;
    this.minute = 0;
    this.day = CONFIG.START_DAY;
    this.month = CONFIG.START_MONTH;
    this.year = CONFIG.START_YEAR;
    this.totalDays = 0;
    this.paused = false;

    // Lighting state
    this.sunAngle = 0;
    this.sunIntensity = 1;
    this.ambientIntensity = 0.3;
    this.fogDensity = 0;
    this.skyColor = { r: 0.5, g: 0.6, b: 0.8 };
    this.sunColor = { r: 1, g: 0.95, b: 0.8 };

    // Moon phase (28 day cycle)
    this.moonPhase = 0;
    this.isFullMoon = false;

    // Active omens
    this.activeOmens = [];
  }

  update(realDeltaSeconds) {
    if (this.paused) return;

    const gameDelta = realDeltaSeconds * CONFIG.TIME_SCALE;
    this.gameSeconds += gameDelta;

    // Update clock
    this.minute += (gameDelta / 60);
    while (this.minute >= 60) {
      this.minute -= 60;
      this.hour++;
      this._onHourChanged();
    }
    while (this.hour >= 24) {
      this.hour -= 24;
      this._onDayChanged();
    }

    // Update sun position and lighting
    this._updateLighting();

    // Update active omens
    this._updateOmens(gameDelta);
  }

  _onHourChanged() {
    // Church bells at 6am, noon, 6pm
    if (this.hour === 6 || this.hour === 12 || this.hour === 18) {
      this._triggerEvent('church_bells');
    }
    // Midnight events
    if (this.hour === 0) {
      this._checkMidnightEvents();
    }
  }

  _onDayChanged() {
    this.day++;
    this.totalDays++;

    // Month rollover
    const maxDays = MONTH_DAYS[this.month - 1];
    if (this.day > maxDays) {
      this.day = 1;
      this.month++;
      if (this.month > 12) {
        this.month = 1;
        this.year++;
      }
    }

    // Moon phase (full moon every 28 days)
    this.moonPhase = (this.totalDays % 28);
    this.isFullMoon = (this.moonPhase >= 13 && this.moonPhase <= 15);
    if (this.moonPhase === 14) {
      this.addOmen('full_moon');
    }

    // Friday the 13th
    if (this.day === 13 && this.getDayOfWeek() === 'Friday') {
      this.addOmen('friday_13th');
    }

    // Check feast days
    const feastKey = `${this.month}-${this.day}`;
    if (FEAST_DAYS[feastKey]) {
      this._triggerEvent('feast_day', FEAST_DAYS[feastKey]);
    }

    // Random daily omen chance
    if (Math.random() < 0.08) {
      this._randomOmen();
    }
  }

  _updateLighting() {
    const t = this.hour + this.minute / 60;
    const dawn = CONFIG.DAWN_HOUR;
    const sunrise = CONFIG.SUNRISE_HOUR;
    const sunset = CONFIG.SUNSET_HOUR;
    const dusk = CONFIG.DUSK_HOUR;

    if (t < dawn) {
      // Night
      this.sunIntensity = 0;
      this.ambientIntensity = 0.08;
      this.skyColor = { r: 0.02, g: 0.02, b: 0.08 };
    } else if (t < sunrise) {
      // Dawn
      const f = (t - dawn) / (sunrise - dawn);
      this.sunIntensity = f * 0.5;
      this.ambientIntensity = 0.08 + f * 0.22;
      this.skyColor = {
        r: 0.02 + f * 0.5,
        g: 0.02 + f * 0.25,
        b: 0.08 + f * 0.3,
      };
      this.sunColor = { r: 1, g: 0.6 + f * 0.2, b: 0.3 + f * 0.3 };
    } else if (t < 12) {
      // Morning
      const f = (t - sunrise) / (12 - sunrise);
      this.sunIntensity = 0.5 + f * 0.5;
      this.ambientIntensity = 0.3 + f * 0.1;
      this.skyColor = {
        r: 0.52 - f * 0.1,
        g: 0.27 + f * 0.33,
        b: 0.38 + f * 0.42,
      };
      this.sunColor = { r: 1, g: 0.8 + f * 0.15, b: 0.6 + f * 0.2 };
    } else if (t < sunset) {
      // Afternoon -> approaching sunset
      const f = (t - 12) / (sunset - 12);
      this.sunIntensity = 1.0 - f * 0.4;
      this.ambientIntensity = 0.4 - f * 0.1;
      this.skyColor = {
        r: 0.42 + f * 0.2,
        g: 0.6 - f * 0.15,
        b: 0.8 - f * 0.35,
      };
      this.sunColor = { r: 1, g: 0.95 - f * 0.35, b: 0.8 - f * 0.5 };
    } else if (t < dusk) {
      // Dusk
      const f = (t - sunset) / (dusk - sunset);
      this.sunIntensity = 0.6 * (1 - f);
      this.ambientIntensity = 0.3 - f * 0.22;
      this.skyColor = {
        r: 0.62 - f * 0.5,
        g: 0.45 - f * 0.35,
        b: 0.45 - f * 0.3,
      };
      this.sunColor = { r: 1, g: 0.6 - f * 0.3, b: 0.3 - f * 0.2 };
    } else {
      // Night
      this.sunIntensity = 0;
      this.ambientIntensity = 0.08;
      this.skyColor = { r: 0.02, g: 0.02, b: 0.08 };
    }

    // Moon lighting at night
    if (this.sunIntensity === 0) {
      const moonLight = this.isFullMoon ? 0.12 : (this.moonPhase < 7 || this.moonPhase > 21) ? 0.03 : 0.06;
      this.ambientIntensity += moonLight;
    }

    // Sun angle for shadows
    if (t >= sunrise && t <= sunset) {
      this.sunAngle = ((t - sunrise) / (sunset - sunrise)) * Math.PI;
    }

    // Fog (heavier at dawn, in valleys)
    if (t >= dawn - 1 && t <= sunrise + 2) {
      this.fogDensity = 0.5;
    } else {
      this.fogDensity = Math.max(0, this.fogDensity - 0.01);
    }
  }

  _updateOmens(gameDelta) {
    const hoursElapsed = gameDelta / 3600;
    this.activeOmens = this.activeOmens.filter(omen => {
      omen.remainingHours -= hoursElapsed;
      return omen.remainingHours > 0;
    });
  }

  addOmen(omenId) {
    const omenDef = SUPERSTITION.OMENS[omenId];
    if (!omenDef) return;

    // Don't stack same omen
    if (this.activeOmens.find(o => o.id === omenId)) return;

    this.activeOmens.push({
      id: omenId,
      label: omenDef.label,
      type: omenDef.type,
      effects: { ...omenDef.effect },
      remainingHours: omenDef.effect.duration_hours || 6,
      counter: omenDef.counter || null,
    });

    this._triggerEvent('omen', omenDef);
  }

  removeOmen(omenId, effectiveness = 1.0) {
    const idx = this.activeOmens.findIndex(o => o.id === omenId);
    if (idx >= 0) {
      if (effectiveness >= 1.0) {
        this.activeOmens.splice(idx, 1);
      } else {
        this.activeOmens[idx].remainingHours *= (1 - effectiveness);
      }
    }
  }

  _randomOmen() {
    const omenKeys = Object.keys(SUPERSTITION.OMENS).filter(
      k => !SUPERSTITION.OMENS[k].global && k !== 'full_moon' && k !== 'friday_13th'
    );
    const pick = omenKeys[Math.floor(Math.random() * omenKeys.length)];
    this.addOmen(pick);
  }

  _checkMidnightEvents() {
    // Crossroads become dangerous at midnight (superstition)
    this._triggerEvent('midnight');
  }

  _triggerEvent(type, data) {
    if (this._eventCallback) {
      this._eventCallback(type, data);
    }
  }

  onEvent(callback) {
    this._eventCallback = callback;
  }

  // Getters
  getDayOfWeek() {
    // Simplified: just use total days mod 7
    return DAY_NAMES[this.totalDays % 7];
  }

  getMonthName() {
    return MONTH_NAMES[this.month - 1];
  }

  getSeason() {
    if (this.month >= 3 && this.month <= 5) return 'spring';
    if (this.month >= 6 && this.month <= 8) return 'summer';
    if (this.month >= 9 && this.month <= 11) return 'autumn';
    return 'winter';
  }

  getTimeString() {
    const h = Math.floor(this.hour);
    const m = Math.floor(this.minute);
    return `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}`;
  }

  getDateString() {
    return `${this.day} ${this.getMonthName()}, ${this.year} AD`;
  }

  getFullDateString() {
    return `${this.getDayOfWeek()}, ${this.getDateString()}`;
  }

  isDaytime() {
    return this.hour >= CONFIG.SUNRISE_HOUR && this.hour <= CONFIG.SUNSET_HOUR;
  }

  isNight() {
    return this.hour < CONFIG.DAWN_HOUR || this.hour > CONFIG.DUSK_HOUR;
  }

  getLuckModifier() {
    let luck = 0;
    for (const omen of this.activeOmens) {
      if (omen.effects.luck) luck += omen.effects.luck;
    }
    return luck;
  }

  getFormattedState() {
    return {
      time: this.getTimeString(),
      date: this.getFullDateString(),
      season: this.getSeason(),
      dayNight: this.isDaytime() ? 'day' : this.isNight() ? 'night' : 'twilight',
      moonPhase: this.isFullMoon ? 'full' : this.moonPhase < 7 ? 'new' : this.moonPhase < 14 ? 'waxing' : 'waning',
      omens: this.activeOmens.map(o => ({ label: o.label, type: o.type })),
      lighting: {
        sunIntensity: this.sunIntensity,
        ambientIntensity: this.ambientIntensity,
        skyColor: this.skyColor,
        sunColor: this.sunColor,
        sunAngle: this.sunAngle,
        fogDensity: this.fogDensity,
      },
    };
  }
}

export { TimeSystem, FEAST_DAYS, MONTH_NAMES };
