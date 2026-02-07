/**
 * Mini3D Engine - 几何体生成器
 * 支持 Box, Sphere, Plane, Cylinder, Torus 等基本几何体
 */

let geometryIdCounter = 0;

export class Geometry {
  constructor() {
    this.id = ++geometryIdCounter;
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.indices = [];
    this.colors = [];
  }
}

// ======================== BoxGeometry ========================
export class BoxGeometry extends Geometry {
  constructor(width = 1, height = 1, depth = 1) {
    super();
    const w = width / 2, h = height / 2, d = depth / 2;

    // 6 faces, each with 4 vertices
    const faces = [
      // Front (+Z)
      { pos: [[-w,-h,d],[w,-h,d],[w,h,d],[-w,h,d]], normal: [0,0,1] },
      // Back (-Z)
      { pos: [[w,-h,-d],[-w,-h,-d],[-w,h,-d],[w,h,-d]], normal: [0,0,-1] },
      // Top (+Y)
      { pos: [[-w,h,d],[w,h,d],[w,h,-d],[-w,h,-d]], normal: [0,1,0] },
      // Bottom (-Y)
      { pos: [[-w,-h,-d],[w,-h,-d],[w,-h,d],[-w,-h,d]], normal: [0,-1,0] },
      // Right (+X)
      { pos: [[w,-h,d],[w,-h,-d],[w,h,-d],[w,h,d]], normal: [1,0,0] },
      // Left (-X)
      { pos: [[-w,-h,-d],[-w,-h,d],[-w,h,d],[-w,h,-d]], normal: [-1,0,0] },
    ];

    const uvCoords = [[0,0],[1,0],[1,1],[0,1]];

    let vertexOffset = 0;
    for (const face of faces) {
      for (let i = 0; i < 4; i++) {
        this.positions.push(...face.pos[i]);
        this.normals.push(...face.normal);
        this.uvs.push(...uvCoords[i]);
      }
      this.indices.push(
        vertexOffset, vertexOffset + 1, vertexOffset + 2,
        vertexOffset, vertexOffset + 2, vertexOffset + 3
      );
      vertexOffset += 4;
    }
  }
}

// ======================== SphereGeometry ========================
export class SphereGeometry extends Geometry {
  constructor(radius = 0.5, widthSegments = 32, heightSegments = 16) {
    super();
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let y = 0; y <= heightSegments; y++) {
      const v = y / heightSegments;
      const phi = v * Math.PI;

      for (let x = 0; x <= widthSegments; x++) {
        const u = x / widthSegments;
        const theta = u * Math.PI * 2;

        const nx = -Math.cos(theta) * Math.sin(phi);
        const ny = Math.cos(phi);
        const nz = Math.sin(theta) * Math.sin(phi);

        positions.push(nx * radius, ny * radius, nz * radius);
        normals.push(nx, ny, nz);
        uvs.push(u, v);
      }
    }

    for (let y = 0; y < heightSegments; y++) {
      for (let x = 0; x < widthSegments; x++) {
        const a = y * (widthSegments + 1) + x;
        const b = a + widthSegments + 1;
        indices.push(a, b, a + 1);
        indices.push(b, b + 1, a + 1);
      }
    }

    this.positions = positions;
    this.normals = normals;
    this.uvs = uvs;
    this.indices = indices;
  }
}

// ======================== PlaneGeometry ========================
export class PlaneGeometry extends Geometry {
  constructor(width = 1, height = 1, widthSegments = 1, heightSegments = 1) {
    super();
    const hw = width / 2;
    const hh = height / 2;
    const segW = widthSegments;
    const segH = heightSegments;

    for (let iy = 0; iy <= segH; iy++) {
      const y = (iy / segH - 0.5) * height;
      const v = iy / segH;

      for (let ix = 0; ix <= segW; ix++) {
        const x = (ix / segW - 0.5) * width;
        const u = ix / segW;

        this.positions.push(x, 0, -y);
        this.normals.push(0, 1, 0);
        this.uvs.push(u, v);
      }
    }

    for (let iy = 0; iy < segH; iy++) {
      for (let ix = 0; ix < segW; ix++) {
        const a = iy * (segW + 1) + ix;
        const b = a + segW + 1;
        this.indices.push(a, b, a + 1);
        this.indices.push(b, b + 1, a + 1);
      }
    }
  }
}

// ======================== CylinderGeometry ========================
export class CylinderGeometry extends Geometry {
  constructor(radiusTop = 0.5, radiusBottom = 0.5, height = 1, segments = 32) {
    super();
    const halfHeight = height / 2;

    // 侧面
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      const u = i / segments;

      // Top vertex
      this.positions.push(cos * radiusTop, halfHeight, sin * radiusTop);
      const slope = (radiusBottom - radiusTop) / height;
      const ny = 1 / Math.sqrt(1 + slope * slope);
      const nxz = ny * slope;
      this.normals.push(cos * ny, nxz, sin * ny);
      this.uvs.push(u, 0);

      // Bottom vertex
      this.positions.push(cos * radiusBottom, -halfHeight, sin * radiusBottom);
      this.normals.push(cos * ny, nxz, sin * ny);
      this.uvs.push(u, 1);
    }

    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      this.indices.push(a, b, c);
      this.indices.push(b, d, c);
    }

    // 顶盖
    const topCenterIdx = this.positions.length / 3;
    this.positions.push(0, halfHeight, 0);
    this.normals.push(0, 1, 0);
    this.uvs.push(0.5, 0.5);

    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      this.positions.push(Math.cos(theta) * radiusTop, halfHeight, Math.sin(theta) * radiusTop);
      this.normals.push(0, 1, 0);
      this.uvs.push(Math.cos(theta) * 0.5 + 0.5, Math.sin(theta) * 0.5 + 0.5);
    }

    for (let i = 0; i < segments; i++) {
      this.indices.push(topCenterIdx, topCenterIdx + i + 1, topCenterIdx + i + 2);
    }

    // 底盖
    const bottomCenterIdx = this.positions.length / 3;
    this.positions.push(0, -halfHeight, 0);
    this.normals.push(0, -1, 0);
    this.uvs.push(0.5, 0.5);

    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      this.positions.push(Math.cos(theta) * radiusBottom, -halfHeight, Math.sin(theta) * radiusBottom);
      this.normals.push(0, -1, 0);
      this.uvs.push(Math.cos(theta) * 0.5 + 0.5, Math.sin(theta) * 0.5 + 0.5);
    }

    for (let i = 0; i < segments; i++) {
      this.indices.push(bottomCenterIdx, bottomCenterIdx + i + 2, bottomCenterIdx + i + 1);
    }
  }
}

// ======================== TorusGeometry ========================
export class TorusGeometry extends Geometry {
  constructor(radius = 0.5, tube = 0.2, radialSegments = 16, tubularSegments = 32) {
    super();

    for (let j = 0; j <= radialSegments; j++) {
      for (let i = 0; i <= tubularSegments; i++) {
        const u = (i / tubularSegments) * Math.PI * 2;
        const v = (j / radialSegments) * Math.PI * 2;

        const x = (radius + tube * Math.cos(v)) * Math.cos(u);
        const y = tube * Math.sin(v);
        const z = (radius + tube * Math.cos(v)) * Math.sin(u);

        this.positions.push(x, y, z);

        const cx = radius * Math.cos(u);
        const cz = radius * Math.sin(u);
        const nx = x - cx;
        const ny = y;
        const nz = z - cz;
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        this.normals.push(nx / len, ny / len, nz / len);

        this.uvs.push(i / tubularSegments, j / radialSegments);
      }
    }

    for (let j = 0; j < radialSegments; j++) {
      for (let i = 0; i < tubularSegments; i++) {
        const a = j * (tubularSegments + 1) + i;
        const b = a + tubularSegments + 1;
        this.indices.push(a, b, a + 1);
        this.indices.push(b, b + 1, a + 1);
      }
    }
  }
}

// ======================== ConeGeometry ========================
export class ConeGeometry extends Geometry {
  constructor(radius = 0.5, height = 1, segments = 32) {
    super();
    const cyl = new CylinderGeometry(0, radius, height, segments);
    this.positions = cyl.positions;
    this.normals = cyl.normals;
    this.uvs = cyl.uvs;
    this.indices = cyl.indices;
  }
}

// ======================== GridHelper ========================
export class GridGeometry extends Geometry {
  constructor(size = 10, divisions = 10) {
    super();
    const step = size / divisions;
    const half = size / 2;
    let idx = 0;

    for (let i = 0; i <= divisions; i++) {
      const pos = -half + i * step;
      // Lines along Z
      this.positions.push(pos, 0, -half, pos, 0, half);
      // Lines along X
      this.positions.push(-half, 0, pos, half, 0, pos);
      this.normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
      this.uvs.push(0, 0, 1, 1, 0, 0, 1, 1);

      const alpha = (i === divisions / 2) ? 0.5 : 0.15;
      this.colors.push(alpha, alpha, alpha, alpha, alpha, alpha);
      this.colors.push(alpha, alpha, alpha, alpha, alpha, alpha);

      this.indices.push(idx, idx + 1, idx + 1);
      this.indices.push(idx + 2, idx + 3, idx + 3);
      idx += 4;
    }
  }
}
