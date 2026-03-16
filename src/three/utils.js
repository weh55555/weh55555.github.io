// 封装工具集
import * as THREE from "three";
import Guardrail from "./equipment/guardrail";
import Pallet from "./equipment/pallet";
import ASRSShelf from "./equipment/ASRSShelf";
import RollerConveyor from "./equipment/rollerConveyor";
import CurvedRollerConveyor from "./equipment/curvedRollerConveyor";
import LiftingStacker from "./equipment/liftingStacker";
import RoboticArm from "./equipment/roboticArm";
import TextPrompt from "./equipment/textPrompt";
import PalletShelf from "./equipment/palletShelf";
import PartitionShelf from "./equipment/partitionShelf";
import { FirstPersonControls } from "three/addons/controls/FirstPersonControls.js";
import { registerDevice } from '@/three/manger/equipmentManager';
import { registerShelf } from '@/three/manger/shelfManager';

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
    // 编辑模式控制属性
    // 从全局获取编辑模式状态，确保所有组件实例共享同一状态
    this.isEditMode = typeof window !== 'undefined' && window.globalEditMode !== undefined ? window.globalEditMode : false;
    this.editModeChangeCallbacks = []; // 编辑模式变化回调函数数组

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
    this.initEventListeners();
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
    this.firstPersonControls.constrainVertical = false; // 启用垂直视角限制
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

    // this.scene.add(this.axesHelper);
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
        : 500,
      divisions: divisions || 500,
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
      width: 500,
      height: 500,
      // color: 0xdddddd
      color: 0xededed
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

    // this.scene.add(this.ground);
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

      // // 修改网格辅助线大小
      // if (this.gridHelper) {
      //   const divs = divisions !== null ? divisions : this.gridHelper.userData.originalDivisions;
      //   const color1 = this.gridHelper.userData.color1 || 0x888888;
      //   const color2 = this.gridHelper.userData.color2 || 0x444444;

      //   let size = width;
      //   if (height < width) {
      //     size = height;
      //   }

      //   // 从场景中移除原网格辅助线
      //   this.scene.remove(this.gridHelper);

      //   // 创建新的网格辅助线
      //   this.gridHelper = new THREE.GridHelper(size, divs, color1, color2);
      //   this.gridHelper.material.transparent = true;
      //   this.gridHelper.material.opacity = 0.5;

      //   // 保存参数
      //   this.gridHelper.userData.originalSize = size;
      //   this.gridHelper.userData.originalDivisions = divs;
      //   this.gridHelper.userData.color1 = color1;
      //   this.gridHelper.userData.color2 = color2;

      //   this.lastGridHelperConfig = {
      //     size: size,
      //     divisions: divs,
      //     color1: color1,
      //     color2: color2
      //   };

      //   // 将新网格辅助线添加到场景
      //   this.scene.add(this.gridHelper);
      // }
    }
  }

  // 修改网格大小
  changeGridSize(size, divisions = null){
      if (this.gridHelper) {
        const divs = divisions !== null ? divisions : this.gridHelper.userData.originalDivisions;
        const color1 = this.gridHelper.userData.color1 || 0x888888;
        const color2 = this.gridHelper.userData.color2 || 0xcccccc;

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
  // 修改网格细分
  changeGridDivisions(divisions) {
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
  // 动态开关地面辅助工具
  toggleGroundHelper() {
    if (this.ground) {
      this.scene.remove(this.ground);
      this.ground = null;
    } else {
      const config = {
        width: 100,
        height: 100,
        color: 0xdddddd
      };
      this.initGroundHelper(config);
    }
  }
  // 加载json数据中的设备
  async loadShelfFromJSON(physics, scene, jsonConfig, draggableObjects = null, onProgress = null, enableLogging = false) {
    const loadedObjects = [];// 用于存储成功加载的对象，方便调试或后续处理
    const totalItems = jsonConfig.length;
    const BATCH_SIZE = 5;// 每批并行处理的数量
    
    // 记录总开始时间
    const totalStartTime = Date.now();
    if (enableLogging) {
      console.log(`开始加载设备，总设备数: ${totalItems}`);
    }

    // 分批并行加载设备
    for (let i = 0; i < jsonConfig.length; i += BATCH_SIZE) {
      const batch = jsonConfig.slice(i, i + BATCH_SIZE);
      
      // 并行处理当前批次
      const batchResults = await Promise.all(
        batch.map(async (element, batchIndex) => {
          const globalIndex = i + batchIndex;
          
          // 记录单个设备开始时间
          const deviceStartTime = Date.now();
          if (enableLogging) {
            console.log(`开始加载设备 ${globalIndex + 1}/${totalItems}: ${element.type} (${element.equipmentName || '无名称'})`);
          }
          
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
              pallet.aisleNo = element.aisleNo;
              pallet.group.position.set(...element.position);
              pallet.group.rotation.set(...element.rotation);
              pallet.group.scale.set(...element.scale);
              pallet.group.__equipmentInstance = pallet;
              if (element.locationIdMap) {
                pallet._initStoragePositions({ map: element.locationIdMap });
              }
              loadedDevice = pallet;
              break;
            case "ASRSShelf":
              const AsrsShelf = new ASRSShelf(scene, businessConfig);
              AsrsShelf.updateParameters(element.parameters);
              AsrsShelf.aisleNo = element.aisleNo;
              AsrsShelf.disChargePosition = element.disChargePosition;
              AsrsShelf.pickUpPosition = element.pickUpPosition;
              AsrsShelf.bindedEquipmentId = element.bindedEquipmentId;
              AsrsShelf.group.position.set(...element.position);
              AsrsShelf.group.rotation.set(...element.rotation);
              AsrsShelf.group.scale.set(...element.scale);
              AsrsShelf.group.__equipmentInstance = AsrsShelf;
              if (element.locationIdMap) {
                AsrsShelf._initStoragePositions({ map: element.locationIdMap });
              }
              AsrsShelf.calculateWorldPositions();
              loadedDevice = AsrsShelf;
              break;
            case "palletShelf":
              const palletShelf = new PalletShelf(scene, businessConfig);
              palletShelf.updateParameters(element.parameters);
              palletShelf.aisleNo = element.aisleNo;
              palletShelf.disChargePosition = element.disChargePosition;
              palletShelf.pickUpPosition = element.pickUpPosition;
              palletShelf.bindedEquipmentId = element.bindedEquipmentId;
              palletShelf.group.position.set(...element.position);
              palletShelf.group.rotation.set(...element.rotation);
              palletShelf.group.scale.set(...element.scale);
              palletShelf.group.__equipmentInstance = palletShelf;
              if (element.locationIdMap) {
                palletShelf._initStoragePositions({ map: element.locationIdMap });
              }
              palletShelf.calculateWorldPositions();
              loadedDevice = palletShelf;
              break;
            case "partitionShelf":
              const partitionShelf = new PartitionShelf(scene, businessConfig);
              partitionShelf.updateParameters(element.parameters);
              partitionShelf.aisleNo = element.aisleNo;
              partitionShelf.disChargePosition = element.disChargePosition;
              partitionShelf.pickUpPosition = element.pickUpPosition;
              partitionShelf.bindedEquipmentId = element.bindedEquipmentId;
              partitionShelf.group.position.set(...element.position);
              partitionShelf.group.rotation.set(...element.rotation);
              partitionShelf.group.scale.set(...element.scale);
              partitionShelf.group.__equipmentInstance = partitionShelf;
              if (element.locationIdMap) {
                partitionShelf._initStoragePositions({ map: element.locationIdMap });
              }
              partitionShelf.calculateWorldPositions();
              loadedDevice = partitionShelf;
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
              const textPrompt = new TextPrompt(element.parameters.text, scene, element.parameters);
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
            // 记录单个设备结束时间和耗时
            const deviceEndTime = Date.now();
            const deviceDuration = deviceEndTime - deviceStartTime;
            if (enableLogging) {
              console.log(`设备 ${globalIndex + 1}/${totalItems} 加载完成: ${element.type} (${element.equipmentName || '无名称'})，耗时: ${deviceDuration}ms`);
            }
            return { device: loadedDevice.group, index: globalIndex };
          }
          // 记录单个设备结束时间和耗时（失败情况）
          const deviceEndTime = Date.now();
          const deviceDuration = deviceEndTime - deviceStartTime;
          if (enableLogging) {
            console.log(`设备 ${globalIndex + 1}/${totalItems} 加载失败: ${element.type} (${element.equipmentName || '无名称'})，耗时: ${deviceDuration}ms`);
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

    // 记录总结束时间和总耗时
    const totalEndTime = Date.now();
    const totalDuration = totalEndTime - totalStartTime;
    if (enableLogging) {
      console.log(`所有设备加载完成，总耗时: ${totalDuration}ms`);
      console.log(`成功加载设备数量: ${loadedObjects.length}/${totalItems}`);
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
      // 保存当前相机的旋转，用于后续比较
      const previousRotation = this.camera.rotation.clone();
      
      // 更新第一人称控制器
      this.firstPersonControls.update(deltaTime);
      
      // 如果是第一人称跟随模式，确保相机始终看向目标对象
      if (this.currentViewMode === 'firstPersonFollow' && this.followingObject) {
        // 确保对象的矩阵世界已更新
        this.followingObject.updateMatrixWorld();
        
        // 获取对象的位置（使用与updateFollowCamera相同的逻辑）
        let targetPosition;
        
        // 尝试获取物体的可见模型部分
        let visibleObject = this.followingObject;
        if (this.followingObject.group) {
          visibleObject = this.followingObject.group;
        } else if (this.followingObject.children && this.followingObject.children.length > 0) {
          visibleObject = this.followingObject.children[0];
        }
        
        // 计算物体的目标位置
        if (visibleObject) {
          // 获取物体的包围盒，确保包含所有子对象
          const boundingBox = new THREE.Box3().setFromObject(visibleObject);
          targetPosition = new THREE.Vector3();
          boundingBox.getCenter(targetPosition);
        } else {
          // 如果没有可见对象，使用物体本身的位置
          targetPosition = this.followingObject.position.clone();
        }
        
        // 确保相机始终看向对象的几何中心
        this.camera.up.set(0, 1, 0);
        // 使用 THREE.Vector3 的 clone 方法确保目标位置不被修改
        this.camera.lookAt(targetPosition.clone());
        
        // 强制更新相机的世界矩阵和投影矩阵，确保所有变换都被正确应用
        this.camera.updateMatrixWorld(true);
        this.camera.updateProjectionMatrix();
      }
    }
  }

  // 跟随指定对象的视角
  followObject(object, offset = { x: 10, y: 15, z: -20}, mode = 'follow') {
    // 保存当前相机状态
    if (!this.cameraPositionBackup) {
      this.cameraPositionBackup = this.camera.position.clone();
    }
    if (!this.cameraRotationBackup) {
      this.cameraRotationBackup = this.camera.rotation.clone();
    }

    // 禁用轨道控制器
    if (this.renderer && this.renderer.controls) {
      this.renderer.controls.enabled = false;
    }

    // 如果传入的是字符串，尝试获取容器对象
    let targetObject = object;
    if (typeof object === 'string') {
      const containerId = object;
      let containerObject = this.getObjectByContainerId(containerId);
      
      // 无论是否找到容器对象，都保存containerId，用于后续比较
      this.followingContainerId = containerId;
      
      if (containerObject) {
        targetObject = containerObject;
      } else {
        console.log(`容器${containerId}的3D对象尚未创建，将在动画过程中自动跟随`);
        // 重置followingObject，等待updateFollowCamera查找
        targetObject = null;
      }
    } else {
      // 直接跟随对象
      // 尝试获取并保存containerId，用于后续比较
      if (object.containerId) {
        this.followingContainerId = object.containerId;
      } else if (object.equipmentId) {
        this.followingContainerId = object.equipmentId;
      } else if (object.userData && object.userData.containerId) {
        this.followingContainerId = object.userData.containerId;
      }
    }
    
    // 根据模式设置相机行为
    if (mode === 'firstPerson') {
      // 第一人称跟随模式
      this.currentViewMode = 'firstPersonFollow';
      this.followingObject = targetObject;
      this.followOffset = offset;
      
      // 启用第一人称控制器，但相机位置会跟随目标对象
      if (this.firstPersonControls) {
        this.firstPersonControls.enabled = true;
        // 设置第一人称控制器的目标位置
        this.firstPersonControls.object.position.copy(targetObject.position.clone().add(new THREE.Vector3(offset.x, offset.y, offset.z)));
        // 确保相机始终看向目标对象
        this.camera.lookAt(targetObject.position);
      }
      
      console.log('已切换到第一人称跟随视角，跟随对象:', targetObject?.name || object);
    } else {
      // 普通跟随模式
      this.currentViewMode = 'follow';
      this.followingObject = targetObject;
      this.followOffset = offset;
      
      // 禁用第一人称控制器
      if (this.firstPersonControls) {
        this.firstPersonControls.enabled = false;
      }
      
      this.updateFollowCamera();
      console.log('已切换到跟随视角，跟随对象:', targetObject?.name || object);
    }
  }

  // 更新跟随相机位置
  updateFollowCamera() {
    if (this.currentViewMode === 'follow' || this.currentViewMode === 'firstPersonFollow') {
      // 如果还没有跟随对象，但有followingContainerId，尝试查找容器对象
      if (!this.followingObject && this.followingContainerId) {
        const containerObject = this.getObjectByContainerId(this.followingContainerId);
        if (containerObject) {
          console.log(`找到容器${this.followingContainerId}的3D对象，开始跟随`);
          this.followingObject = containerObject;
          // 找到后清除followingContainerId
          this.followingContainerId = null;
        }
      }
      
      // 如果有跟随对象，更新相机位置
      if (this.followingObject) {
        // 确保对象的矩阵世界已更新
        this.followingObject.updateMatrixWorld();
        
        // 获取对象的位置（优先使用物体的直接位置，而不是几何中心）
        let targetPosition;
        
        // 尝试获取物体的可见模型部分
        let visibleObject = this.followingObject;
        if (this.followingObject.group) {
          visibleObject = this.followingObject.group;
        } else if (this.followingObject.children && this.followingObject.children.length > 0) {
          visibleObject = this.followingObject.children[0];
        }
        
        // 计算物体的目标位置
        if (visibleObject) {
          // 获取物体的包围盒，确保包含所有子对象
          const boundingBox = new THREE.Box3().setFromObject(visibleObject);
          targetPosition = new THREE.Vector3();
          boundingBox.getCenter(targetPosition);
        } else {
          // 如果没有可见对象，使用物体本身的位置
          targetPosition = this.followingObject.position.clone();
        }
        
        // 计算相机目标位置
        const cameraTargetPosition = new THREE.Vector3();
        
        // 创建一个基于对象局部坐标系的偏移向量
        const offset = new THREE.Vector3(this.followOffset.x, this.followOffset.y, this.followOffset.z);
        
        // 获取对象的世界旋转矩阵
        const rotationMatrix = new THREE.Matrix4();
        rotationMatrix.extractRotation(this.followingObject.matrixWorld);
        
        // 将偏移向量应用对象的旋转，得到世界坐标系下的方向偏移
        offset.applyMatrix4(rotationMatrix);
        
        // 计算相机目标位置：对象中心 + 旋转后的偏移
        cameraTargetPosition.copy(targetPosition).add(offset);
        
        // 保存当前相机的旋转
        const currentRotation = this.camera.rotation.clone();
        
        if (this.currentViewMode === 'firstPersonFollow') {
          // 第一人称跟随模式：更新第一人称控制器的位置
          if (this.firstPersonControls) {
            // 直接设置相机位置到目标位置，确保相机始终跟随物体
            this.firstPersonControls.object.position.copy(cameraTargetPosition);
            // 保存当前相机的旋转，避免被第一人称控制器重置
            this.firstPersonControls.object.rotation.copy(currentRotation);
          }
        } else {
          // 普通跟随模式：直接设置相机位置和旋转
          this.camera.position.copy(cameraTargetPosition);
          
          // 重置相机的旋转，确保lookAt能正确工作
          this.camera.rotation.set(0, 0, 0);
        }
        
        // 确保相机始终看向对象的几何中心
        this.camera.up.set(0, 1, 0);
        // 使用 THREE.Vector3 的 clone 方法确保目标位置不被修改
        this.camera.lookAt(targetPosition.clone());
        
        // 强制更新相机的世界矩阵和投影矩阵，确保所有变换都被正确应用
        this.camera.updateMatrixWorld(true);
        this.camera.updateProjectionMatrix();
      }
    }
  }

  // 停止跟随，恢复到轨道视角
  stopFollowing() {
    if (this.currentViewMode === 'follow' || this.currentViewMode === 'firstPersonFollow') {
      // 恢复相机状态
      if (this.cameraPositionBackup) {
        this.camera.position.copy(this.cameraPositionBackup);
        this.camera.rotation.copy(this.cameraRotationBackup);
      }

      // 禁用第一人称控制器
      if (this.firstPersonControls) {
        this.firstPersonControls.enabled = false;
      }

      // 启用轨道控制器
      if (this.renderer && this.renderer.controls) {
        this.renderer.controls.enabled = true;
      }

      // 清除跟随状态
      this.currentViewMode = 'orbit';
      this.followingObject = null;
      this.followingContainerId = null;
      this.followOffset = null;
      console.log('已停止跟随，恢复到轨道视角');
    }
  }

  // 设置containerManager实例
  setContainerManager(containerManager) {
    this.containerManager = containerManager;
  }
  
  // 初始化事件监听
  initEventListeners() {
    // 监听容器吸附事件
    if (typeof window !== 'undefined') {
      window.addEventListener('box-attached', (event) => {
        const { box } = event.detail;
        if (this.currentViewMode === 'follow' && this.followingObject === box) {
          const containerId = box.containerId || box.equipmentId || '未知';
          console.log(`容器${containerId}被吸附，相机继续跟随`);
          // 确保相机位置正确更新
          this.updateFollowCamera();
        }
      });
      
      // 监听容器释放事件
      window.addEventListener('box-released', (event) => {
        const { box } = event.detail;
        if (this.currentViewMode === 'follow' && this.followingObject === box) {
          const containerId = box.containerId || box.equipmentId || '未知';
          console.log(`容器${containerId}被释放，相机继续跟随`);
          // 确保相机位置正确更新
          this.updateFollowCamera();
        }
      });
    }
  }

  // 根据容器ID获取场景中的对象
  getObjectByContainerId(containerId) {
    // 1. 首先尝试从全局getContainer函数获取（通过window对象或全局变量）
    try {
      // 检查是否有全局的getContainer函数
      if (typeof window !== 'undefined' && window.getContainer) {
        const container = window.getContainer(containerId);
        if (container) {
          console.log(`从全局getContainer中找到容器${containerId}的3D对象`);
          return container.group || container;
        }
      }
    } catch (error) {
      console.error('从全局getContainer获取容器失败:', error);
    }
    
    // 2. 尝试遍历场景查找
    const findContainer = (object) => {
      // 检查对象本身
      if (object.containerId === containerId) {
        return object.group || object;
      }
      if (object.equipmentId === containerId) {
        return object.group || object;
      }
      if (object.userData && object.userData.containerId === containerId) {
        return object;
      }
      
      // 检查子对象
      for (const child of object.children) {
        const result = findContainer(child);
        if (result) {
          return result;
        }
      }
      
      return null;
    };
    
    const containerObject = findContainer(this.scene);
    if (containerObject) {
      console.log(`从场景中找到容器${containerId}的3D对象`);
      return containerObject;
    }
    
    console.log(`未找到容器${containerId}的3D对象，将在后续更新中继续查找`);
    return null;
  }

  // ==================== 编辑模式控制方法 ====================
  
  /**
   * 获取编辑模式状态
   * @returns {boolean} 编辑模式状态，true为开启，false为关闭
   */
  getEditMode() {
    return this.isEditMode;
  }

  /**
   * 设置编辑模式状态
   * @param {boolean} enabled - 是否开启编辑模式
   */
  setEditMode(enabled) {
    if (this.isEditMode === enabled) {
      return;
    }
    
    this.isEditMode = enabled;
    // 更新全局编辑模式状态，确保所有组件实例共享
    if (typeof window !== 'undefined') {
      window.globalEditMode = enabled;
    }
    this._notifyEditModeChange();
  }

  /**
   * 切换编辑模式状态（开启 ↔ 关闭）
   */
  toggleEditMode() {
    this.setEditMode(!this.isEditMode);
  }

  /**
   * 注册编辑模式变化回调函数
   * @param {Function} callback - 编辑模式变化时触发的回调函数，接收当前编辑模式状态作为参数
   * @returns {number} 回调函数的索引，用于取消注册
   */
  onEditModeChange(callback) {
    if (typeof callback === 'function') {
      this.editModeChangeCallbacks.push(callback);
      return this.editModeChangeCallbacks.length - 1;
    }
    console.error('回调函数必须是一个函数');
    return -1;
  }

  /**
   * 取消注册编辑模式变化回调函数
   * @param {number} index - 回调函数的索引
   */
  offEditModeChange(index) {
    if (index >= 0 && index < this.editModeChangeCallbacks.length) {
      this.editModeChangeCallbacks.splice(index, 1);
    }
  }

  /**
   * 通知所有注册的回调函数编辑模式已变化
   * @private
   */
  _notifyEditModeChange() {
    this.editModeChangeCallbacks.forEach(callback => {
      try {
        callback(this.isEditMode);
      } catch (error) {
        console.error('编辑模式变化回调函数执行出错:', error);
      }
    });
  }

}