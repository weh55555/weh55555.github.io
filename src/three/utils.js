// 封装工具集
import * as THREE from "three";
import Guardrail from "./equipment/guardrail";
import Pallet from "./equipment/pallet";
import SingleDeepShelf from "./equipment/ASRSShelf";
import RollerConveyor from "./equipment/rollerConveyor";
import CurvedRollerConveyor from "./equipment/curvedRollerConveyor";
import LiftingStacker from "./equipment/liftingStacker";
import RoboticArm from "./equipment/roboticArm";
import { FirstPersonControls } from "three/addons/controls/FirstPersonControls.js";
import { registerDevice } from '@/three/manger/equipmentManager';
import { registerShelf } from '@/three/manger/shelfManager';
import TextPrompt from "./equipment/textPrompt";


export default class Utils {
  constructor(options = {}) {
    this.scene = options.scene;
    this.camera = options.camera;
    this.renderer = options.renderer;
    this.orbitControls = null;
    this.firstPersonControls = null;
    this.ground = null;
    this.currentViewMode = 'orbit'; // 默认视角模式
    // 灯光相关属性
    this.lights = {};

    if (!this.scene || !this.camera || !this.renderer) {
      console.error("scene, camera, renderer can not be null");
      return;
    }
    this.init(options);
  }
  init(options) {
    this.initAxesHelper(options.axesHelper);
    this.initGridHelper(options.gridHelper);
    this.initGroundHelper(options.groundHelper);
    this.initFirstPersonControls();
    this.initLights(options.lights);
  }

  // 初始化灯光
  initLights(options = {}) {
    // 默认配置
    const defaultOptions = {
      directional: true,
      directionalPosition: { x: 10, y: 10, z: 10 },
      directionalIntensity: 1,
      directionalColor: 0xffffff,
      ambient: true,
      ambientIntensity: 0.5,
      ambientColor: 0xffffff,
      castShadow: false
    };
    
    const config = { ...defaultOptions, ...options };
    
    // 初始化方向光
    if (config.directional) {
      this.addDirectionalLight({
        position: config.directionalPosition,
        intensity: config.directionalIntensity,
        color: config.directionalColor,
        castShadow: config.castShadow
      });
    }
    
    // 初始化环境光
    if (config.ambient) {
      this.addAmbientLight({
        intensity: config.ambientIntensity,
        color: config.ambientColor
      });
    }
  }
  
  // 添加方向光
  addDirectionalLight(options = {}) {
    const { position = { x: 10, y: 10, z: 10 }, intensity = 1, color = 0xffffff, castShadow = false } = options;
    
    // 如果已经存在方向光，先移除
    if (this.lights.directional) {
      this.scene.remove(this.lights.directional);
    }
    
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(position.x, position.y, position.z);
    
    if (castShadow) {
      light.castShadow = true;
      // 设置阴影属性
      light.shadow.mapSize.width = 2048;
      light.shadow.mapSize.height = 2048;
      light.shadow.camera.near = 0.5;
      light.shadow.camera.far = 500;
      light.shadow.camera.left = -50;
      light.shadow.camera.right = 50;
      light.shadow.camera.top = 50;
      light.shadow.camera.bottom = -50;
    }
    
    this.scene.add(light);
    this.lights.directional = light;
    return light;
  }
  
  // 添加环境光
  addAmbientLight(options = {}) {
    const { intensity = 0.5, color = 0xffffff } = options;
    
    // 如果已经存在环境光，先移除
    if (this.lights.ambient) {
      this.scene.remove(this.lights.ambient);
    }
    
    const light = new THREE.AmbientLight(color, intensity);
    this.scene.add(light);
    this.lights.ambient = light;
    return light;
  }
  
  // 修改方向光位置
  setDirectionalLightPosition(x, y, z) {
    if (this.lights.directional) {
      this.lights.directional.position.set(x, y, z);
      return true;
    }
    console.warn("Directional light not initialized");
    return false;
  }
  
  // 修改方向光强度
  setDirectionalLightIntensity(intensity) {
    if (this.lights.directional) {
      this.lights.directional.intensity = intensity;
      return true;
    }
    console.warn("Directional light not initialized");
    return false;
  }
  
  // 修改环境光强度
  setAmbientLightIntensity(intensity) {
    if (this.lights.ambient) {
      this.lights.ambient.intensity = intensity;
      return true;
    }
    console.warn("Ambient light not initialized");
    return false;
  }
  
  // 获取当前灯光配置
  getLightConfig() {
    const config = {};
    
    if (this.lights.directional) {
      config.directional = {
        position: {
          x: this.lights.directional.position.x,
          y: this.lights.directional.position.y,
          z: this.lights.directional.position.z
        },
        intensity: this.lights.directional.intensity,
        color: this.lights.directional.color.getHex()
      };
    }
    
    if (this.lights.ambient) {
      config.ambient = {
        intensity: this.lights.ambient.intensity,
        color: this.lights.ambient.color.getHex()
      };
    }
    
    return config;
  }
  
  // 开关方向光
  toggleDirectionalLight(enable) {
    if (this.lights.directional) {
      this.lights.directional.visible = enable !== false;
      return true;
    }
    return false;
  }
  
  // 开关环境光
  toggleAmbientLight(enable) {
    if (this.lights.ambient) {
      this.lights.ambient.visible = enable !== false;
      return true;
    }
    return false;
  }
  
  // 批量更新灯光设置
  updateLights(settings) {
    if (!settings) return false;
    
    // 更新方向光设置
    if (settings.directionalLight && this.lights.directional) {
      const dirLight = settings.directionalLight;
      
      // 更新位置
      if (dirLight.position) {
        this.setDirectionalLightPosition(
          dirLight.position.x,
          dirLight.position.y,
          dirLight.position.z
        );
      }
      
      // 更新强度
      if (dirLight.intensity !== undefined) {
        this.setDirectionalLightIntensity(dirLight.intensity);
      }
      
      // 更新颜色
      if (dirLight.color) {
        this.lights.directional.color.set(dirLight.color);
      }
    }
    
    // 更新环境光设置
    if (settings.ambientLight && this.lights.ambient) {
      const ambientLight = settings.ambientLight;
      
      // 更新强度
      if (ambientLight.intensity !== undefined) {
        this.setAmbientLightIntensity(ambientLight.intensity);
      }
      
      // 更新颜色
      if (ambientLight.color) {
        this.lights.ambient.color.set(ambientLight.color);
      }
    }
    
    // 更新灯光可见性
    if (settings.showLights !== undefined) {
      this.toggleDirectionalLight(settings.showLights);
      this.toggleAmbientLight(settings.showLights);
    }
    
    return true;
  }
  
  // 获取灯光设置（与warehouse02.vue中的数据结构匹配）
  getLightSettings() {
    const settings = {
      directionalLight: {
        position: { x: 10, y: 10, z: 10 },
        intensity: 1.0,
        color: '#ffffff'
      },
      ambientLight: {
        intensity: 0.5,
        color: '#ffffff'
      },
      showLights: true
    };
    
    // 获取方向光设置
    if (this.lights.directional) {
      settings.directionalLight.position.x = this.lights.directional.position.x;
      settings.directionalLight.position.y = this.lights.directional.position.y;
      settings.directionalLight.position.z = this.lights.directional.position.z;
      settings.directionalLight.intensity = this.lights.directional.intensity;
      settings.directionalLight.color = '#' + this.lights.directional.color.getHexString();
      settings.showLights = this.lights.directional.visible;
    }
    
    // 获取环境光设置
    if (this.lights.ambient) {
      settings.ambientLight.intensity = this.lights.ambient.intensity;
      settings.ambientLight.color = '#' + this.lights.ambient.color.getHexString();
    }
    
    return settings;
  }
  
  // 初始化第一人称控制器
  initFirstPersonControls() {
    if (!this.camera || !this.renderer) {
      console.error("Camera or renderer not initialized");
      return;
    }

    this.firstPersonControls = new FirstPersonControls(this.camera, this.renderer.domElement);
    this.firstPersonControls.enabled = false; // 默认禁用
    this.firstPersonControls.movementSpeed = 10; // 移动速度
    this.firstPersonControls.lookSpeed = 0.15; // 视角旋转速度
    this.firstPersonControls.lookVertical = true; // 允许垂直视角旋转
    this.firstPersonControls.constrainVertical = true; // 启用垂直视角限制
    this.firstPersonControls.verticalMin = 0; // 最小垂直角度（向下看）
    this.firstPersonControls.verticalMax = Math.PI; // 最大垂直角度（向上看）
    // 游戏式鼠标控制，只有当鼠标移动时才会旋转视角
    this.firstPersonControls.activeLook = false; // 禁用自动旋转，只有鼠标移动时才旋转
  }
  // 默认开启坐标轴辅助工具， 只有当传入的axesHelper===false时关闭
  initAxesHelper(value, size) {
    if (value === false) {
      console.log("axesHelper disabled");
      return;
    }

    // 先移除旧的（如果存在）
    if (this.axesHelper) {
      this.scene.remove(this.axesHelper);
      this.axesHelper = null;
    }

    const init = {
      size: size || 10,
    };
    const params = Object.assign(init, value);

    this.axesHelper = new THREE.AxesHelper(params.size);
    this.axesHelper.userData.originalSize = params.size;

    this.lastAxesHelperConfig = { ...params };

    this.scene.add(this.axesHelper);
  }
  // 默认开启网格辅助工具， 只有当传入的gridHelper===false时关闭
  initGridHelper(value, divisions) {
    if (value === false) {
      console.log("gridHelper disabled");
      return;
    }

    const init = {
      size: this.ground
        ? Math.max(this.ground.userData.originalWidth, this.ground.userData.originalHeight)
        : 100,
      divisions: divisions || 100,
      color1: 0x888888,
      color2: 0xcccccc,
    };
    const params = Object.assign(init, value);

    this.gridHelper = new THREE.GridHelper(params.size, params.divisions, params.color1, params.color2);
    this.gridHelper.material.transparent = true;
    this.gridHelper.material.opacity = 0.5;

    this.gridHelper.userData.originalSize = params.size;
    this.gridHelper.userData.originalDivisions = params.divisions;
    this.gridHelper.userData.originalColor1 = params.color1;
    this.gridHelper.userData.originalColor2 = params.color2;

    this.lastGridHelperConfig = { ...params };

    this.scene.add(this.gridHelper);
  }
  // 默认添加地面,只有当传入的groundHelper====false时关闭
  initGroundHelper(value) {
    if (value === false) {
      console.log("groundHelper disabled");
      return;

    }

    const init = {
      width: 100,
      height: 100,
      color: 0xdddddd
    }

    const params = Object.assign(init, value);

    // 添加地面
    const groundGeometry = new THREE.PlaneGeometry(params.width, params.height);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: params.color });
    this.ground = new THREE.Mesh(groundGeometry, groundMaterial);
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.receiveShadow = true;

    this.ground.userData.originalWidth = params.width;
    this.ground.userData.originalHeight = params.height;
    this.ground.userData.originalColor = params.color;

    this.scene.add(this.ground);
  }
  // 修改背景颜色
  changeBackgroundColor(color) {
    this.scene.background = new THREE.Color(color);
  }
  // 修改地面颜色
  changeGroundColor(color) {
    if (this.ground) {
      this.ground.material.color.set(color);
    } else {
      console.warn("Ground object not found. Please make sure groundHelper is enabled.");
    }
  }
  // 修改地面尺寸
  changeGroundSize(width, height) {
    if (this.ground) {
      // 保存原来的材质、位置和旋转
      const material = this.ground.material;
      const position = this.ground.position.clone();
      const rotation = this.ground.rotation.clone();
      const receiveShadow = this.ground.receiveShadow;

      // 从场景中移除原地面
      this.scene.remove(this.ground);

      // 释放原几何体
      this.ground.geometry.dispose();

      // 创建新的几何体
      const groundGeometry = new THREE.PlaneGeometry(width, height);
      this.ground = new THREE.Mesh(groundGeometry, material);
      this.ground.rotation.x = -Math.PI / 2;
      this.ground.position.copy(position);
      this.ground.rotation.copy(rotation);
      this.ground.receiveShadow = receiveShadow;

      // 更新原始尺寸记录
      this.ground.userData.originalWidth = width;
      this.ground.userData.originalHeight = height;

      // 将新地面添加到场景
      this.scene.add(this.ground);
    } else {
      console.warn("Ground object not found. Please make sure groundHelper is enabled.");
    }
  }
  // 修改地面和网格大小
  changeGroundAndGridSize(width, height, divisions = null) {
    // 修改地面大小
    if (this.ground) {
      // 保存原来的材质、位置和旋转
      const material = this.ground.material;
      const position = this.ground.position.clone();
      const rotation = this.ground.rotation.clone();
      const receiveShadow = this.ground.receiveShadow;

      // 从场景中移除原地面
      this.scene.remove(this.ground);

      //  释放原几何体
      this.ground.geometry.dispose();

      // 创建新的几何体
      const groundGeometry = new THREE.PlaneGeometry(width, height);
      this.ground = new THREE.Mesh(groundGeometry, material);
      this.ground.rotation.x = -Math.PI / 2;
      this.ground.position.copy(position);
      this.ground.rotation.copy(rotation);
      this.ground.receiveShadow = receiveShadow;

      // 更新原始尺寸记录
      this.ground.userData.originalWidth = width;
      this.ground.userData.originalHeight = height;

      // 将新地面添加到场景
      this.scene.add(this.ground);

      // 修改网格辅助线大小
      if (this.gridHelper) {
        const divs = divisions !== null ? divisions : this.gridHelper.userData.originalDivisions;
        const color1 = this.gridHelper.userData.color1 || 0x888888;
        const color2 = this.gridHelper.userData.color2 || 0x444444;

        let size = width;
        if (height < width) {
          size = height;
        }

        // 从场景中移除原网格辅助线
        this.scene.remove(this.gridHelper);

        // 创建新的网格辅助线
        this.gridHelper = new THREE.GridHelper(size, divs, color1, color2);
        this.gridHelper.material.transparent = true;
        this.gridHelper.material.opacity = 0.5;

        // 保存参数
        this.gridHelper.userData.originalSize = size;
        this.gridHelper.userData.originalDivisions = divs;
        this.gridHelper.userData.color1 = color1;
        this.gridHelper.userData.color2 = color2;

        this.lastGridHelperConfig = {
          size: size,
          divisions: divs,
          color1: color1,
          color2: color2
        };

        // 将新网格辅助线添加到场景
        this.scene.add(this.gridHelper);
      }
    }
  }
  // 修改网格细分
  changeGridDivisons(divisions) {
    if (this.gridHelper) {
      const size = this.gridHelper.userData.originalSize;
      const color1 = this.gridHelper.userData.originalColor1 || 0x888888;
      const color2 = this.gridHelper.userData.originalColor2 || 0xcccccc;

      // 从场景中移除原网格辅助线
      this.scene.remove(this.gridHelper);

      // 创建新的网格辅助线
      this.gridHelper = new THREE.GridHelper(size, divisions, color1, color2);
      this.gridHelper.material.transparent = true;
      this.gridHelper.material.opacity = 0.5;

      // 保存参数
      this.gridHelper.userData.originalSize = size;
      this.gridHelper.userData.originalDivisions = divisions;
      this.gridHelper.userData.originalColor1 = color1;
      this.gridHelper.userData.originalColor2 = color2;

      this.lastGridHelperConfig = {
        size: size,
        divisions: divisions,
        color1: color1,
        color2: color2
      };

      // 将新网格辅助线添加到场景
      this.scene.add(this.gridHelper);
    }
  }
  // 动态开关坐标轴辅助器
  toggleAxesHelper(size) {
    if (this.axesHelper) {
      // 当前是开启状态
      this.scene.remove(this.axesHelper);
      this.axesHelper = null;
    } else {
      // 当前是关闭状态
      const config = size || this.lastAxesHelperConfig;
      this.initAxesHelper(config);
    }
  }
  // 动态开关网格辅助工具
  toggleGridHelper(divisions) {
    if (this.gridHelper) {
      this.scene.remove(this.gridHelper);
      this.gridHelper = null;
    } else {
      const config = divisions || this.lastGridHelperConfig;
      this.initGridHelper(config);
    }
  }
  // 加载json数据中的设备
  async loadShelfFromJSON(physics, scene, jsonConfig, draggableObjects = null, onProgress = null) {
    const loadedObjects = [];// 用于存储成功加载的对象，方便调试或后续处理
    const totalItems = jsonConfig.length;
    const BATCH_SIZE = 5;// 每批并行处理的数量

    // 分批并行加载设备
    for (let i = 0; i < jsonConfig.length; i += BATCH_SIZE) {
      const batch = jsonConfig.slice(i, i + BATCH_SIZE);
      
      // 并行处理当前批次
      const batchResults = await Promise.all(
        batch.map(async (element, batchIndex) => {
          const globalIndex = i + batchIndex;
          
          // 提取业务属性
          const businessConfig = {
            equipmentId: element.equipmentId || null,
            equipmentName: element.equipmentName || null,
            equipmentType: element.equipmentType || null // 优先用JSON里的，没有则子类默认
          };

          let loadedDevice = null;

          switch (element.type) {
            case "guardrail":
              const guardrail = new Guardrail(scene, businessConfig);
              guardrail.updateParameters(element.parameters);
              guardrail.group.position.set(...element.position);
              guardrail.group.rotation.set(...element.rotation);
              guardrail.group.scale.set(...element.scale);
              guardrail.group.__equipmentInstance = guardrail;
              loadedDevice = guardrail;
              break;
            case "pallet":
              const pallet = new Pallet(scene, businessConfig);
              pallet.updateParameters(element.parameters);
              pallet.group.position.set(...element.position);
              pallet.group.rotation.set(...element.rotation);
              pallet.group.scale.set(...element.scale);
              pallet.group.__equipmentInstance = pallet;
              loadedDevice = pallet;
              break;
            case "singleDeepShelf":
              const singleDeepShelf = new SingleDeepShelf(scene, businessConfig);
              singleDeepShelf.updateParameters(element.parameters);
              singleDeepShelf.aisleNo = element.aisleNo;
              singleDeepShelf.disChargePosition = element.disChargePosition;
              singleDeepShelf.pickUpPosition = element.pickUpPosition;
              singleDeepShelf.bindedEquipmentId = element.bindedEquipmentId;
              singleDeepShelf.group.position.set(...element.position);
              singleDeepShelf.group.rotation.set(...element.rotation);
              singleDeepShelf.group.scale.set(...element.scale);
              singleDeepShelf.group.__equipmentInstance = singleDeepShelf;
              // 在设置完位置、旋转和缩放后，重新计算世界坐标
              singleDeepShelf.calculateWorldPositions();
              loadedDevice = singleDeepShelf;
              break;
            case "rollerConveyor":
              const rollerConveyor = new RollerConveyor(scene, businessConfig);
              rollerConveyor.updateParameters(element.parameters);
              rollerConveyor.group.position.set(...element.position);
              rollerConveyor.group.rotation.set(...element.rotation);
              rollerConveyor.group.scale.set(...element.scale);
              rollerConveyor.group.__equipmentInstance = rollerConveyor;
              rollerConveyor.setPhysics(physics);
              rollerConveyor.initPhysics();
              loadedDevice = rollerConveyor;

              if (element.hiddenGuardrailRanges && element.hiddenGuardrailRanges.length > 0) {
                queueMicrotask(() => { // 确保几何体已构建完成
                  element.hiddenGuardrailRanges.forEach(range => {
                    rollerConveyor._removeGuardrailSection(range.zStart, range.zEnd, range.side);
                  });
                });
              }

              if (element.parameters.isShowBrackets !== undefined) {
                rollerConveyor._hideAllBrackets(element.parameters.isShowBrackets); 
              }
              break;
            case "curvedRollerConveyor":
              const curvedRollerConveyor = new CurvedRollerConveyor(scene, businessConfig);
              curvedRollerConveyor.updateParameters(element.parameters);
              curvedRollerConveyor.group.position.set(...element.position);
              curvedRollerConveyor.group.rotation.set(...element.rotation);
              curvedRollerConveyor.group.scale.set(...element.scale);
              curvedRollerConveyor.group.__equipmentInstance = curvedRollerConveyor;
              loadedDevice = curvedRollerConveyor;
              break;
            case "liftingStacker":
              const liftingStacker = new LiftingStacker(scene, businessConfig);
              liftingStacker.updateParameters(element.parameters);
              liftingStacker.group.position.set(...element.position);
              liftingStacker.group.rotation.set(...element.rotation);
              liftingStacker.group.scale.set(...element.scale);
              liftingStacker.group.__equipmentInstance = liftingStacker;
              loadedDevice = liftingStacker;
              break;
            case "roboticArm":
              const roboticArm = new RoboticArm(scene, businessConfig);
              roboticArm.updateParameters(element.parameters);
              roboticArm.group.position.set(...element.position);
              roboticArm.group.rotation.set(...element.rotation);
              roboticArm.group.scale.set(...element.scale);
              roboticArm.group.__equipmentInstance = roboticArm;
              loadedDevice = roboticArm;
              break;
            case "textPrompt":
              const textPrompt = new TextPrompt(element.parameters.text, scene, businessConfig);
              textPrompt.updateParameters(element.parameters);
              textPrompt.group.position.set(...element.position);
              textPrompt.group.rotation.set(...element.rotation);
              textPrompt.group.scale.set(...element.scale);
              textPrompt.group.__equipmentInstance = textPrompt;
              loadedDevice = textPrompt;
              break;
            default:
              console.warn({
                message: "Unknown shelf type",
                type: element.type,
                timestamp: new Date().toISOString(),
                context: "SceneSerialization"
              })
              return null;
          }

          if (loadedDevice && loadedDevice.group) {
            registerDevice(loadedDevice.equipmentId, loadedDevice);
            registerShelf(loadedDevice);
            // 只有当draggableObjects存在且是数组时才添加到可拖拽对象池
            if (draggableObjects && Array.isArray(draggableObjects)) {
              draggableObjects.push(loadedDevice.group);
            }
            return { device: loadedDevice.group, index: globalIndex };
          }
          return null;
        })
      );

      // 处理批次结果
      batchResults.forEach(result => {
        if (result) {
          loadedObjects.push(result.device);
        }
      });

      // 报告进度
      if (onProgress) {
        const progress = Math.min(((i + batch.length) / totalItems) * 100, 100);
        onProgress(progress);
      }
      
      // 释放事件循环，让UI有机会更新
      await new Promise(resolve => setTimeout(resolve, 0));
    }

    return loadedObjects;
  }

  // 设置报警模式
  setAlarmDisplay(equipmentInstance, color, mode = 'static') {
    this.clearHighlight(equipmentInstance); // 先清除之前的高亮状态
    if (mode === 'static') {
      this.highlightDisplay(equipmentInstance, color);
    } else if (mode === 'blink') {
      this.startBlinking(equipmentInstance, color);
    }
  }

  // 高光闪烁
  async startBlinking(equipmentInstance, color = 0xff0000) {
    // 1. 停止该设备已有的闪烁（不是全局停止！）
    this.stopBlink(equipmentInstance);

    // 2. 初始化闪烁状态
    let isVisible = true;

    const toggle = () => {
      if (!equipmentInstance?.group) {
        this.stopBlink(equipmentInstance); // 设备被销毁，停止闪烁
        return;
      }

      if (isVisible) {
        this.highlightDisplay(equipmentInstance, color, true); // 标记为报警状态
      } else {
        this.clearHighlight(equipmentInstance, true); // 只清除报警高亮，保留选中状态
      }
      isVisible = !isVisible;
    };

    // 3. 立即执行一次
    toggle();

    // 4. 为该设备绑定独立定时器
    equipmentInstance._blinkIntervalId = setInterval(toggle, 800);
  }

  stopBlink(equipmentInstance = null) {
    if (equipmentInstance) {
      // 停止指定设备的闪烁
      if (equipmentInstance._blinkIntervalId) {
        clearInterval(equipmentInstance._blinkIntervalId);
        equipmentInstance._blinkIntervalId = null;
      }
    } else {
      // 停止所有设备的闪烁（可选，兼容旧逻辑）
      // 如果你有设备列表，可以遍历停止
      // 或者保留全局 _blinkIntervalId 作为“最后启动的设备”的兜底
      if (this._blinkIntervalId) {
        clearInterval(this._blinkIntervalId);
        this._blinkIntervalId = null;
      }
    }
  }

  // 报警显示
  highlightDisplay(equipmentInstance, color) {
    equipmentInstance.group.traverse((child) => {
      if (child.isMesh) {

        if (!child.userData.originalMaterial) {
          child.userData.originalMaterial = Array.isArray(child.material)
            ? child.material.map(mat => mat.clone())
            : child.material.clone();
        }

        const outlineMaterial = new THREE.MeshBasicMaterial({
          color: color,
          transparent: true,
          opacity: 0.5,
          side: THREE.DoubleSide
        });

        if (Array.isArray(child.material)) {
          child.material = child.material.map(() => outlineMaterial);
        } else {
          child.material = outlineMaterial;
        }

        child.userData.alarmMaterial = outlineMaterial;
      }
    });
  }

  // 清除高光
  clearSelection(equipmentInstance) {
    equipmentInstance.group.traverse((child) => {
      if (child.isMesh && child.userData.originalMaterial) {
        child.material = child.userData.originalMaterial;
        delete child.userData.originalMaterial;
      }
    });
  }

  // 停止闪烁，删除设备前尽量使用
  // stopBlink() {
  //   if (this._blinkIntervalId) {
  //     clearInterval(this._blinkIntervalId);
  //     this._blinkIntervalId = null;
  //   }
  // }

  // 外部可调用，清除所有高亮
  clearHighlight(equipmentInstance) {
    this.stopBlink();
    this.clearSelection(equipmentInstance);
  }

  // 切换到第一人称视角
  enableFirstPersonView() {
    // 保存当前相机位置
    this.cameraPositionBackup = this.camera.position.clone();
    this.cameraRotationBackup = this.camera.rotation.clone();
    
    // 设置第一人称视角相机位置（可以根据需要调整起始位置）
    this.camera.position.set(0, 50, 0); // 初始位置
    this.camera.rotation.set(0, 0, 0); // 初始旋转
    
    // 禁用轨道控制器
    if (this.renderer && this.renderer.controls) {
      this.renderer.controls.enabled = false;
    }
    
    // 启用第一人称控制器
    if (this.firstPersonControls) {
      this.firstPersonControls.enabled = true;
    }
    
    this.currentViewMode = 'firstPerson';
    console.log('已切换到第一人称视角');
  }

  // 切换回轨道视角
  enableOrbitView() {
    // 禁用第一人称控制器
    if (this.firstPersonControls) {
      this.firstPersonControls.enabled = false;
    }
    
    // 恢复相机位置和旋转
    if (this.cameraPositionBackup) {
      this.camera.position.copy(this.cameraPositionBackup);
    }
    if (this.cameraRotationBackup) {
      this.camera.rotation.copy(this.cameraRotationBackup);
    }
    
    // 启用轨道控制器
    if (this.renderer && this.renderer.controls) {
      this.renderer.controls.enabled = true;
    }
    
    this.currentViewMode = 'orbit';
    console.log('已切换回轨道视角');
  }

  // 切换视角模式
  toggleViewMode() {
    if (this.currentViewMode === 'orbit') {
      this.enableFirstPersonView();
    } else {
      this.enableOrbitView();
    }
  }

  // 更新第一人称控制器（需要在动画循环中调用）
  updateFirstPersonControls(deltaTime) {
    if (this.firstPersonControls && this.firstPersonControls.enabled) {
      this.firstPersonControls.update(deltaTime);
    }
  }

}