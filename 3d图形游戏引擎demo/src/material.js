/**
 * Mini3D Engine - 材质系统
 * 支持 PBR 风格的材质属性
 */

// ======================== Material ========================
export class Material {
  constructor(options = {}) {
    this.baseColor = options.baseColor || [1.0, 1.0, 1.0];
    this.metallic = options.metallic ?? 0.0;
    this.roughness = options.roughness ?? 0.5;
    this.emissive = options.emissive ?? 0.0;
    this.opacity = options.opacity ?? 1.0;
    this.wireframe = options.wireframe ?? false;
  }

  clone() {
    return new Material({
      baseColor: [...this.baseColor],
      metallic: this.metallic,
      roughness: this.roughness,
      emissive: this.emissive,
      opacity: this.opacity,
      wireframe: this.wireframe,
    });
  }

  setColor(r, g, b) {
    this.baseColor = [r, g, b];
    return this;
  }

  setColorHex(hex) {
    const r = ((hex >> 16) & 0xff) / 255;
    const g = ((hex >> 8) & 0xff) / 255;
    const b = (hex & 0xff) / 255;
    this.baseColor = [r, g, b];
    return this;
  }
}

// ======================== 预设材质 ========================
export const Materials = {
  /** 红色塑料 */
  redPlastic() {
    return new Material({ baseColor: [0.9, 0.15, 0.15], roughness: 0.4, metallic: 0.0 });
  },
  /** 绿色塑料 */
  greenPlastic() {
    return new Material({ baseColor: [0.15, 0.85, 0.3], roughness: 0.4, metallic: 0.0 });
  },
  /** 蓝色塑料 */
  bluePlastic() {
    return new Material({ baseColor: [0.2, 0.4, 0.95], roughness: 0.35, metallic: 0.0 });
  },
  /** 金色金属 */
  gold() {
    return new Material({ baseColor: [1.0, 0.84, 0.0], roughness: 0.25, metallic: 0.95 });
  },
  /** 银色金属 */
  silver() {
    return new Material({ baseColor: [0.85, 0.85, 0.88], roughness: 0.2, metallic: 0.9 });
  },
  /** 铜色金属 */
  copper() {
    return new Material({ baseColor: [0.85, 0.5, 0.25], roughness: 0.3, metallic: 0.85 });
  },
  /** 白色陶瓷 */
  whiteCeramic() {
    return new Material({ baseColor: [0.95, 0.95, 0.92], roughness: 0.15, metallic: 0.0 });
  },
  /** 暗色地面 */
  darkGround() {
    return new Material({ baseColor: [0.18, 0.18, 0.2], roughness: 0.85, metallic: 0.0 });
  },
  /** 发光材质 */
  emissive(r = 1, g = 1, b = 1, intensity = 2.0) {
    return new Material({ baseColor: [r, g, b], emissive: intensity, roughness: 1.0, metallic: 0.0 });
  },
  /** 半透明玻璃 */
  glass() {
    return new Material({ baseColor: [0.9, 0.95, 1.0], roughness: 0.05, metallic: 0.1 });
  },
  /** 橙色橡胶 */
  orangeRubber() {
    return new Material({ baseColor: [1.0, 0.55, 0.1], roughness: 0.75, metallic: 0.0 });
  },
  /** 紫色金属 */
  purpleMetal() {
    return new Material({ baseColor: [0.6, 0.2, 0.9], roughness: 0.3, metallic: 0.8 });
  },
  /** 青色 */
  cyan() {
    return new Material({ baseColor: [0.1, 0.85, 0.85], roughness: 0.4, metallic: 0.1 });
  },
  /** 自定义颜色 */
  color(r, g, b, roughness = 0.5, metallic = 0.0) {
    return new Material({ baseColor: [r, g, b], roughness, metallic });
  }
};
