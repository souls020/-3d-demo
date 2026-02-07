/**
 * Mini3D Engine - 输入管理器
 * 统一管理键盘和鼠标输入
 */

export class InputManager {
  constructor() {
    this._keys = new Set();
    this._keysDown = new Set();
    this._keysUp = new Set();
    this._mouse = { x: 0, y: 0, dx: 0, dy: 0 };
    this._mouseButtons = new Set();

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (!this._keys.has(key)) {
        this._keysDown.add(key);
      }
      this._keys.add(key);
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      this._keys.delete(key);
      this._keysUp.add(key);
    });

    window.addEventListener('mousemove', (e) => {
      this._mouse.dx = e.movementX;
      this._mouse.dy = e.movementY;
      this._mouse.x = e.clientX;
      this._mouse.y = e.clientY;
    });

    window.addEventListener('mousedown', (e) => {
      this._mouseButtons.add(e.button);
    });

    window.addEventListener('mouseup', (e) => {
      this._mouseButtons.delete(e.button);
    });
  }

  /** 某键是否正在按下 */
  isKeyPressed(key) {
    return this._keys.has(key.toLowerCase());
  }

  /** 某键是否刚刚按下（本帧） */
  isKeyDown(key) {
    return this._keysDown.has(key.toLowerCase());
  }

  /** 某键是否刚刚抬起（本帧） */
  isKeyUp(key) {
    return this._keysUp.has(key.toLowerCase());
  }

  /** 鼠标按钮是否按下 (0=左, 1=中, 2=右) */
  isMouseButtonPressed(button) {
    return this._mouseButtons.has(button);
  }

  /** 获取鼠标位置 */
  get mousePosition() {
    return { x: this._mouse.x, y: this._mouse.y };
  }

  /** 获取鼠标移动量 */
  get mouseDelta() {
    return { x: this._mouse.dx, y: this._mouse.dy };
  }

  /** 帧末尾清理 */
  endFrame() {
    this._keysDown.clear();
    this._keysUp.clear();
    this._mouse.dx = 0;
    this._mouse.dy = 0;
  }
}
