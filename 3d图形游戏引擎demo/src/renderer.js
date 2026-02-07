/**
 * Mini3D Engine - WebGL 渲染器
 * 管理 WebGL 上下文、着色器编译和渲染管线
 */

// ======================== 着色器源码 ========================
const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

// 顶点属性
layout(location = 0) in vec3 a_position;
layout(location = 1) in vec3 a_normal;
layout(location = 2) in vec2 a_uv;
layout(location = 3) in vec3 a_color;

// 变换矩阵
uniform mat4 u_modelMatrix;
uniform mat4 u_viewMatrix;
uniform mat4 u_projectionMatrix;
uniform mat3 u_normalMatrix;

// 传递给片段着色器
out vec3 v_worldPos;
out vec3 v_normal;
out vec2 v_uv;
out vec3 v_color;

void main() {
  vec4 worldPos = u_modelMatrix * vec4(a_position, 1.0);
  v_worldPos = worldPos.xyz;
  v_normal = normalize(u_normalMatrix * a_normal);
  v_uv = a_uv;
  v_color = a_color;
  gl_Position = u_projectionMatrix * u_viewMatrix * worldPos;
}
`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;

in vec3 v_worldPos;
in vec3 v_normal;
in vec2 v_uv;
in vec3 v_color;

// 材质属性
uniform vec3 u_baseColor;
uniform float u_metallic;
uniform float u_roughness;
uniform float u_emissive;
uniform int u_useVertexColors;

// 光照
struct DirectionalLight {
  vec3 direction;
  vec3 color;
  float intensity;
};

struct PointLight {
  vec3 position;
  vec3 color;
  float intensity;
  float range;
};

#define MAX_DIR_LIGHTS 4
#define MAX_POINT_LIGHTS 8

uniform DirectionalLight u_dirLights[MAX_DIR_LIGHTS];
uniform int u_numDirLights;
uniform PointLight u_pointLights[MAX_POINT_LIGHTS];
uniform int u_numPointLights;

// 环境光
uniform vec3 u_ambientColor;
uniform float u_ambientIntensity;

// 相机
uniform vec3 u_cameraPos;

// 雾
uniform vec3 u_fogColor;
uniform float u_fogNear;
uniform float u_fogFar;
uniform int u_fogEnabled;

out vec4 fragColor;

// Blinn-Phong 光照计算
vec3 calcDirectionalLight(DirectionalLight light, vec3 normal, vec3 viewDir, vec3 albedo) {
  vec3 lightDir = normalize(-light.direction);
  
  // 漫反射
  float diff = max(dot(normal, lightDir), 0.0);
  
  // 镜面反射 (Blinn-Phong)
  vec3 halfDir = normalize(lightDir + viewDir);
  float shininess = mix(8.0, 256.0, 1.0 - u_roughness);
  float spec = pow(max(dot(normal, halfDir), 0.0), shininess);
  float specStrength = mix(0.04, 0.8, u_metallic);
  
  vec3 diffuse = diff * albedo * light.color * light.intensity;
  vec3 specular = spec * specStrength * light.color * light.intensity;
  
  return diffuse + specular;
}

vec3 calcPointLight(PointLight light, vec3 normal, vec3 viewDir, vec3 fragPos, vec3 albedo) {
  vec3 lightVec = light.position - fragPos;
  float distance = length(lightVec);
  vec3 lightDir = lightVec / distance;
  
  // 衰减
  float attenuation = 1.0 / (1.0 + (distance / light.range) * (distance / light.range));
  attenuation = max(attenuation - 0.01, 0.0) / 0.99; // 平滑截断
  
  // 漫反射
  float diff = max(dot(normal, lightDir), 0.0);
  
  // 镜面反射
  vec3 halfDir = normalize(lightDir + viewDir);
  float shininess = mix(8.0, 256.0, 1.0 - u_roughness);
  float spec = pow(max(dot(normal, halfDir), 0.0), shininess);
  float specStrength = mix(0.04, 0.8, u_metallic);
  
  vec3 diffuse = diff * albedo * light.color * light.intensity * attenuation;
  vec3 specular = spec * specStrength * light.color * light.intensity * attenuation;
  
  return diffuse + specular;
}

void main() {
  vec3 normal = normalize(v_normal);
  vec3 viewDir = normalize(u_cameraPos - v_worldPos);
  vec3 albedo = u_baseColor;
  
  if (u_useVertexColors == 1) {
    albedo *= v_color;
  }
  
  // 环境光
  vec3 ambient = u_ambientColor * u_ambientIntensity * albedo;
  
  // 光照累加
  vec3 lighting = ambient;
  
  for (int i = 0; i < MAX_DIR_LIGHTS; i++) {
    if (i >= u_numDirLights) break;
    lighting += calcDirectionalLight(u_dirLights[i], normal, viewDir, albedo);
  }
  
  for (int i = 0; i < MAX_POINT_LIGHTS; i++) {
    if (i >= u_numPointLights) break;
    lighting += calcPointLight(u_pointLights[i], normal, viewDir, v_worldPos, albedo);
  }
  
  // 自发光
  lighting += albedo * u_emissive;
  
  // 雾效
  if (u_fogEnabled == 1) {
    float dist = length(u_cameraPos - v_worldPos);
    float fogFactor = clamp((u_fogFar - dist) / (u_fogFar - u_fogNear), 0.0, 1.0);
    lighting = mix(u_fogColor, lighting, fogFactor);
  }
  
  // 色调映射 (Reinhard)
  lighting = lighting / (lighting + vec3(1.0));
  
  // Gamma 校正
  lighting = pow(lighting, vec3(1.0 / 2.2));
  
  fragColor = vec4(lighting, 1.0);
}
`;

// ======================== 着色器编译 ========================
class ShaderProgram {
  constructor(gl, vsSource, fsSource) {
    this.gl = gl;
    this.program = this._createProgram(vsSource, fsSource);
    this.uniforms = {};
    this.uniformLocations = {};
    this._cacheUniformLocations();
  }

  _compileShader(source, type) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`着色器编译失败: ${info}`);
    }
    return shader;
  }

  _createProgram(vsSource, fsSource) {
    const gl = this.gl;
    const vs = this._compileShader(vsSource, gl.VERTEX_SHADER);
    const fs = this._compileShader(fsSource, gl.FRAGMENT_SHADER);
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(program);
      throw new Error(`着色器链接失败: ${info}`);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return program;
  }

  _cacheUniformLocations() {
    const gl = this.gl;
    const numUniforms = gl.getProgramParameter(this.program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < numUniforms; i++) {
      const info = gl.getActiveUniform(this.program, i);
      const name = info.name.replace('[0]', '');
      this.uniformLocations[name] = gl.getUniformLocation(this.program, info.name);
    }
  }

  use() {
    this.gl.useProgram(this.program);
  }

  getUniformLocation(name) {
    if (!(name in this.uniformLocations)) {
      this.uniformLocations[name] = this.gl.getUniformLocation(this.program, name);
    }
    return this.uniformLocations[name];
  }

  setUniform(name, value) {
    const gl = this.gl;
    const loc = this.getUniformLocation(name);
    if (loc === null) return;

    if (typeof value === 'number') {
      // 默认使用 uniform1f，因为 Number.isInteger(1.0) 为 true
      // 会导致浮点 uniform 被错误设置为整数
      gl.uniform1f(loc, value);
    } else if (value instanceof Float32Array) {
      switch (value.length) {
        case 2: gl.uniform2fv(loc, value); break;
        case 3: gl.uniform3fv(loc, value); break;
        case 4: gl.uniform4fv(loc, value); break;
        case 9: gl.uniformMatrix3fv(loc, false, value); break;
        case 16: gl.uniformMatrix4fv(loc, false, value); break;
      }
    } else if (Array.isArray(value)) {
      const flat = new Float32Array(value);
      this.setUniform(name, flat);
    }
  }

  setFloat(name, value) {
    const loc = this.getUniformLocation(name);
    if (loc !== null) this.gl.uniform1f(loc, value);
  }

  setInt(name, value) {
    const loc = this.getUniformLocation(name);
    if (loc !== null) this.gl.uniform1i(loc, value);
  }

  setVec3(name, x, y, z) {
    const loc = this.getUniformLocation(name);
    if (loc !== null) this.gl.uniform3f(loc, x, y, z);
  }

  setMat4(name, matrix) {
    const loc = this.getUniformLocation(name);
    if (loc !== null) this.gl.uniformMatrix4fv(loc, false, matrix.elements || matrix);
  }

  setMat3(name, data) {
    const loc = this.getUniformLocation(name);
    if (loc !== null) this.gl.uniformMatrix3fv(loc, false, data);
  }
}

// ======================== GPU Buffer 管理 ========================
class GLBuffer {
  constructor(gl, data, target = gl.ARRAY_BUFFER, usage = gl.STATIC_DRAW) {
    this.gl = gl;
    this.buffer = gl.createBuffer();
    this.target = target;
    gl.bindBuffer(target, this.buffer);
    gl.bufferData(target, data, usage);
  }

  bind() {
    this.gl.bindBuffer(this.target, this.buffer);
  }

  destroy() {
    this.gl.deleteBuffer(this.buffer);
  }
}

// ======================== VAO 管理 ========================
class VertexArrayObject {
  constructor(gl) {
    this.gl = gl;
    this.vao = gl.createVertexArray();
  }

  bind() {
    this.gl.bindVertexArray(this.vao);
  }

  unbind() {
    this.gl.bindVertexArray(null);
  }

  destroy() {
    this.gl.deleteVertexArray(this.vao);
  }
}

// ======================== 渲染器 ========================
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance'
    });

    if (!this.gl) {
      throw new Error('WebGL 2.0 不可用，请使用支持 WebGL 2.0 的浏览器');
    }

    this.shader = null;
    this.drawCalls = 0;
    this.triangleCount = 0;
    this._meshCache = new Map(); // geometry id -> GPU buffers

    this._init();
  }

  _init() {
    const gl = this.gl;

    // 基本状态设置
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    gl.frontFace(gl.CCW);

    // 混合
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    // 编译着色器
    this.shader = new ShaderProgram(gl, VERTEX_SHADER_SOURCE, FRAGMENT_SHADER_SOURCE);

    // 初始化视口
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    this.canvas.width = width * dpr;
    this.canvas.height = height * dpr;
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.width = width;
    this.height = height;
    this.aspect = width / height;
  }

  clear(r = 0.04, g = 0.04, b = 0.06, a = 1.0) {
    const gl = this.gl;
    gl.clearColor(r, g, b, a);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.drawCalls = 0;
    this.triangleCount = 0;
  }

  /**
   * 将几何体数据上传到 GPU 并缓存
   */
  _getOrCreateMeshBuffers(geometry) {
    if (this._meshCache.has(geometry.id)) {
      return this._meshCache.get(geometry.id);
    }

    const gl = this.gl;
    const vao = new VertexArrayObject(gl);
    vao.bind();

    // Position buffer (location 0)
    const posBuf = new GLBuffer(gl, new Float32Array(geometry.positions));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

    // Normal buffer (location 1)
    const normBuf = new GLBuffer(gl, new Float32Array(geometry.normals));
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

    // UV buffer (location 2)
    const uvBuf = new GLBuffer(gl, new Float32Array(geometry.uvs));
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);

    // Vertex color buffer (location 3)
    if (geometry.colors && geometry.colors.length > 0) {
      const colorBuf = new GLBuffer(gl, new Float32Array(geometry.colors));
      gl.enableVertexAttribArray(3);
      gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
    } else {
      gl.disableVertexAttribArray(3);
      gl.vertexAttrib3f(3, 1, 1, 1);
    }

    // Index buffer
    const idxBuf = new GLBuffer(gl, new Uint16Array(geometry.indices), gl.ELEMENT_ARRAY_BUFFER);

    vao.unbind();

    const entry = {
      vao,
      indexCount: geometry.indices.length,
      hasColors: geometry.colors && geometry.colors.length > 0
    };
    this._meshCache.set(geometry.id, entry);
    return entry;
  }

  /**
   * 渲染场景
   */
  renderScene(scene, camera) {
    const gl = this.gl;
    this.shader.use();

    // 设置相机矩阵
    this.shader.setMat4('u_viewMatrix', camera.viewMatrix);
    this.shader.setMat4('u_projectionMatrix', camera.projectionMatrix);
    this.shader.setVec3('u_cameraPos', camera.position.x, camera.position.y, camera.position.z);

    // 设置环境光
    this.shader.setVec3('u_ambientColor', scene.ambientColor[0], scene.ambientColor[1], scene.ambientColor[2]);
    this.shader.setFloat('u_ambientIntensity', scene.ambientIntensity);

    // 设置雾
    if (scene.fog) {
      this.shader.setInt('u_fogEnabled', 1);
      this.shader.setVec3('u_fogColor', scene.fog.color[0], scene.fog.color[1], scene.fog.color[2]);
      this.shader.setFloat('u_fogNear', scene.fog.near);
      this.shader.setFloat('u_fogFar', scene.fog.far);
    } else {
      this.shader.setInt('u_fogEnabled', 0);
    }

    // 设置方向光
    let dirLightIdx = 0;
    for (const light of scene.lights) {
      if (light.type === 'directional' && dirLightIdx < 4) {
        this.shader.setVec3(`u_dirLights[${dirLightIdx}].direction`, light.direction.x, light.direction.y, light.direction.z);
        this.shader.setVec3(`u_dirLights[${dirLightIdx}].color`, light.color[0], light.color[1], light.color[2]);
        this.shader.setFloat(`u_dirLights[${dirLightIdx}].intensity`, light.intensity);
        dirLightIdx++;
      }
    }
    this.shader.setInt('u_numDirLights', dirLightIdx);

    // 设置点光源
    let pointLightIdx = 0;
    for (const light of scene.lights) {
      if (light.type === 'point' && pointLightIdx < 8) {
        this.shader.setVec3(`u_pointLights[${pointLightIdx}].position`, light.position.x, light.position.y, light.position.z);
        this.shader.setVec3(`u_pointLights[${pointLightIdx}].color`, light.color[0], light.color[1], light.color[2]);
        this.shader.setFloat(`u_pointLights[${pointLightIdx}].intensity`, light.intensity);
        this.shader.setFloat(`u_pointLights[${pointLightIdx}].range`, light.range || 10);
        pointLightIdx++;
      }
    }
    this.shader.setInt('u_numPointLights', pointLightIdx);

    // 渲染所有游戏对象
    for (const obj of scene.objects) {
      if (!obj.visible || !obj.geometry || !obj.material) continue;
      this._renderObject(obj);
    }
  }

  _renderObject(obj) {
    const gl = this.gl;
    const buffers = this._getOrCreateMeshBuffers(obj.geometry);

    // 设置模型矩阵
    this.shader.setMat4('u_modelMatrix', obj.worldMatrix);
    this.shader.setMat3('u_normalMatrix', obj.worldMatrix.getNormalMatrix());

    // 设置材质
    const mat = obj.material;
    this.shader.setVec3('u_baseColor', mat.baseColor[0], mat.baseColor[1], mat.baseColor[2]);
    this.shader.setFloat('u_metallic', mat.metallic);
    this.shader.setFloat('u_roughness', mat.roughness);
    this.shader.setFloat('u_emissive', mat.emissive);
    this.shader.setInt('u_useVertexColors', buffers.hasColors ? 1 : 0);

    // 绘制
    buffers.vao.bind();
    gl.drawElements(gl.TRIANGLES, buffers.indexCount, gl.UNSIGNED_SHORT, 0);
    buffers.vao.unbind();

    this.drawCalls++;
    this.triangleCount += buffers.indexCount / 3;
  }

  /**
   * 清除几何体缓存
   */
  clearCache(geometryId) {
    if (geometryId) {
      const entry = this._meshCache.get(geometryId);
      if (entry) {
        entry.vao.destroy();
        this._meshCache.delete(geometryId);
      }
    } else {
      for (const entry of this._meshCache.values()) {
        entry.vao.destroy();
      }
      this._meshCache.clear();
    }
  }

  get stats() {
    return {
      drawCalls: this.drawCalls,
      triangles: this.triangleCount
    };
  }
}
