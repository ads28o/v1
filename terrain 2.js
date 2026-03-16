// ============================================================
// TERRAIN SYSTEM — Procedural from Real Europe Geography
// Chunked loading with LOD
// ============================================================

import { CONFIG, EUROPE_DATA } from './config.js';

// Simple noise function (no external deps)
class SimplexNoise {
  constructor(seed = 42) {
    this.seed = seed;
    this.perm = new Uint8Array(512);
    this.grad3 = [
      [1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],
      [1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],
      [0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1],
    ];
    // Initialize permutation
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    // Seed-based shuffle
    let s = seed;
    for (let i = 255; i > 0; i--) {
      s = (s * 16807 + 0) % 2147483647;
      const j = s % (i + 1);
      [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }

  _dot(g, x, y) { return g[0] * x + g[1] * y; }

  noise2D(x, y) {
    // Perlin-style 2D noise
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const aa = this.perm[this.perm[X] + Y] % 12;
    const ab = this.perm[this.perm[X] + Y + 1] % 12;
    const ba = this.perm[this.perm[X + 1] + Y] % 12;
    const bb = this.perm[this.perm[X + 1] + Y + 1] % 12;
    const x1 = this._dot(this.grad3[aa], xf, yf);
    const x2 = this._dot(this.grad3[ba], xf - 1, yf);
    const y1 = this._dot(this.grad3[ab], xf, yf - 1);
    const y2 = this._dot(this.grad3[bb], xf - 1, yf - 1);
    const lerpX1 = x1 + u * (x2 - x1);
    const lerpX2 = y1 + u * (y2 - y1);
    return lerpX1 + v * (lerpX2 - lerpX1);
  }

  fbm(x, y, octaves = 6, lacunarity = 2.0, gain = 0.5) {
    let sum = 0;
    let amp = 1;
    let freq = 1;
    let max = 0;
    for (let i = 0; i < octaves; i++) {
      sum += this.noise2D(x * freq, y * freq) * amp;
      max += amp;
      amp *= gain;
      freq *= lacunarity;
    }
    return sum / max;
  }
}

class TerrainSystem {
  constructor(scene) {
    this.scene = scene;
    this.noise = new SimplexNoise(1347); // seed: game start year
    this.noiseDetail = new SimplexNoise(888);
    this.chunks = new Map(); // key: 'cx,cz' -> mesh
    this.chunkSize = CONFIG.CHUNK_SIZE;
    this.lastPlayerChunk = { x: -999, z: -999 };

    // Pre-calculate Europe heightmap influence
    this.mountainInfluence = this._buildMountainField();
    this.waterBodies = EUROPE_DATA.WATER_BODIES;
    this.rivers = EUROPE_DATA.RIVERS;
  }

  _buildMountainField() {
    // Create a lookup for mountain proximity
    return EUROPE_DATA.MOUNTAINS;
  }

  getHeightAt(worldX, worldZ) {
    // Base continental noise
    const nx = worldX / 80000;
    const nz = worldZ / 80000;
    let height = this.noise.fbm(nx, nz, 6, 2.0, 0.5) * 0.5 + 0.5;

    // Mountain influence
    for (const [name, mountain] of Object.entries(EUROPE_DATA.MOUNTAINS)) {
      for (let i = 0; i < mountain.points.length - 1; i++) {
        const [mx, mz] = mountain.points[i];
        const [mx2, mz2] = mountain.points[Math.min(i + 1, mountain.points.length - 1)];

        // Distance to line segment
        const dist = this._pointToSegmentDist(worldX, worldZ, mx, mz, mx2, mz2);
        const influence = Math.max(0, 1 - dist / mountain.width);
        if (influence > 0) {
          const mNoise = this.noiseDetail.fbm(worldX / 5000, worldZ / 5000, 4) * 0.3 + 0.7;
          height += influence * influence * (mountain.height / CONFIG.TERRAIN_MAX_H) * mNoise;
        }
      }
    }

    // Water bodies (force low terrain)
    for (const [name, water] of Object.entries(this.waterBodies)) {
      const [x1, z1, x2, z2] = water.bounds;
      if (worldX >= x1 && worldX <= x2 && worldZ >= z1 && worldZ <= z2) {
        // Inside water body
        const edgeDist = Math.min(
          worldX - x1, x2 - worldX,
          worldZ - z1, z2 - worldZ
        );
        const edgeBlend = Math.min(1, edgeDist / 5000);
        height = height * (1 - edgeBlend) + (CONFIG.WATER_LEVEL / CONFIG.TERRAIN_MAX_H - 0.1) * edgeBlend;
      }
    }

    // River valleys
    for (const [name, river] of Object.entries(this.rivers)) {
      for (let i = 0; i < river.points.length - 1; i++) {
        const [rx, rz] = river.points[i];
        const [rx2, rz2] = river.points[i + 1];
        const dist = this._pointToSegmentDist(worldX, worldZ, rx, rz, rx2, rz2);
        const riverWidth = river.width * 3; // valley is wider than river
        if (dist < riverWidth) {
          const influence = 1 - dist / riverWidth;
          height -= influence * influence * 0.05; // carve valley
          // River surface
          if (dist < river.width) {
            height = Math.min(height, CONFIG.WATER_LEVEL / CONFIG.TERRAIN_MAX_H);
          }
        }
      }
    }

    // Detail noise
    const detail = this.noiseDetail.fbm(worldX / 500, worldZ / 500, 3, 2.0, 0.6);
    height += detail * 0.02;

    // Clamp and scale
    height = Math.max(0, Math.min(1, height));
    return height * CONFIG.TERRAIN_MAX_H;
  }

  _pointToSegmentDist(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    if (len2 === 0) return Math.sqrt((px - ax) ** 2 + (pz - az) ** 2);
    let t = ((px - ax) * dx + (pz - az) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    const projX = ax + t * dx;
    const projZ = az + t * dz;
    return Math.sqrt((px - projX) ** 2 + (pz - projZ) ** 2);
  }

  getBiomeAt(worldX, worldZ) {
    const height = this.getHeightAt(worldX, worldZ);

    // Check water
    if (height <= CONFIG.WATER_LEVEL) return 'WATER';
    if (height >= CONFIG.SNOW_LEVEL) return 'SNOW';
    if (height >= 180) return 'MOUNTAINS';

    // Check region for farmland near cities
    for (const city of EUROPE_DATA.MAJOR_CITIES) {
      const dist = Math.sqrt((worldX - city.x) ** 2 + (worldZ - city.z) ** 2);
      if (dist < 3000) return 'FARMLAND';
    }

    // Noise-based biome
    const moisture = this.noise.fbm(worldX / 30000 + 100, worldZ / 30000 + 100, 3) * 0.5 + 0.5;
    if (moisture > 0.7 && height < 30) return 'SWAMP';
    if (moisture > 0.5) return 'FOREST';
    if (height < 15) return 'COAST';
    return 'PLAINS';
  }

  getTerrainColor(height, biome) {
    const colors = {
      WATER: [0.15, 0.3, 0.5],
      SNOW: [0.9, 0.9, 0.95],
      MOUNTAINS: [0.4, 0.38, 0.35],
      FARMLAND: [0.45, 0.55, 0.3],
      SWAMP: [0.22, 0.3, 0.18],
      FOREST: [0.15, 0.35, 0.12],
      COAST: [0.55, 0.6, 0.4],
      PLAINS: [0.35, 0.5, 0.25],
    };
    return colors[biome] || colors.PLAINS;
  }

  updateChunks(playerX, playerZ, THREE) {
    const cx = Math.floor(playerX / this.chunkSize);
    const cz = Math.floor(playerZ / this.chunkSize);

    if (cx === this.lastPlayerChunk.x && cz === this.lastPlayerChunk.z) return;
    this.lastPlayerChunk = { x: cx, z: cz };

    const rd = CONFIG.RENDER_DISTANCE;
    const keepChunks = new Set();

    for (let dx = -rd; dx <= rd; dx++) {
      for (let dz = -rd; dz <= rd; dz++) {
        const key = `${cx + dx},${cz + dz}`;
        keepChunks.add(key);

        if (!this.chunks.has(key)) {
          const dist = Math.sqrt(dx * dx + dz * dz);
          const lod = CONFIG.LOD_LEVELS.find(l => dist <= l.dist) || CONFIG.LOD_LEVELS[CONFIG.LOD_LEVELS.length - 1];
          this._createChunk(cx + dx, cz + dz, lod.segments, THREE);
        }
      }
    }

    // Remove far chunks
    for (const [key, mesh] of this.chunks) {
      if (!keepChunks.has(key)) {
        this.scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
        this.chunks.delete(key);
      }
    }
  }

  _createChunk(cx, cz, segments, THREE) {
    const key = `${cx},${cz}`;
    const size = this.chunkSize;
    const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
    geometry.rotateX(-Math.PI / 2);

    const positions = geometry.attributes.position;
    const colors = new Float32Array(positions.count * 3);

    for (let i = 0; i < positions.count; i++) {
      const lx = positions.getX(i);
      const lz = positions.getZ(i);
      const worldX = cx * size + lx + size / 2;
      const worldZ = cz * size + lz + size / 2;

      const height = this.getHeightAt(worldX, worldZ);
      positions.setY(i, height);

      const biome = this.getBiomeAt(worldX, worldZ);
      const color = this.getTerrainColor(height, biome);

      // Add some variation
      const variation = (this.noiseDetail.noise2D(worldX / 50, worldZ / 50) * 0.05);
      colors[i * 3] = Math.max(0, Math.min(1, color[0] + variation));
      colors[i * 3 + 1] = Math.max(0, Math.min(1, color[1] + variation));
      colors[i * 3 + 2] = Math.max(0, Math.min(1, color[2] + variation));
    }

    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshLambertMaterial({
      vertexColors: true,
      flatShading: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(cx * size + size / 2, 0, cz * size + size / 2);
    mesh.receiveShadow = true;
    mesh.castShadow = false;

    this.scene.add(mesh);
    this.chunks.set(key, mesh);
  }

  // Get nearby cities
  getNearbyCities(worldX, worldZ, radius = 10000) {
    return EUROPE_DATA.MAJOR_CITIES.filter(city => {
      const dist = Math.sqrt((worldX - city.x) ** 2 + (worldZ - city.z) ** 2);
      return dist < radius;
    }).map(city => ({
      ...city,
      distance: Math.sqrt((worldX - city.x) ** 2 + (worldZ - city.z) ** 2),
    })).sort((a, b) => a.distance - b.distance);
  }

  // Get current region
  getCurrentRegion(worldX, worldZ) {
    let closestRegion = null;
    let closestDist = Infinity;
    for (const [name, region] of Object.entries(EUROPE_DATA.REGIONS)) {
      const dist = Math.sqrt(
        (worldX - region.center[0]) ** 2 + (worldZ - region.center[1]) ** 2
      );
      if (dist < region.radius && dist < closestDist) {
        closestDist = dist;
        closestRegion = { name, ...region };
      }
    }
    return closestRegion;
  }

  isInWater(worldX, worldZ) {
    return this.getHeightAt(worldX, worldZ) <= CONFIG.WATER_LEVEL;
  }
}

export { TerrainSystem, SimplexNoise };
