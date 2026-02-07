/**
 * Mini3D Engine - 演示场景入口
 * 展示引擎的各种功能
 */

import { Engine } from './src/engine.js';
import { Scene } from './src/scene.js';
import { GameObject } from './src/scene.js';
import { Camera } from './src/camera.js';
import { Material, Materials } from './src/material.js';
import { DirectionalLight, PointLight } from './src/light.js';
import { Vector3, MathUtils } from './src/math.js';
import {
  BoxGeometry,
  SphereGeometry,
  PlaneGeometry,
  CylinderGeometry,
  TorusGeometry,
  ConeGeometry,
} from './src/geometry.js';

// ======================== 创建引擎实例 ========================
const engine = new Engine('glCanvas');

// ======================== 初始化回调 ========================
engine.onInit = async (eng) => {
  const scene = eng.scene;

  // ---------- 环境设置 ----------
  scene.backgroundColor = [0.02, 0.02, 0.04];
  scene.ambientColor = [0.12, 0.12, 0.18];
  scene.ambientIntensity = 0.7;
  scene.setFog([0.02, 0.02, 0.04], 15, 60);

  // ---------- 光照 ----------
  // 主方向光（太阳光）
  const sunLight = new DirectionalLight({
    direction: new Vector3(-0.3, -0.8, -0.5),
    color: [1.0, 0.95, 0.85],
    intensity: 1.2,
  });
  scene.addLight(sunLight);

  // 补光
  const fillLight = new DirectionalLight({
    direction: new Vector3(0.5, -0.3, 0.8),
    color: [0.4, 0.5, 0.8],
    intensity: 0.4,
  });
  scene.addLight(fillLight);

  // 动态点光源
  const pointLight1 = new PointLight({
    position: new Vector3(3, 3, 3),
    color: [0.3, 0.6, 1.0],
    intensity: 2.0,
    range: 15,
  });
  scene.addLight(pointLight1);

  const pointLight2 = new PointLight({
    position: new Vector3(-3, 2, -3),
    color: [1.0, 0.4, 0.2],
    intensity: 1.8,
    range: 12,
  });
  scene.addLight(pointLight2);

  // ---------- 地面 ----------
  const ground = new GameObject('Ground');
  ground.geometry = new PlaneGeometry(40, 40, 20, 20);
  ground.material = Materials.darkGround();
  ground.setPosition(0, 0, 0);
  scene.add(ground);

  // ---------- 中心展台（圆柱） ----------
  const pedestal = new GameObject('Pedestal');
  pedestal.geometry = new CylinderGeometry(1.5, 1.5, 0.3, 48);
  pedestal.material = new Material({ baseColor: [0.12, 0.12, 0.15], roughness: 0.2, metallic: 0.8 });
  pedestal.setPosition(0, 0.15, 0);
  scene.add(pedestal);

  // ---------- 中心球体 ----------
  const centerSphere = new GameObject('CenterSphere');
  centerSphere.geometry = new SphereGeometry(0.8, 48, 32);
  centerSphere.material = Materials.gold();
  centerSphere.setPosition(0, 1.5, 0);
  centerSphere.onUpdate = (dt, obj) => {
    obj.position.y = 1.5 + Math.sin(engine.time.elapsed * 1.5) * 0.2;
    obj.transform.rotateY(dt * 0.8);
    obj.transform._dirty = true;
  };
  scene.add(centerSphere);

  // ---------- 环绕物体 ----------
  const orbitObjects = [];
  const orbitMaterials = [
    Materials.redPlastic(),
    Materials.bluePlastic(),
    Materials.greenPlastic(),
    Materials.purpleMetal(),
    Materials.cyan(),
    Materials.orangeRubber(),
  ];

  const orbitGeometries = [
    new BoxGeometry(0.6, 0.6, 0.6),
    new SphereGeometry(0.35, 24, 16),
    new ConeGeometry(0.35, 0.7, 24),
    new TorusGeometry(0.3, 0.12, 12, 24),
    new CylinderGeometry(0.25, 0.25, 0.7, 24),
    new BoxGeometry(0.8, 0.3, 0.3),
  ];

  for (let i = 0; i < 6; i++) {
    const obj = new GameObject(`OrbitObj_${i}`);
    obj.geometry = orbitGeometries[i];
    obj.material = orbitMaterials[i];

    const angle = (i / 6) * Math.PI * 2;
    const radius = 3.5;
    obj.setPosition(
      Math.cos(angle) * radius,
      1.2,
      Math.sin(angle) * radius
    );

    const idx = i;
    obj.onUpdate = (dt, o) => {
      const t = engine.time.elapsed;
      const a = (idx / 6) * Math.PI * 2 + t * 0.4;
      o.position.x = Math.cos(a) * radius;
      o.position.z = Math.sin(a) * radius;
      o.position.y = 1.2 + Math.sin(t * 2 + idx) * 0.3;
      o.transform.rotateY(dt * 1.5);
      o.transform.rotateX(dt * 0.7);
      o.transform._dirty = true;
    };

    scene.add(obj);
    orbitObjects.push(obj);
  }

  // ---------- 装饰柱 ----------
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const dist = 7;

    const pillar = new GameObject(`Pillar_${i}`);
    pillar.geometry = new CylinderGeometry(0.15, 0.18, 2.5, 16);
    pillar.material = Materials.silver();
    pillar.setPosition(Math.cos(angle) * dist, 1.25, Math.sin(angle) * dist);
    scene.add(pillar);

    // 柱顶球
    const topBall = new GameObject(`PillarTop_${i}`);
    topBall.geometry = new SphereGeometry(0.2, 16, 12);
    topBall.material = Materials.emissive(0.3, 0.6, 1.0, 0.8);
    topBall.setPosition(Math.cos(angle) * dist, 2.7, Math.sin(angle) * dist);

    const ballIdx = i;
    topBall.onUpdate = (dt, o) => {
      const t = engine.time.elapsed;
      o.material.emissive = 0.4 + Math.sin(t * 3 + ballIdx * 0.8) * 0.4;
    };
    scene.add(topBall);
  }

  // ---------- 外围飘浮方块 ----------
  for (let i = 0; i < 20; i++) {
    const cube = new GameObject(`FloatingCube_${i}`);
    const size = MathUtils.randFloat(0.15, 0.4);
    cube.geometry = new BoxGeometry(size, size, size);
    cube.material = new Material({
      baseColor: [
        MathUtils.randFloat(0.3, 1.0),
        MathUtils.randFloat(0.3, 1.0),
        MathUtils.randFloat(0.3, 1.0),
      ],
      roughness: MathUtils.randFloat(0.2, 0.8),
      metallic: MathUtils.randFloat(0, 0.5),
    });

    const randAngle = MathUtils.randFloat(0, Math.PI * 2);
    const randDist = MathUtils.randFloat(5, 14);
    const randHeight = MathUtils.randFloat(0.5, 4);

    cube.setPosition(
      Math.cos(randAngle) * randDist,
      randHeight,
      Math.sin(randAngle) * randDist
    );

    const cubeIdx = i;
    const speed = MathUtils.randFloat(0.3, 1.2);
    const rotSpeed = MathUtils.randFloat(0.5, 2.0);

    cube.onUpdate = (dt, o) => {
      const t = engine.time.elapsed;
      o.position.y = randHeight + Math.sin(t * speed + cubeIdx * 1.3) * 0.5;
      o.transform.rotateY(dt * rotSpeed);
      o.transform.rotateZ(dt * rotSpeed * 0.5);
      o.transform._dirty = true;
    };

    scene.add(cube);
  }

  // ---------- 甜甜圈展示 ----------
  const torus = new GameObject('BigTorus');
  torus.geometry = new TorusGeometry(1.5, 0.3, 24, 48);
  torus.material = Materials.copper();
  torus.setPosition(0, 4.5, 0);
  torus.onUpdate = (dt, o) => {
    o.transform.rotateY(dt * 0.5);
    o.transform.rotateX(dt * 0.3);
    o.transform._dirty = true;
  };
  scene.add(torus);

  // ---------- 动态点光源位置更新 ----------
  engine._pointLight1 = pointLight1;
  engine._pointLight2 = pointLight2;
};

// ======================== 更新回调 ========================
engine.onUpdate = (dt, elapsed, eng) => {
  // 动态更新点光源位置
  if (eng._pointLight1) {
    eng._pointLight1.position.x = Math.cos(elapsed * 0.7) * 5;
    eng._pointLight1.position.z = Math.sin(elapsed * 0.7) * 5;
    eng._pointLight1.position.y = 2.5 + Math.sin(elapsed * 1.2) * 1;
  }
  if (eng._pointLight2) {
    eng._pointLight2.position.x = Math.cos(elapsed * 0.5 + Math.PI) * 4;
    eng._pointLight2.position.z = Math.sin(elapsed * 0.5 + Math.PI) * 4;
    eng._pointLight2.position.y = 2 + Math.cos(elapsed * 0.8) * 1.5;
  }
};

// ======================== 启动 ========================
engine.start();
