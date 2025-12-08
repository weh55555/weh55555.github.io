// 堆垛机代码
import * as THREE from "three";

export default class StackerMachine {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group(); // 主容器
    this.isPositionLocked = false;// 新增位置锁定状态
    this.basePosition = new THREE.Vector3();// 底座原始位置

    // 主容器层级调整
    this.rootGroup = new THREE.Group();// 根容器(空容器，用于挂载,始终与场景坐标系一致)
    this.rotationGroup = new THREE.Group();// 旋转容器
    this.machineGroup = new THREE.Group();// 机器本体容器
    this.railSystem = new THREE.Group();// 导轨系统

    this.parts = {};               // 部件集合
    this.params = {                // 可调参数
      liftHeight: 0,    // 升降高度 (0-10)
      armPosition: 0,   // 货叉伸缩 (-2~2)
      stackerPosition: 0, //堆垛机位置
      speed: 0.05,    // 运动速度
      railLength: 25, //导轨长度
      rotation: 0, //旋转参数(弧度制)
      stackerNum: 1,// 堆垛机数量
      stackerInterval: 10,// 堆垛机间距
      operationMode: 'all',// 堆垛机操作模式
      stackerSerialNumber: '1',// 堆垛机序号
      position: {
        x: 0,
        y: 0,
        z: 0
      }
    };
    this.stackerHeight = 10;  // 初始高度
    this.preStackerHeight = this.stackerHeight; // 用于检测高度变化
    this.preRailLength = this.params.railLength;// 用于检测导轨长度变化
    this.preStackerNum = this.params.stackerNum;// 用于检测堆垛机数量变化
    this.preStackerInterval = this.params.stackerInterval;// 用于检测堆垛机间距变化
    // this.stackerInstance = [this.rootGroup];// 初始堆垛机数组

    // // 设备集合管理
    // this.devices = [];// 存储所有堆垛机实例
    // this.activeDeviceIndex = 0;// 当前选中设备索引
    // this.deviceBaseGroup = new THREE.Group();// 所有设备的父容器

    // 初始化设备
    // this._initDevices();
    // scene.add(this.deviceBaseGroup);

    // 预定义共享几何体
    this.shareGeometies = {
      foundation: new THREE.BoxGeometry(5, 0.2, 1),// 底座
      column: new THREE.BoxGeometry(0.5, this.stackerHeight, 1),// 立柱
      platform: new THREE.BoxGeometry(3.6, 0.2, 3),// 升降台
      carrierRail: new THREE.BoxGeometry(0.5, 2.2, 1.5),// 载货台导轨
      fork: new THREE.BoxGeometry(0.7, 0.2, 2),// 货叉
      safetyFoundation: new THREE.BoxGeometry(3, 0.2, 2),// 安全护栏
      stepLadder: new THREE.BoxGeometry(0.1, this.stackerHeight, 0.1),// 梯子两侧立柱
      step: new THREE.BoxGeometry(0.1, 0.1, 1.6),// 梯子横挡
      rail: new THREE.BoxGeometry(this.params.railLength, 0.1, 0.1),// 导轨
    };

    // 预定义共享材质
    this.shareMaterials = {
      // 底座
      foundation: new THREE.MeshPhongMaterial({
        color: 0xFFFF00,
        emissive: 0x000000, // 显式初始化
        emissiveIntensity: 0.5
      }),
      // 升降台
      platform: new THREE.MeshPhongMaterial({
        color: 0xE6E8FA,
        specular: 0xffffff,
        emissive: 0x000000, // 显式初始化
        emissiveIntensity: 0.5
      }),
      // 货叉
      fork: new THREE.MeshPhongMaterial({
        color: 0x5E5E5E,
        specular: 0xffffff,
        emissive: 0x000000, // 显式初始化
        emissiveIntensity: 0.5
      }),
      // 导轨
      rail: new THREE.MeshStandardMaterial({
        color: 0x8b8682,
        metalness: 0.7,
        roughness: 0.3,
        emissive: 0x000000, // 显式初始化
        emissiveIntensity: 0.5
      })
    };

    // 分离导轨系统
    this.railSystem = new THREE.Group();
    this._initRails();  //初始化固定导轨

    // 初始化结构
    this._initStructure();

    // 设置层级关系
    this.rotationGroup.add(this.machineGroup);// 机器本体
    this.rootGroup.add(this.railSystem); // 导轨始终在场景坐标系
    this.rootGroup.add(this.rotationGroup);// 旋转容器

    scene.add(this.rootGroup);
  }

  // 新增最大升降高度计算属性
  get maxLiftHeight() {
    return this.stackerHeight * 0.8;
  }

  // 获取当前设备参数
  get currentDeviceParams() {
    return this.devices[this.activeDeviceIndex].userData;
  }

  // 初始化设备数组
  _initDevices() {
    // 清空现有设备
    this.devices.forEach(device => this._disposeDevice(device));
    this.devices = [];

    // 创建初始设备
    for (let i = 0; i < this.params.stackerNum; i++) {
      this.devices.push(this._createSingleDevice(i));
    }

    // this._updateDevicesPosition();
  }

  // 创建单个设备
  _createSingleDevice(index) {
    const deviceGroup = new THREE.Group();

    // 克隆共享模型（需要实现深度克隆方法）
    const baseModel = this._cloneBaseModoel();
    deviceGroup.add(baseModel);

    // 设置设备参数
    deviceGroup.userData = {
      index: index,
      position: new THREE.Vector3(),
      rotation: 0,
      status: 'idle'
    };

    return deviceGroup;
  }

  // 克隆基础模型
  _cloneBaseModoel() {
    const clone = this.machineGroup.clone(true);
    clone.traverse(child => {
      if (child.isMesh) {
        child.material = child.material.clone();
      }
    })
    return clone;
  }

  // 释放设备资源
  _disposeDevice(device) {
    device.traverse(child => {
      if (child.isMesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    })
  }

  // 聚焦指定设备
  focusDevice(index) {
    // 取消之前的高亮
    this.devices[this.activeDeviceIndex].traverse(child => {
      if (child.isMesh && child.material?.emissive) {
        child.material.emissive.setHex(0x000000);
      }
    })

    // 更新当前索引
    this.activeDeviceIndex = Math.max(0, Math.min(index, this.devices.length - 1));

    // 高亮新设备
    this.devices[this.activeDeviceIndex].traverse(child => {
      if (child.isMesh && child.material?.emissive) {
        child.material.emissive.setHex(0x000000);
      }
    })
  }

  // 创建单个底座
  _createFoundation() {
    const foundation = new THREE.Mesh(this.shareGeometies.foundation, this.shareMaterials.foundation);
    return foundation;
  }

  // 创建单个立柱
  _createColumn() {
    const column = new THREE.Mesh(this.shareGeometies.column, this.shareMaterials.foundation);
    return column;
  }

  // 创建单个安全护栏底座
  _createSafetyFoundation() {
    const safetyFoundation = new THREE.Mesh(this.shareGeometies.safetyFoundation, this.shareMaterials.foundation);
    return safetyFoundation;
  }

  // 创建单个梯子立柱
  _createStepLadder() {
    const stepLadder = new THREE.Mesh(this.shareGeometies.stepLadder, this.shareMaterials.foundation);
    return stepLadder;
  }

  // 创建单个梯子横梯
  _createStep() {
    const step = new THREE.Mesh(this.shareGeometies.step, this.shareMaterials.foundation);
    return step;
  }

  // 创建单个载货台
  _createPlatform() {
    const platform = new THREE.Mesh(this.shareGeometies.platform, this.shareMaterials.platform);
    return platform;
  }

  // 创建单个升降台导轨
  _createCarrierRail() {
    const carrierRail = new THREE.Mesh(this.shareGeometies.carrierRail, this.shareMaterials.platform);
    return carrierRail;
  }

  // 创建单个货叉
  _createFork() {
    const fork = new THREE.Mesh(this.shareGeometies.fork, this.shareMaterials.fork);
    return fork;
  }

  // 创建单个导轨
  _createRail() {
    const rail = new THREE.Mesh(this.shareGeometies.rail, this.shareMaterials.rail);
    return rail;
  }

  // 初始化机械结构
  _initStructure() {
    // ========== 底座 ==========
    this.parts.foundation = this._createFoundation();

    // ========== 顶部 ==========
    const topmostPart = this.parts.foundation.clone();
    topmostPart.position.y = this.stackerHeight;
    this.parts.topmostPart = topmostPart;


    // ========= 左右立柱 =========
    this.parts.columns = new THREE.Group();
    const columnLeft = this._createColumn();
    const columnRight = columnLeft.clone();
    columnLeft.position.set(2.2, 5);
    columnRight.position.set(-2.2, 5);
    this.parts.columns.add(columnLeft, columnRight)

    // ========== 升降台 ==========
    this.parts.platforms = new THREE.Group();
    // 载货台
    const platform = this._createPlatform();
    // 升降台导轨
    const CarrierRailLeft = this._createCarrierRail();
    CarrierRailLeft.position.set(2, 1);
    const CarrierRailRight = CarrierRailLeft.clone();
    CarrierRailRight.position.set(-2, 1);
    // 货叉
    this.parts.forks = new THREE.Group();
    const forkLeft = this._createFork();
    const forkRight = forkLeft.clone();
    forkLeft.position.set(0.7, 0.2);
    forkRight.position.set(-0.7, 0.2);
    this.parts.forks.add(forkLeft, forkRight);
    this.parts.platforms.add(this.parts.forks);

    this.parts.platforms.add(platform, CarrierRailLeft, CarrierRailRight);
    this.parts.platforms.position.y = 2; // 初始高度

    // ========== 安全护栏 ==========
    this.parts.safetyBarriers = new THREE.Group();
    const safetyFoundation = this._createSafetyFoundation();
    safetyFoundation.position.x = -3.95;
    // ========== 安全护栏--梯子 ==========
    // 梯子两侧立柱
    const stepLadder = new THREE.Group();
    stepLadder.name = "stepLadder"
    const stepLadderleft = this._createStepLadder();
    const stepLadderRight = stepLadderleft.clone();
    stepLadderleft.position.set(-2.5, this.stackerHeight / 2, 0.8);
    stepLadderRight.position.set(-2.5, this.stackerHeight / 2, -0.8);

    // 梯子横档
    const step = this._createStep();
    for (let i = 0; i < this.stackerHeight + 1; i++) {
      const steps = step.clone();
      steps.position.set(-2.5, i - 0.02, 0);
      stepLadder.add(steps);
    }

    stepLadder.add(stepLadderleft, stepLadderRight)
    this.parts.safetyBarriers.add(safetyFoundation, stepLadder);

    // ========== 组装 ==========
    this.machineGroup.add(
      this.parts.foundation,
      this.parts.topmostPart,
      this.parts.columns,
      this.parts.platforms,
      this.parts.safetyBarriers
    );

    // 调整旋转中心到底座中心
    this.rotationGroup.position.copy(this.parts.foundation.position);
    this.machineGroup.position.sub(this.parts.foundation.position);
    this.railSystem.position.sub(this.parts.foundation.position);

    // this.scene.add(this.machineGroup);
  }

  // 初始化导轨
  _initRails() {
    // ========== 导轨 ==========
    this.parts.rails = new THREE.Group();
    const overheadRail = this._createRail();
    const floorRail = overheadRail.clone();
    overheadRail.position.y = this.stackerHeight;
    overheadRail.name = "main_rail";
    floorRail.position.x = 0;

    this.railSystem.add(overheadRail, floorRail);
  }

  // 更新机械状态
  update() {
    // 升降台运动
    this.parts.platforms.position.y = 2 + this.params.liftHeight;

    // 货叉伸缩
    this.parts.forks.position.z = this.params.armPosition;

    // 检测高度变化
    if (this.stackerHeight !== this.prevStackerHeight) {
      this._updateStructureHeight();
      this.prevStackerHeight = this.stackerHeight;
    }

    // 检测导轨长度变化
    if (this.params.railLength !== this.preRailLength) {
      this.params.stackerPosition = this.group.position.x = 0;
      this._updateRail();
      this.preRailLength = this.params.railLength;
    }

    // 检测堆垛机数量变化
    if (this.params.stackerNum !== this.preStackerNum) {
      const diff = this.params.stackerNum - this.preStackerNum;
      if (diff > 0) {
        // 增加堆垛机数量
        for (let i = 0; i < diff; i++) {
          const newGroup = this._updateStackerNum();
          newGroup.position.x = (this.preStackerNum + i) * 10;
          this.scene.add(newGroup);
          this.stackerInstance.push(newGroup);
          //-----------------------------
          // 添加新设备
          const newDevice = this._createSingleDevice(this.devices.length);
          this.devices.push(newDevice);
          this.deviceBaseGroup.add(newDevice);
          //-----------------------------
        }
      } else {
        // 减少堆垛机数量
        const removeCount = Math.abs(diff);
        for (let i = 0; i < removeCount; i++) {
          const lastShelf = this.stackerInstance.pop();
          if (lastShelf) {
            this._disposeGroup(lastShelf);// 新增资源清理方法
            this.scene.remove(lastShelf);
          }
          //-----------------------------
          // 移除多余设备
          const removed = this.devices.splice(diff);
          removed.forEach(device => {
            this.deviceBaseGroup.remove(device);
            this._disposeDevice(device);
          })
          //-----------------------------
        }
      }
      this.preStackerNum = this.params.stackerNum;
    }

    // 检测堆垛机间距变化
    if (this.params.stackerInterval !== this.preStackerInterval) {
      this._updateStackerIntercal();
      this.preStackerInterval = this.params.stackerInterval;
    }

    // // 位置锁定后的运动逻辑
    // if (this.isPositionLocked) {
    //   // 沿导轨方向移动(使用局部坐标系)
    //   this.machineGroup.position.x = this.params.stackerPosition;
    // } else {
    //   // 未锁定时整体旋转
    //   this.rotationGroup.rotation.y = THREE.MathUtils.degToRad(this.params.rotation);

    //   // 更新导轨方向(未锁定时导轨岁整体旋转)
    //   this.railSystem.rotation.y = this.rotationGroup.rotation.y;
    // }
  }

  // // 新增位置锁定方法
  // lockPosition() {
  //   if (this.isPositionLocked) return;

  //   // 记录当前世界坐标下的位置和方向
  //   this.basePosition.copy(this.rotationGroup.position);

  //   // 将机器本体转换到导轨坐标系
  //   const worldPosition = new THREE.Vector3();
  //   this.machineGroup.getWorldPosition(worldPosition);
  //   this.machineGroup.position.copy(
  //     this.railSystem.worldToLocal(worldPosition)
  //   );

  //   // 调整层级关系
  //   this.rotationGroup.remove(this.machineGroup);
  //   this.railSystem.add(this.machineGroup); // 将机器挂载到导轨系统

  //   this.isPositionLocked = true;
  // }

  // // 新增位置解锁方法
  // unlockPosition() {
  //   if (!this.isPositionLocked) return;

  //   // 恢复层级关系
  //   this.railSystem.remove(this.machineGroup);
  //   this.rotationGroup.add(this.machineGroup);

  //   // 恢复原始位置
  //   this.rotationGroup.position.copy(this.basePosition);
  //   this.machineGroup.position.set(0, 0, 0);

  //   this.isPositionLocked = false;
  // }

  // 结构高度更新方法
  _updateStructureHeight() {
    // 更新立柱高度
    this.parts.columns.children.forEach(column => {
      column.geometry.dispose(); // 释放旧几何体
      column.geometry = new THREE.BoxGeometry(0.5, this.stackerHeight, 1);
      column.position.y = this.stackerHeight / 2; // 保持立柱居中
    });

    // 更新顶部位置
    this.parts.topmostPart.position.y = this.stackerHeight;

    // 更新天轨高度
    this._updateoverheadRailHeight();

    // 更新梯子结构
    const ladder = this.parts.safetyBarriers.getObjectByName('stepLadder');
    // 移除旧梯子
    if (ladder) {
      ladder.traverse(child => {
        if (child.isMesh) {
          child.geometry.dispose();
          child.material.dispose();
        }
      })
      this.parts.safetyBarriers.remove(ladder);

      // 生成新梯子
      const newLadder = this._createLadder();
      this.parts.safetyBarriers.add(newLadder);
    }
  }

  // 更新所有堆垛机的间隔
  _updateStackerIntercal() {
    this.stackerInstance.forEach((shelf, index) => {
      shelf.position.x = index * this.params.stackerInterval;
    })
  }

  // 梯子创建方法（重构）
  _createLadder() {
    const stepLadder = new THREE.Group();
    stepLadder.name = 'stepLadder';

    // 立柱
    const stepLadderGeometry = new THREE.BoxGeometry(0.1, this.stackerHeight, 0.1);
    const stepLadderMaterial = new THREE.MeshPhongMaterial({
      color: 0xFFFF00,
    });

    const leftPillar = new THREE.Mesh(stepLadderGeometry, stepLadderMaterial);
    const rightPillar = leftPillar.clone();
    leftPillar.position.set(-2.5, this.stackerHeight / 2, 0.8);
    rightPillar.position.set(-2.5, this.stackerHeight / 2, -0.8);

    // 横档
    const stepGeometry = new THREE.BoxGeometry(0.1, 0.1, 1.6);
    const stepInterval = this.stackerHeight / 10;
    for (let i = 0; i < this.stackerHeight + 1; i++) {
      const step = new THREE.Mesh(stepGeometry, stepLadderMaterial);
      step.position.set(-2.5, i - 0.02 * stepInterval, 0);
      stepLadder.add(step);
    }

    stepLadder.add(leftPillar, rightPillar);
    return stepLadder;
  }

  // 更新天轨高度
  _updateoverheadRailHeight() {
    // 更新导轨高度
    this.railSystem.children.forEach(child => {
      if (child.name === 'main_rail') {
        child.position.y = this.stackerHeight;
      }
    })
  }

  // 更新导轨长度
  _updateRail() {
    this.railSystem.children.forEach(rail => {
      // rail.geometry.dispose(); //释放旧几何体
      rail.geometry = new THREE.BoxGeometry(this.params.railLength, 0.1, 0.1);
    })
  }

  // 更新堆垛机数量
  _updateStackerNum() {
    const rootgroup = new THREE.Group();
    const machineGroup = new THREE.Group();
    const rotationGroup = new THREE.Group();

    // 复制初始结构
    const foundation = this.parts.foundation.clone(true);
    const topmostPart = this.parts.topmostPart.clone(true);
    const columns = this.parts.columns.clone(true);
    const platforms = this.parts.platforms.clone(true);
    const safetyBarriers = this.parts.safetyBarriers.clone(true);
    const railSystem = this.railSystem.clone(true);

    machineGroup.add(foundation, topmostPart, columns, platforms, safetyBarriers);
    rotationGroup.add(machineGroup);
    rootgroup.add(rotationGroup)
    rootgroup.add(railSystem)
    return rootgroup;
  }

  // 运行动画
  animate() {
    // 示例自动动画：升降循环
    this.params.liftHeight += this.params.speed;
    if (this.params.liftHeight > 8 || this.params.liftHeight < 0) {
      this.params.speed *= -1;
    }
    this.update();
  }

  // destroy() {
  //   this.group.traverse(child => {
  //     if (child.isMesh) {
  //       child.geometry?.dispose(
  //         child.material?.dispose()
  //       )
  //     }
  //   })
  //   this.group.removeFromParent
  // }

  // 新增旋转动画方法
  rotateTo(targetAngle, duration = 1000) {
    return new Promise((resolve) => {
      const startAngle = this.params.rotation;
      const startTime = Date.now();

      const animate = () => {
        const progress = (Date.now() - startTime) / duration;
        if (progress < 1) {
          this.params.rotation = startAngle +
            (targetAngle - startAngle) * Math.sin(progress * Math.PI / 2);
          requestAnimationFrame(animate);
        } else {
          this.params.rotation = targetAngle;
          resolve();
        }
      };

      animate();
    });
  }

  // 修改销毁方法
  destroy() {
    this.rootGroup.traverse(child => {
      if (child.isMesh) {
        child.geometry?.dispose();
        child.material?.dispose();
      }
    });
    this.scene.remove(this.rootGroup);
  }

  // 安全释放组资源
  _disposeGroup(group) {
    group.traverse(child => {
      if (child.isMesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    })
  }

  getDevicePosition(index) {
    return this.devices[index].position;
  }

}