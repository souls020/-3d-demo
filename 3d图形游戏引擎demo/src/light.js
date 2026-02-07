/**
 * Mini3D Engine - 光照系统
 * 支持方向光和点光源
 */

import { Vector3 } from './math.js';

// ======================== DirectionalLight ========================
export class DirectionalLight {
  constructor(options = {}) {
    this.type = 'directional';
    this.direction = options.direction || new Vector3(-0.5, -1, -0.5).normalize();
    this.color = options.color || [1.0, 1.0, 1.0];
    this.intensity = options.intensity ?? 1.0;
    this.castShadow = options.castShadow ?? false;
  }

  setDirection(x, y, z) {
    this.direction.set(x, y, z).normalize();
    return this;
  }

  setColor(r, g, b) {
    this.color = [r, g, b];
    return this;
  }

  setIntensity(intensity) {
    this.intensity = intensity;
    return this;
  }
}

// ======================== PointLight ========================
export class PointLight {
  constructor(options = {}) {
    this.type = 'point';
    this.position = options.position || new Vector3(0, 2, 0);
    this.color = options.color || [1.0, 1.0, 1.0];
    this.intensity = options.intensity ?? 1.5;
    this.range = options.range ?? 10;
  }

  setPosition(x, y, z) {
    this.position.set(x, y, z);
    return this;
  }

  setColor(r, g, b) {
    this.color = [r, g, b];
    return this;
  }

  setIntensity(intensity) {
    this.intensity = intensity;
    return this;
  }

  setRange(range) {
    this.range = range;
    return this;
  }
}

// ======================== AmbientLight ========================
export class AmbientLight {
  constructor(color = [0.15, 0.15, 0.2], intensity = 0.5) {
    this.type = 'ambient';
    this.color = color;
    this.intensity = intensity;
  }
}
