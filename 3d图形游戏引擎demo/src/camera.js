/**
 * Mini3D Engine - 相机系统
 * 透视相机 + 轨道控制器
 */

import { Vector3, Matrix4, MathUtils } from './math.js';

// ======================== Camera ========================
export class Camera {
  constructor(fov = 60, aspect = 16/9, near = 0.1, far = 1000) {
    this.fov = fov;
    this.aspect = aspect;
    this.near = near;
    this.far = far;
    this.position = new Vector3(0, 5, 10);
    this.target = new Vector3(0, 0, 0);
    this.up = new Vector3(0, 1, 0);

    this.viewMatrix = new Matrix4();
    this.projectionMatrix = new Matrix4();

    this.updateProjectionMatrix();
    this.updateViewMatrix();
  }

  updateProjectionMatrix() {
    this.projectionMatrix = Matrix4.perspective(
      MathUtils.degToRad(this.fov),
      this.aspect,
      this.near,
      this.far
    );
  }

  updateViewMatrix() {
    this.viewMatrix = Matrix4.lookAt(this.position, this.target, this.up);
  }

  setAspect(aspect) {
    this.aspect = aspect;
    this.updateProjectionMatrix();
  }

  lookAt(x, y, z) {
    this.target.set(x, y, z);
    this.updateViewMatrix();
  }
}

// ======================== OrbitController ========================
export class OrbitController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.domElement = domElement;

    // 轨道参数
    this.spherical = {
      radius: 12,
      theta: Math.PI / 4,  // 水平角度（方位角）
      phi: Math.PI / 3,    // 垂直角度（仰角）
    };

    this.target = new Vector3(0, 1, 0);

    // 限制
    this.minRadius = 2;
    this.maxRadius = 50;
    this.minPhi = 0.05;
    this.maxPhi = Math.PI - 0.05;

    // 灵敏度
    this.rotateSensitivity = 0.005;
    this.zoomSensitivity = 0.001;
    this.panSensitivity = 0.01;

    // 阻尼
    this.dampingFactor = 0.08;
    this._targetSpherical = { ...this.spherical };
    this._targetTarget = this.target.clone();

    // 输入状态
    this._isDragging = false;
    this._isRightDrag = false;
    this._lastMouse = { x: 0, y: 0 };

    this._bindEvents();
    this.update();
  }

  _bindEvents() {
    const el = this.domElement;

    el.addEventListener('mousedown', (e) => {
      this._isDragging = true;
      this._isRightDrag = e.button === 2;
      this._lastMouse.x = e.clientX;
      this._lastMouse.y = e.clientY;
    });

    el.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('mousemove', (e) => {
      if (!this._isDragging) return;
      const dx = e.clientX - this._lastMouse.x;
      const dy = e.clientY - this._lastMouse.y;
      this._lastMouse.x = e.clientX;
      this._lastMouse.y = e.clientY;

      if (this._isRightDrag) {
        // 平移
        this._pan(dx, dy);
      } else {
        // 旋转
        this._targetSpherical.theta -= dx * this.rotateSensitivity;
        this._targetSpherical.phi -= dy * this.rotateSensitivity;
        this._targetSpherical.phi = MathUtils.clamp(
          this._targetSpherical.phi, this.minPhi, this.maxPhi
        );
      }
    });

    window.addEventListener('mouseup', () => {
      this._isDragging = false;
    });

    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this._targetSpherical.radius *= 1 + e.deltaY * this.zoomSensitivity;
      this._targetSpherical.radius = MathUtils.clamp(
        this._targetSpherical.radius, this.minRadius, this.maxRadius
      );
    }, { passive: false });

    // 触摸支持
    let _touchStart = { x: 0, y: 0 };
    let _touchDist = 0;

    el.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        _touchStart.x = e.touches[0].clientX;
        _touchStart.y = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        _touchDist = Math.sqrt(dx * dx + dy * dy);
      }
    });

    el.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (e.touches.length === 1) {
        const dx = e.touches[0].clientX - _touchStart.x;
        const dy = e.touches[0].clientY - _touchStart.y;
        _touchStart.x = e.touches[0].clientX;
        _touchStart.y = e.touches[0].clientY;
        this._targetSpherical.theta -= dx * this.rotateSensitivity;
        this._targetSpherical.phi -= dy * this.rotateSensitivity;
        this._targetSpherical.phi = MathUtils.clamp(
          this._targetSpherical.phi, this.minPhi, this.maxPhi
        );
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const delta = _touchDist - dist;
        this._targetSpherical.radius *= 1 + delta * 0.005;
        this._targetSpherical.radius = MathUtils.clamp(
          this._targetSpherical.radius, this.minRadius, this.maxRadius
        );
        _touchDist = dist;
      }
    }, { passive: false });
  }

  _pan(dx, dy) {
    const camera = this.camera;
    // 计算相机坐标系的 right 和 up
    const forward = Vector3.sub(camera.target, camera.position).normalize();
    const right = Vector3.cross(forward, camera.up).normalize();
    const up = Vector3.cross(right, forward).normalize();

    const panSpeed = this.panSensitivity * this.spherical.radius * 0.1;
    const offset = right.multiplyScalar(-dx * panSpeed).add(up.multiplyScalar(dy * panSpeed));
    this._targetTarget.add(offset);
  }

  reset() {
    this._targetSpherical.radius = 12;
    this._targetSpherical.theta = Math.PI / 4;
    this._targetSpherical.phi = Math.PI / 3;
    this._targetTarget.set(0, 1, 0);
  }

  update() {
    // 平滑阻尼
    const d = this.dampingFactor;
    this.spherical.radius += (this._targetSpherical.radius - this.spherical.radius) * d;
    this.spherical.theta += (this._targetSpherical.theta - this.spherical.theta) * d;
    this.spherical.phi += (this._targetSpherical.phi - this.spherical.phi) * d;
    this.target.lerp(this._targetTarget, d);

    // 球面坐标转笛卡尔坐标
    const r = this.spherical.radius;
    const sinPhi = Math.sin(this.spherical.phi);
    const cosPhi = Math.cos(this.spherical.phi);
    const sinTheta = Math.sin(this.spherical.theta);
    const cosTheta = Math.cos(this.spherical.theta);

    this.camera.position.set(
      this.target.x + r * sinPhi * cosTheta,
      this.target.y + r * cosPhi,
      this.target.z + r * sinPhi * sinTheta
    );

    this.camera.target.copy(this.target);
    this.camera.updateViewMatrix();
  }
}
