/**
 * Mini3D Engine - 引擎主循环
 * 管理游戏循环、计时和全局状态
 */

import { Renderer } from './renderer.js';
import { Camera, OrbitController } from './camera.js';
import { InputManager } from './input.js';
import { Scene } from './scene.js';

export class Engine {
  constructor(canvasId = 'glCanvas') {
    this.canvas = document.getElementById(canvasId);
    if (!this.canvas) {
      throw new Error(`找不到 Canvas 元素: ${canvasId}`);
    }

    // 核心系统
    this.renderer = new Renderer(this.canvas);
    this.camera = new Camera(60, this.renderer.aspect);
    this.orbitController = new OrbitController(this.camera, this.canvas);
    this.input = new InputManager();
    this.scene = new Scene();

    // 时间
    this.time = {
      elapsed: 0,       // 总运行时间（秒）
      delta: 0,          // 帧间隔（秒）
      frame: 0,          // 帧计数
      fps: 0,            // 实时 FPS
      _lastTime: 0,
      _fpsTimer: 0,
      _fpsFrames: 0,
    };

    // 状态
    this.isRunning = false;
    this.isPaused = false;

    // 回调
    this.onInit = null;
    this.onUpdate = null;
    this.onRender = null;

    // 窗口大小调整
    window.addEventListener('resize', () => this._onResize());

    // FPS 显示
    this._fpsEl = document.getElementById('fps');
    this._drawCallsEl = document.getElementById('drawcalls');
    this._trianglesEl = document.getElementById('triangles');
    this._objectsEl = document.getElementById('objects');
  }

  _onResize() {
    this.renderer.resize();
    this.camera.setAspect(this.renderer.aspect);
  }

  /**
   * 启动引擎
   */
  async start() {
    console.log('%c[Mini3D Engine] 启动中...', 'color: #4fc3f7; font-weight: bold');
    if (this.onInit) {
      await this.onInit(this);
    }

    // 隐藏加载界面
    const loadingEl = document.getElementById('loading');
    if (loadingEl) {
      loadingEl.classList.add('hidden');
      setTimeout(() => loadingEl.remove(), 600);
    }

    this.isRunning = true;
    this.time._lastTime = performance.now();
    this._loop();

    console.log('%c[Mini3D Engine] 已启动', 'color: #66bb6a; font-weight: bold');
  }

  /**
   * 主循环
   */
  _loop() {
    if (!this.isRunning) return;
    requestAnimationFrame(() => this._loop());

    const now = performance.now();
    const dt = (now - this.time._lastTime) / 1000;
    this.time._lastTime = now;
    this.time.delta = Math.min(dt, 0.1); // 限制最大 delta
    this.time.frame++;

    // FPS 统计
    this.time._fpsTimer += dt;
    this.time._fpsFrames++;
    if (this.time._fpsTimer >= 0.5) {
      this.time.fps = Math.round(this.time._fpsFrames / this.time._fpsTimer);
      this.time._fpsTimer = 0;
      this.time._fpsFrames = 0;
      this._updateHUD();
    }

    // 输入处理
    if (this.input.isKeyDown(' ')) {
      this.isPaused = !this.isPaused;
    }
    if (this.input.isKeyDown('r')) {
      this.orbitController.reset();
    }

    if (!this.isPaused) {
      this.time.elapsed += this.time.delta;

      // 更新场景
      this.scene.update(this.time.delta);

      // 用户更新回调
      if (this.onUpdate) {
        this.onUpdate(this.time.delta, this.time.elapsed, this);
      }
    }

    // 更新相机控制器
    this.orbitController.update();

    // 渲染
    const bg = this.scene.backgroundColor;
    this.renderer.clear(bg[0], bg[1], bg[2]);
    this.renderer.renderScene(this.scene, this.camera);

    if (this.onRender) {
      this.onRender(this.renderer, this);
    }

    // 清理输入状态
    this.input.endFrame();
  }

  _updateHUD() {
    if (this._fpsEl) this._fpsEl.textContent = this.time.fps;
    if (this._drawCallsEl) this._drawCallsEl.textContent = this.renderer.stats.drawCalls;
    if (this._trianglesEl) this._trianglesEl.textContent = this.renderer.stats.triangles.toLocaleString();
    if (this._objectsEl) this._objectsEl.textContent = this.scene.objects.length;
  }

  /**
   * 停止引擎
   */
  stop() {
    this.isRunning = false;
  }
}
