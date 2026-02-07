# Mini3D Engine - 3D 图形游戏引擎

一个基于 **WebGL 2.0** 的轻量级 3D 图形游戏引擎，使用纯 JavaScript ES6 模块构建，无需任何外部依赖。

## 特性

### 渲染系统
- **WebGL 2.0** 渲染管线
- **Blinn-Phong** 光照模型
- **Reinhard** 色调映射 + Gamma 校正
- 支持多方向光和多点光源
- 雾效（线性雾）
- 实例化渲染优化

### 数学库
- `Vector3` - 三维向量运算
- `Matrix4` - 4x4 矩阵运算（列主序）
- `Quaternion` - 四元数旋转
- `MathUtils` - 常用数学工具函数

### 场景管理
- **场景图**层级结构（父子关系）
- **GameObject** 组件化架构
- **Transform** 变换系统（位置、旋转、缩放）
- 场景遍历与可渲染对象收集

### 几何体
- `BoxGeometry` - 立方体
- `SphereGeometry` - 球体
- `PlaneGeometry` - 平面
- `CylinderGeometry` - 圆柱体
- `ConeGeometry` - 圆锥体
- `TorusGeometry` - 环面（甜甜圈）

### 材质系统
- PBR 风格材质属性（baseColor, metallic, roughness, emissive）
- 丰富的预设材质库（金属、塑料、陶瓷等）
- 自发光材质支持

### 相机控制
- **透视相机**（FOV, 近/远裁剪面）
- **轨道控制器**（鼠标拖拽旋转、滚轮缩放、右键平移）
- 平滑阻尼动画
- 触摸屏支持

### 输入管理
- 键盘事件（按下、抬起、持续按住）
- 鼠标事件（位置、移动量、按钮状态）
- 帧同步的输入状态管理

## 快速开始

### 1. 启动开发服务器

```bash
cd 3d-game-engine
npx serve . -p 3000
```

### 2. 打开浏览器

访问 `http://localhost:3000`

### 操作说明

| 操作 | 按键 |
|------|------|
| 旋转相机 | 鼠标左键拖拽 |
| 缩放 | 鼠标滚轮 |
| 平移 | 鼠标右键拖拽 |
| 重置相机 | `R` |
| 暂停/继续动画 | `Space` |

## 项目结构

```
3d-game-engine/
├── index.html          # 入口页面
├── main.js             # 演示场景
├── style.css           # 样式
├── package.json        # 项目配置
├── README.md           # 说明文档
└── src/
    ├── math.js         # 数学库 (Vector3, Matrix4, Quaternion)
    ├── renderer.js     # WebGL 渲染器 + 着色器
    ├── scene.js        # 场景图 (Scene, GameObject, Transform)
    ├── geometry.js     # 几何体生成器
    ├── material.js     # 材质系统
    ├── light.js        # 光照系统
    ├── camera.js       # 相机 + 轨道控制器
    ├── input.js        # 输入管理
    └── engine.js       # 引擎主循环
```

## 使用示例

### 创建一个简单的场景

```javascript
import { Engine } from './src/engine.js';
import { GameObject } from './src/scene.js';
import { BoxGeometry, SphereGeometry } from './src/geometry.js';
import { Materials } from './src/material.js';
import { DirectionalLight } from './src/light.js';
import { Vector3 } from './src/math.js';

const engine = new Engine('glCanvas');

engine.onInit = async (eng) => {
  const scene = eng.scene;

  // 添加光照
  scene.addLight(new DirectionalLight({
    direction: new Vector3(-1, -1, -1),
    intensity: 1.0,
  }));

  // 创建立方体
  const cube = new GameObject('MyCube');
  cube.geometry = new BoxGeometry(1, 1, 1);
  cube.material = Materials.redPlastic();
  cube.setPosition(0, 1, 0);

  // 添加旋转动画
  cube.onUpdate = (dt, obj) => {
    obj.transform.rotateY(dt);
  };

  scene.add(cube);
};

engine.start();
```

## 技术栈

- **WebGL 2.0** - 底层图形 API
- **GLSL 300 es** - 着色器语言
- **ES6 Modules** - 模块化架构
- **原生 JavaScript** - 零依赖

## 浏览器支持

- Chrome 56+
- Firefox 51+
- Safari 15+
- Edge 79+

## License

MIT
