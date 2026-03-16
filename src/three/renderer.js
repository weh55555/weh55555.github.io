// 封装渲染器
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

function isFunction(val) {
  return typeof val === "function";
}

class Renderer extends THREE.WebGLRenderer {
  constructor(scene, camera, option = {}) {
    const canvas = document.getElementById('c');// 获取指定的canvas元素
    super({ antialias: true, canvas });// 使用指定的canvas
    this.scene = scene;
    this.camera = camera;
    this.controls = null;// 新增控制器引用
    this.animationFrameId = null;// 动画帧ID
    this.rotationSpeed = option.rotationSpeed || 0.01;

    // 视角是否锁定
    this.orbitControl = null;

    // 跟随目标、跟随配置
    this.followTarget = null;// 当前跟随的物体
    this.followOffset = new THREE.Vector3(3, 5, 10);// 相机相对于目标的偏移(上8，后15)
    this.followSpeed = option.followSpeend || 0.5;// 跟随平滑系数
    
    // 动画时间相关
    this.clock = new THREE.Clock();
    this.utils = option.utils || null; // 引用utils实例

    this.init();
  }

  init() {
    // 初始化渲染器
    this.setPixelRatio(window.devicePixelRatio);// 设置设备像素比，保证高DPI屏幕清晰
    this.setSize(window.innerWidth, window.innerHeight);// 设置渲染器尺寸为窗口大小

    // document.body.appendChild(this.domElement);// 将渲染器的canvas元素添加到页面body中

    // 将渲染器的 canvas 元素添加到指定容器中
    const container = document.querySelector('.canvas-container');
    if (container) {
      container.appendChild(this.domElement);// 将canvas 添加到右侧容器
    } else {
      console.log('未找到 .canvas-container 元素，无法附加渲染器');
    }

    // 初始化轨道控制器
    this.controls = new OrbitControls(this.camera, this.domElement);
    this.controls.enableDamping = false;// 启用阻尼效果
    this.controls.dampingFactor = 0.05// 阻尼系数
    this.controls.rotateSpeed  = 0.5;// 旋转速度
    // 设置视角限制，只允许看到底面以上
    this.controls.minPolarAngle = 0; // 最小垂直角度（以弧度表示）
    this.controls.maxPolarAngle = 85 * Math.PI / 180; // 最大垂直角度设为90度，这样相机就无法看到底面以下
    // 设置缩放限制
    this.controls.minDistance = 10; // 最小缩放距离（相机到目标点的最小距离）
    // this.controls.maxDistance = 150; // 最大缩放距离（相机到目标点的最大距离）
    this.controls.update();// 必须调用一次update来初始化控制器

    this.shadowMap.enabled = true;// 启用阴影映射
    this.shadowMap.type = THREE.PCFSoftShadowMap;// 设置阴影类型为柔和阴影

    // 初始化窗口事件
    window.addEventListener("resize", () => this.handleResize());

    // 执行首次渲染
    this.render(this.scene, this.camera);// 立即渲染一帧，避免初始黑屏
  }

  // 设置utils实例引用
  setUtils(utils) {
    this.utils = utils;
  }

  // 启动动画循环
  startAnimation(callback, performanceMonitor = null) {
    if (this.animationFrameId) return;// 防止重复启动
    this.performanceMonitor = performanceMonitor;

    const loop = () => {
      if (typeof callback === 'function') {
        callback(); // 这里才会触发你的console.log
      }
      // 更新性能监控数据
      if (this.performanceMonitor) {
        this.performanceMonitor.update();
      }
      this.animation();
      this.animationFrameId = requestAnimationFrame(loop);
    };
    this.animationFrameId = requestAnimationFrame(loop);
  }

  // 停止动画循环
  stopAnimation() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  // 动画帧逻辑
  animation() {
    if (this.animationFrameId === null) return;// 如果动画已停止则不执行

    // 计算帧时间差
    const deltaTime = this.clock.getDelta();

    // 调用第一人称控制器更新（如果utils已设置且处于第一人称模式）
    if (this.utils && typeof this.utils.updateFirstPersonControls === 'function') {
      this.utils.updateFirstPersonControls(deltaTime);
    }
    
    // 调用跟随相机更新（如果utils已设置）
    if (this.utils && typeof this.utils.updateFollowCamera === 'function') {
      this.utils.updateFollowCamera();
    }

    // 相机跟随逻辑 - 只有在utils未设置或utils不在任何跟随模式下才执行
    if (this.followTarget && (!this.utils || !['follow', 'firstPersonFollow'].includes(this.utils.currentViewMode))) {
      // 禁用 OrbitControls
      if (this.controls) this.controls.enabled = false;

      const targetPos = this.followTarget.position;

      if (this.targetYOffset !== undefined) {
        this.followOffset.y = THREE.MathUtils.lerp(this.followOffset.y, this.targetYOffset, 0.1);
        this.followOffset.z = THREE.MathUtils.lerp(this.followOffset.z, this.targetZOffset, 0.1);
      }

      // 计算相机目标位置 = 物体位置 + 偏移量
      const cameraTarget = new THREE.Vector3().copy(targetPos).add(this.followOffset);

      // 平滑移动相机位置
      this.camera.position.lerp(cameraTarget, this.followSpeed);

      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(targetPos);
      this.camera.updateMatrixWorld(true);

      // 相机始终看向目标
      this.camera.lookAt(targetPos);
    } else if (!this.utils || !['follow', 'firstPersonFollow'].includes(this.utils.currentViewMode)) {
      // 启用 OrbitControls
      if (this.controls && this.orbitControl) this.controls.enabled = true;
    }

    // 更新控制器
    // this.controls.update();
    // 只在未跟随时更新控制器
    if (!this.followTarget && this.controls && !this.utils?.firstPersonControls?.enabled) {
      this.controls.update();
    }

    // 执行渲染
    this.render(this.scene, this.camera);
  }

  // 窗口大小变化处理
  handleResize() {
    const container = document.querySelector('.canvas-container');
    if (container) {
      const width = container.clientWidth;
      const height = container.clientHeight;

      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.setSize(width, height);
    } else {
      console.error('未找到 .canvas-container 元素，无法调整渲染器尺寸');
    }
  }

  // 关闭或开启轨道控制器
  stopOrbitControls(isEnabled) {
    if (this.controls) {
      this.orbitControl = isEnabled;
      this.controls.enabled = isEnabled; // 根据传入的布尔值控制启用或禁用
    } else {
      console.error('OrbitControls 未初始化');
    }
  }

  // 设置跟随目标
  setFollowTarget(target) {
    this.followTarget = target;
    if (target) {
      const box = new THREE.Box3().setFromObject(target);
      const size = new THREE.Vector3();
      box.getSize(size);

      this.targetYOffset = Math.max(5, size.y * 1.5);
      this.targetZOffset = Math.max(10, size.y * 2);
    } else {
      this.targetYOffset = 5;
      this.targetZOffset = 10;
    }
  }

  // 设置旋转速度
  setRotateSpeed(speed) {
    if (this.controls) {
      this.controls.rotateSpeed = speed;
    }
  }

  // 获取当前旋转速度
  getRotateSpeed() {
    return this.controls ? this.controls.rotateSpeed : 0;
  }

  // 设置阻尼效果
  setEnableDamping(enabled) {
    if (this.controls) {
      this.controls.enableDamping = enabled;
    }
  }

  // 获取当前阻尼状态
  getEnableDamping() {
    return this.controls ? this.controls.enableDamping : false;
  }

  // 启用/禁用自动旋转
  setAutoRotate(enabled, speed = 1) {
    if (this.controls) {
      this.controls.autoRotate = enabled;
      this.controls.autoRotateSpeed = speed;
    }
  }

}

export default Renderer;
