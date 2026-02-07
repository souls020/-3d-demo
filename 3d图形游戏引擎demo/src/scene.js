/**
 * Mini3D Engine - 场景图系统
 * 管理 Scene, GameObject, Transform 层级
 */

import { Vector3, Matrix4, Quaternion } from './math.js';

// ======================== Transform ========================
export class Transform {
  constructor() {
    this.position = new Vector3(0, 0, 0);
    this.rotation = new Quaternion(0, 0, 0, 1);
    this.scale = new Vector3(1, 1, 1);
    this._localMatrix = new Matrix4();
    this._worldMatrix = new Matrix4();
    this._dirty = true;
  }

  setPosition(x, y, z) {
    this.position.set(x, y, z);
    this._dirty = true;
    return this;
  }

  setScale(x, y, z) {
    if (y === undefined) {
      this.scale.set(x, x, x);
    } else {
      this.scale.set(x, y, z);
    }
    this._dirty = true;
    return this;
  }

  setRotationFromEuler(x, y, z) {
    this.rotation.setFromEuler(x, y, z);
    this._dirty = true;
    return this;
  }

  rotateX(angle) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), angle);
    this.rotation.multiply(q);
    this._dirty = true;
    return this;
  }

  rotateY(angle) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle);
    this.rotation.multiply(q);
    this._dirty = true;
    return this;
  }

  rotateZ(angle) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle);
    this.rotation.multiply(q);
    this._dirty = true;
    return this;
  }

  updateLocalMatrix() {
    this._localMatrix.compose(this.position, this.rotation, this.scale);
    this._dirty = false;
    return this._localMatrix;
  }

  get localMatrix() {
    if (this._dirty) this.updateLocalMatrix();
    return this._localMatrix;
  }
}

// ======================== GameObject ========================
export class GameObject {
  static _idCounter = 0;

  constructor(name = 'GameObject') {
    this.id = ++GameObject._idCounter;
    this.name = name;
    this.transform = new Transform();
    this.parent = null;
    this.children = [];
    this.geometry = null;
    this.material = null;
    this.visible = true;
    this._worldMatrix = new Matrix4();
    this._components = new Map();

    // 动画更新回调
    this.onUpdate = null;
  }

  // 位置/旋转/缩放的快捷方式
  get position() { return this.transform.position; }
  get rotation() { return this.transform.rotation; }
  get scale() { return this.transform.scale; }

  setPosition(x, y, z) {
    this.transform.setPosition(x, y, z);
    return this;
  }

  setScale(x, y, z) {
    this.transform.setScale(x, y, z);
    return this;
  }

  setRotationFromEuler(x, y, z) {
    this.transform.setRotationFromEuler(x, y, z);
    return this;
  }

  // 层级管理
  addChild(child) {
    if (child.parent) {
      child.parent.removeChild(child);
    }
    child.parent = this;
    this.children.push(child);
    return this;
  }

  removeChild(child) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) {
      child.parent = null;
      this.children.splice(idx, 1);
    }
    return this;
  }

  // 组件系统
  addComponent(name, component) {
    this._components.set(name, component);
    component.gameObject = this;
    return this;
  }

  getComponent(name) {
    return this._components.get(name);
  }

  // 计算世界矩阵
  get worldMatrix() {
    const local = this.transform.localMatrix;
    if (this.parent) {
      this._worldMatrix.copy(this.parent.worldMatrix).multiply(local);
    } else {
      this._worldMatrix.copy(local);
    }
    return this._worldMatrix;
  }

  // 更新
  update(deltaTime) {
    if (this.onUpdate) {
      this.onUpdate(deltaTime, this);
    }
    for (const comp of this._components.values()) {
      if (comp.update) comp.update(deltaTime);
    }
    for (const child of this.children) {
      child.update(deltaTime);
    }
  }

  // 遍历收集所有可渲染对象（包括子节点）
  traverse(callback) {
    callback(this);
    for (const child of this.children) {
      child.traverse(callback);
    }
  }
}

// ======================== Scene ========================
export class Scene {
  constructor() {
    this.objects = [];   // 展平后的可渲染对象列表
    this.rootObjects = []; // 根级游戏对象
    this.lights = [];

    // 环境设置
    this.ambientColor = [0.15, 0.15, 0.2];
    this.ambientIntensity = 0.6;

    // 雾效
    this.fog = null;

    // 背景色
    this.backgroundColor = [0.04, 0.04, 0.06];
  }

  add(obj) {
    this.rootObjects.push(obj);
    return this;
  }

  remove(obj) {
    const idx = this.rootObjects.indexOf(obj);
    if (idx !== -1) this.rootObjects.splice(idx, 1);
    return this;
  }

  addLight(light) {
    this.lights.push(light);
    return this;
  }

  removeLight(light) {
    const idx = this.lights.indexOf(light);
    if (idx !== -1) this.lights.splice(idx, 1);
    return this;
  }

  setFog(color, near, far) {
    this.fog = { color, near, far };
    return this;
  }

  /**
   * 更新场景中所有对象，并收集可渲染对象
   */
  update(deltaTime) {
    // 更新所有根对象（递归更新子节点）
    for (const obj of this.rootObjects) {
      obj.update(deltaTime);
    }

    // 收集所有可渲染对象
    this.objects = [];
    for (const obj of this.rootObjects) {
      obj.traverse((node) => {
        if (node.geometry && node.material && node.visible) {
          this.objects.push(node);
        }
      });
    }
  }
}
