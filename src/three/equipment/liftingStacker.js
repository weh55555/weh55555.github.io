// 提升式堆垛机代码
import * as THREE from 'three';
import { BaseEquipment } from '../equipment/baseEquipment'
import gsap from 'gsap';
import { registerGhostBox, unregisterGhostBox } from '../manger/containerManager';

export default class StackerMachine extends BaseEquipment {
    constructor(scene, config = {}) {
        const fullConfig = {
            equipmentType: "ASRS",
            ...config
        }
        super(fullConfig);

        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.stackerGroup = new THREE.Group();// 堆垛机容器
        this.railGroup = new THREE.Group();//导轨容器
        this.parts = {};               // 部件集合
        this._currentBox = null;
        this._ghostBox = null; // 用于阻挡检测的幽灵箱子

        this._tempVector = new THREE.Vector3();
        this._tempQuaternion = new THREE.Quaternion();
        this._tempScale = new THREE.Vector3();

        this.stackerHeight = 40;// 堆垛机初始高度
        this.stackerAngle = 0;// 堆垛机在y轴的角度
        this.railLength = 80;// 导轨长度
        this.railRadium = 0.1;// 导轨半径
        this.forkExtensionLength = 0;// 货叉伸缩长度
        this.platformLiftHeight = 0;// 载货台深降高度
        this.platformLength = 5;// 载货台长度
        this.platformWidth = 4;// 载货台宽度
        this.platformHeight = 0.2;// 载货台高度
        this.carrierRailLength = 0.5;// 载货台导轨长度
        this.carrierRailHeight = 4;// 载货台导轨高度
        this.carrierRailWidth = 3;// 载货台导轨宽度
        this.foundationLength = this.platformLength;// 底座长度
        this.foundationWidth = 2;// 底座宽度
        this.foundationHeight = this.railRadium * 2;// 底座高度(导轨半径*2)
        this.columnLength = 1;// 立柱长度
        this.columnHeight = this.stackerHeight + this.foundationHeight;// 立柱高度
        this.columnWidth = 2;// 立柱宽度
        this.forkLength = 1.0;// 货叉长度
        this.forkHeight = 0.2;// 货叉高度
        this.forkWidth = this.platformWidth - 0.2;// 货叉宽度
        this.safetyFoundationLength = 6;// 安全护栏底座长度
        this.safetyFoundationHeight = this.foundationHeight;// 安全护栏底座高度
        this.safetyFoundationWidth = 4;// 安全护栏底座宽度
        this.stepLadderLength = this.railRadium * 2;// 安全护栏梯子立柱长度
        this.safetyRoomheight = 10;

        this.stepLadderHeight = this.stackerHeight - this.safetyRoomheight;// 安全护栏梯子立柱高度
        this.stepLadderWidth = this.railRadium * 2;// 安全护栏梯子立柱宽度
        this.stepWidth = this.columnWidth;// 梯子横挡宽度
        this.stepLength = 0.2;// 梯子横档长度
        this.stepHeight = 0.2;// 梯子横档高度
        this.westernWallHeight = this.safetyRoomheight;
        this.westernWallLength = 3;
        this.westernWallWidth = this.safetyFoundationWidth;

        this.cabinerDoorHeight = 9;// 电柜门高度
        this.cabinerDoorLength = 0.2;// 电柜门长度
        this.cabinerDoorWidth = 1.6;// 电柜门宽度
        this.cabinerDoorHandleHeight = 0.2;// 电柜门把手高度
        this.cabinerDoorHandleLength = 0.2;// 电柜门把手长度
        this.cabinerDoorHandleWidth = 1.0;// 电柜门把手宽度


        this.preStackerHeight = this.stackerHeight;// 检测堆垛机高度变化
        this.preRailLength = this.railLength;// 检测导轨长度变化
        this.preRailRadium = this.railRadium;// 检测导轨半径变化
        this.preForkExtensionLength = this.forkExtensionLength;// 检测货叉伸缩长度变化
        this.prePlatformLength = this.platformLength;// 检测载货台长度变化
        this.prePlatformWidth = this.platformWidth;// 检测载货台宽度变化
        this.preStackerAngle = this.stackerAngle;// 用于检测堆垛机整体在Y轴角度的变化
        
        // 堆垛机物理参数
        this.physicalParams = {
            MAX_LIFT_SPEED: 2.0,        // 最大升降速度 (m/s)
            MAX_ARM_SPEED: 1.5,         // 最大伸叉速度 (m/s)
            MAX_MOVE_SPEED: 3.0,        // 最大移动速度 (m/s)
            ACCELERATION: 0.5,          // 加速度 (m/s²)
            DECCELERATION: 0.8,         // 减速度 (m/s²)
            SMOOTHING_FACTOR: 0.2       // 平滑因子，用于状态过滤
        };
        
        // 状态历史记录，用于平滑插值
        this.statusHistory = {
            liftHeight: [],
            armPosition: [],
            stackerPosition: [],
            forkExtensionLength: [],
            platformLiftHeight: []
        };
        
        // 最大历史记录长度
        this.MAX_HISTORY_LENGTH = 3;
        
        // 当前动画
        this.currentAnimation = null;
        
        // 实时模式标志
        this.isRealTimeMode = false;
        
        // 实时状态
        this.realTimeStatus = {
            liftHeight: 0,
            armPosition: 0,
            stackerPosition: 0,
            forkExtensionLength: 0,
            platformLiftHeight: 0,
            status: 'idle',
            currentAction: null,  // 当前正在执行的动作
            targetAction: null,   // 目标动作
            actionParams: {}      // 动作参数
        };
        
        // 动作序列映射表：当前动作 -> 后续动作序列
        this.actionSequenceMap = {
            'move': ['lift_down', 'extend', 'lift_up', 'retract'],
            'lift_down': ['extend', 'lift_up', 'retract'],
            'extend': ['lift_up', 'retract'],
            'lift_up': ['retract'],
            'retract': []
        };
        
        // 动作与方法映射表
        this.actionMethodMap = {
            'move': this.gsapMoveTo,
            'lift_down': this.gsapLiftPlatform,
            'lift_up': this.gsapLiftPlatform,
            'extend': this.gsapExtendFork,
            'retract': this.gsapExtendFork
        };

        // 预定义共享几何体
        this.shareGeometies = {
            foundation: new THREE.BoxGeometry(this.foundationLength, this.foundationHeight, this.foundationWidth),// 底座
            column: new THREE.BoxGeometry(this.columnLength, this.columnHeight, this.columnWidth),// 立柱
            platform: new THREE.BoxGeometry(this.platformLength, this.platformHeight, this.platformWidth),// 升降台
            carrierRail: new THREE.BoxGeometry(this.carrierRailLength, this.carrierRailHeight, this.carrierRailWidth),// 载货台导轨
            fork: new THREE.BoxGeometry(this.forkLength, this.forkHeight, this.forkWidth),// 货叉
            safetyFoundation: new THREE.BoxGeometry(this.safetyFoundationLength, this.safetyFoundationHeight, this.safetyFoundationWidth),// 安全护栏
            stepLadder: new THREE.BoxGeometry(this.stepLadderLength, this.stepLadderHeight, this.stepLadderWidth),// 梯子两侧立柱
            step: new THREE.BoxGeometry(this.stepLength, this.stepHeight, this.stepWidth),// 梯子横挡
            rail: new THREE.CylinderGeometry(this.railRadium, this.railRadium, this.railLength),// 导轨
        };

        // 预定义共享材质
        this.shareMaterials = {
            // 底座
            foundation: new THREE.MeshPhongMaterial({
                color: 0xFFA500,
                specular: 0xffffff,
            }),
            // 升降台
            platform: new THREE.MeshPhongMaterial({
                color: 0xE6E8FA,
                specular: 0xffffff,
            }),
            // 货叉
            fork: new THREE.MeshPhongMaterial({
                color: 0x5E5E5E,
                specular: 0xffffff,
            }),
            // 导轨
            rail: new THREE.MeshPhongMaterial({
                color: 0x8b8682,
                specular: 0xffffff,
            })
        };

        this._initStructure();
    }

    // 初始化结构
    _initStructure() {
        //==========  导 轨 ==========
        this.parts.rails = new THREE.Group();
        const overheadRail = this._createRail();// 天轨
        const floorRail = overheadRail.clone();// 地轨
        overheadRail.position.y = this.stackerHeight;
        this.parts.rails.add(overheadRail, floorRail);

        //==========  框 架 ==========
        this.parts.framework = new THREE.Group();
        const foundation = this._createFoundation(0);// 底座
        const topmostPart = this._createFoundation(this.stackerHeight);// 顶部
        const columnLeft = this._createColumn((this.foundationLength + this.columnLength) / 2);// 左立柱
        const columnRight = this._createColumn(-(this.foundationLength + this.columnLength) / 2);// 右立柱
        this.parts.framework.add(foundation, topmostPart, columnLeft, columnRight);

        //==========  载货台 ==========
        this.parts.platforms = new THREE.Group();
        const platform = this._createPlatform(); // 载货台
        const CarrierRailLeft = this._createCarrierRail(-this.platformLength / 2); // 升降台导轨
        const CarrierRailRight = this._createCarrierRail(this.platformLength / 2); // 升降台导轨
        const forkGuideRail01 = this._createFork(-this.platformWidth / 4, this.platformHeight - this.forkHeight / 2 + 0.01);// 货叉导轨
        const forkGuideRail02 = this._createFork(this.platformWidth / 4, this.platformHeight - this.forkHeight / 2 + 0.01);// 货叉导轨
        this.parts.forks = new THREE.Group(); // 货叉组合
        const fork01 = this._createFork(-this.platformWidth / 4, this.platformHeight + this.forkHeight);// 左货叉(上层)
        const fork02 = this._createFork(this.platformWidth / 4, this.platformHeight + this.forkHeight);// 右货叉（上层）
        const fork03 = this._createFork(-this.platformWidth / 4, this.platformHeight + this.forkHeight / 2);// 左货叉（下层）
        const fork04 = this._createFork(this.platformWidth / 4, this.platformHeight + this.forkHeight / 2);// 右货叉（下层）
        this.parts.forks.add(fork01, fork02, fork03, fork04);
        this.parts.platforms.add(platform, CarrierRailLeft, CarrierRailRight, forkGuideRail01, forkGuideRail02, this.parts.forks);

        // ========== 安全护栏 ==========
        this.parts.safetyBarriers = new THREE.Group();
        const safetyFoundation = this._createSafetyFoundation();// 安全护栏底座
        const stepLadderLeft = this._createStepLadder(this.stepLadderHeight, (this.platformLength + this.columnWidth) / 2 + this.stepLadderLength * 2, this.stepLadderHeight / 2 + this.safetyRoomheight, this.columnWidth / 2);
        const stepLadderRight = this._createStepLadder(this.stepLadderHeight, (this.platformLength + this.columnWidth) / 2 + this.stepLadderLength * 2, this.stepLadderHeight / 2 + this.safetyRoomheight, -this.columnWidth / 2);
        // 梯子横档
        const step = this._createStep((this.platformLength + this.columnWidth) / 2 + this.stepLadderLength * 2);
        for (let i = this.safetyRoomheight + 1; i < this.stackerHeight; i++) {
            const steps = step.clone();
            steps.position.y = i - this.stepHeight / 2;
            this.parts.safetyBarriers.add(steps);
        }
        this.parts.safetyBarriers.add(safetyFoundation, stepLadderLeft, stepLadderRight);

        // ========= 电柜 =========
        this.parts.safetyRoom = new THREE.Group();
        const safetyWesternWall = this._createSafetyWesternWall();//电柜主体
        const cabinerDoorLeft = this._createCabinerDoor(this.foundationLength / 2 + this.columnLength + this.westernWallLength, this.cabinerDoorHeight / 2 + 0.4, this.cabinerDoorWidth / 2 + 0.025);// 电柜门
        const cabinerDoorRight = this._createCabinerDoor(this.foundationLength / 2 + this.columnLength + this.westernWallLength, this.cabinerDoorHeight / 2 + 0.4, -this.cabinerDoorWidth / 2 - 0.025);// 电柜门
        const handleX = this.foundationLength / 2 + this.columnLength + this.westernWallLength + this.cabinerDoorLength / 2;
        const handleY = this.cabinerDoorHeight / 2 + 0.4;
        const handleZ = this.cabinerDoorHandleWidth / 2 + 0.05;
        const cabinDoorHandleLeft = this._createCabinerDoorHandle(handleX, handleY, handleZ);
        const cabinDoorHandleRight = this._createCabinerDoorHandle(handleX, handleY, -handleZ);
        this.parts.safetyRoom.add(safetyWesternWall, cabinerDoorLeft, cabinerDoorRight, cabinDoorHandleLeft, cabinDoorHandleRight);

        // ========= 指示灯 =========
        this.parts.light = new THREE.Group();
        const indicatorLight = this._createLight(this.platformLength / 2 + this.westernWallLength + this.columnLength - 0.3, this.westernWallHeight + 0.3, this.westernWallWidth / 2 - 0.4);
        this.parts.indicatorLight = indicatorLight;// 保存引用

        // 创建真实光源
        const light = new THREE.PointLight(0xf6f9fc, 0);
        light.position.copy(indicatorLight.position);
        this.parts.indicatorPointLight = light;
        this.parts.light.add(indicatorLight, light);

        //========== 组 装 ==========
        this.stackerGroup.add(
            this.parts.framework, // 框架
            this.parts.platforms, // 载货台
            this.parts.safetyBarriers, // 安全护栏
            this.parts.safetyRoom,// 安全间
            this.parts.light,// 指示灯
        );
        this.railGroup.add(this.parts.rails);

        this.group.add(
            this.stackerGroup, // 堆垛机组合
            this.railGroup, // 导轨组合
        );

        this.group.rotation.y = Math.PI * (this.stackerAngle / 180); // 设置旋转角度

        this.group.userData.stackerHeight = this.stackerHeight;
        this.group.userData.railLength = this.railLength;
        this.group.userData.railRadium = this.railRadium;
        this.group.userData.forkExtensionLength = this.forkExtensionLength;
        this.group.userData.platformLength = this.platformLength;
        this.group.userData.platformWidth = this.platformWidth;
        this.group.userData.stackerAngle = this.stackerAngle;
        this.group.name = "liftingStacker"

        this.scene.add(this.group);
    }

    updateParameters(params) {
        // 1. 更新根属性（根据你的 JSON 结构）
        if (params.stackerHeight !== undefined) {
            this.stackerHeight = params.stackerHeight;
            this.columnHeight = this.stackerHeight + this.foundationHeight;
            this.stepLadderHeight = this.stackerHeight - this.safetyRoomheight;
        }
        if (params.railLength !== undefined) this.railLength = params.railLength;
        if (params.railRadium !== undefined) this.railRadium = params.railRadium;
        if (params.forkExtensionLength !== undefined) this.forkExtensionLength = params.forkExtensionLength;
        if (params.platformLength !== undefined) {
            this.platformLength = params.platformLength;
            this.foundationLength = this.platformLength;
        }
        if (params.platformWidth !== undefined) this.platformWidth = params.platformWidth;
        if (params.stackerAngle !== undefined) this.stackerAngle = params.stackerAngle;

        // 触发结构重建
        this._updateAllStructure();

        // 更新预存值，避免重复更新
        this.preStackerHeight = this.stackerHeight;// 检测堆垛机高度变化
        this.preRailLength = this.railLength;// 检测导轨长度变化
        this.preRailRadium = this.railRadium;// 检测导轨半径变化
        this.preForkExtensionLength = this.forkExtensionLength;// 检测货叉伸缩长度变化
        this.prePlatformLength = this.platformLength;// 检测载货台长度变化
        this.prePlatformWidth = this.platformWidth;// 检测载货台宽度变化
        this.preStackerAngle = this.stackerAngle;// 用于检测堆垛机整体在Y轴角度的变化
    }

    // 全结构更新方法
    _updateAllStructure() {
        // 移除所有旧组件
        this._removeAllComponents();

        // 重新初始化结构
        this._initStructure();
    }

    // 修改方法
    update() {
        // 检测堆垛机高度变化
        if (this.stackerHeight !== this.preStackerHeight) {
            this.columnHeight = this.stackerHeight + this.foundationHeight;
            this.stepLadderHeight = this.stackerHeight - this.safetyRoomheight;
            this._updateAllStructure();
            // this._updateConveyorLength();
            this.preStackerHeight = this.stackerHeight;
        }
        // 检测堆垛机导轨长度变化
        if (this.railLength !== this.preRailLength) {
            this._updateAllStructure();
            this.preRailLength = this.railLength
        }
        // 检测堆垛机载货台长度变化
        if (this.platformLength !== this.prePlatformLength) {
            this.foundationLength = this.platformLength;
            this._updateAllStructure();
            this.prePlatformLength = this.platformLength;
        }
        // 检测堆垛机角度变化
        if (this.stackerAngle !== this.preStackerAngle) {
            this._updateAllStructure();
            this.preStackerAngle = this.stackerAngle;
        }
    }

    // 移除全部组件
    _removeAllComponents() {
        this.group.remove(this.stackerGroup);// 堆垛机组合
        this.group.remove(this.railGroup);// 导轨组合
        this.stackerGroup.remove(this.parts.framework);// 框架
        this.stackerGroup.remove(this.parts.platforms);// 载货台
        this.stackerGroup.remove(this.parts.safetyBarriers);// 安全护栏
        this.stackerGroup.remove(this.parts.safetyRoom);//安全间
        this.stackerGroup.remove(this.parts.light);//指示灯
        this.railGroup.remove(this.parts.rails);// 导轨
        this._disposeGroup(this.group);
        this._disposeGroup(this.stackerGroup);
        this._disposeGroup(this.railGroup);
    }

    // 安全释放组资源
    _disposeGroup(group) {
        group.traverse(child => {
            if (child.isMesh) {
                child.geometry.dispose();
                child.material.dispose();
            }
        });
    }

    // 创建导轨
    _createRail() {
        const geometry = new THREE.CylinderGeometry(this.railRadium, this.railRadium, this.railLength);
        const rail = new THREE.Mesh(geometry, this.shareMaterials.rail);
        rail.rotation.z = Math.PI / 2;
        return rail;
    }

    // 创建底座
    _createFoundation(y) {
        const geometry = new THREE.BoxGeometry(this.foundationLength, this.foundationHeight, this.foundationWidth)
        const foundation = new THREE.Mesh(geometry, this.shareMaterials.foundation);
        foundation.position.set(0, y, 0)
        return foundation;
    }

    // 创建立柱
    _createColumn(x) {
        const geometry = new THREE.BoxGeometry(this.columnLength, this.columnHeight, this.columnWidth);// 底座
        const column = new THREE.Mesh(geometry, this.shareMaterials.foundation);
        column.position.set(x, this.stackerHeight / 2, 0);
        return column;
    }

    // 创建载货台
    _createPlatform() {
        const geometry = new THREE.BoxGeometry(this.platformLength, this.platformHeight, this.platformWidth)
        const platform = new THREE.Mesh(geometry, this.shareMaterials.platform);
        platform.position.set(0, this.platformHeight / 2, 0);
        return platform;
    }

    // 创建升降台导轨
    _createCarrierRail(x) {
        const carrierRail = new THREE.Mesh(this.shareGeometies.carrierRail, this.shareMaterials.platform);
        carrierRail.position.set(x, this.carrierRailHeight / 2, 0);
        return carrierRail;
    }

    // 创建货叉
    _createFork(x, y) {
        const fork = new THREE.Mesh(this.shareGeometies.fork, this.shareMaterials.fork);
        fork.position.set(x, y, 0);
        return fork;
    }

    // 创建安全护栏底座
    _createSafetyFoundation() {
        const safetyFoundation = new THREE.Mesh(this.shareGeometies.safetyFoundation, this.shareMaterials.foundation);
        safetyFoundation.position.set((this.platformLength + this.safetyFoundationLength) / 2, 0, 0);
        return safetyFoundation;
    }

    // 创建梯子立柱
    _createStepLadder(height, x, y, z) {
        const geometry = new THREE.BoxGeometry(this.stepLadderLength, height, this.stepLadderWidth)
        const stepLadder = new THREE.Mesh(geometry, this.shareMaterials.platform);
        stepLadder.position.set(x, y, z);
        return stepLadder;
    }

    // 创建单个梯子横梯
    _createStep(x) {
        const step = new THREE.Mesh(this.shareGeometies.step, this.shareMaterials.platform);
        step.position.set(x, 0, 0)
        return step;
    }

    // 创建安全间西墙
    _createSafetyWesternWall() {
        const geometry = new THREE.BoxGeometry(this.westernWallLength, this.westernWallHeight, this.westernWallWidth)
        const safetyWesternWall = new THREE.Mesh(geometry, this.shareMaterials.platform);
        safetyWesternWall.position.set((this.platformLength + this.westernWallLength) / 2 + this.columnLength, this.westernWallHeight / 2 + this.safetyFoundationHeight / 2, 0);
        return safetyWesternWall;
    }

    // 创建电柜门
    _createCabinerDoor(x, y, z) {
        const geometry = new THREE.BoxGeometry(this.cabinerDoorLength, this.cabinerDoorHeight, this.cabinerDoorWidth);
        const cabinerDoor = new THREE.Mesh(geometry, this.shareMaterials.platform);
        cabinerDoor.position.set(x, y, z);
        return cabinerDoor;
    }

    // 创建电柜门把手
    _createCabinerDoorHandle(x, y, z) {
        const geometry = new THREE.BoxGeometry(this.cabinerDoorHandleLength, this.cabinerDoorHandleHeight, this.cabinerDoorHandleWidth);
        const cabinerDoor = new THREE.Mesh(geometry, this.shareMaterials.rail);
        cabinerDoor.position.set(x, y, z);
        return cabinerDoor;
    }

    // 创建指示灯
    _createLight(x, y, z) {
        const geometry = new THREE.SphereGeometry(0.3, 32, 32);
        const material = new THREE.MeshStandardMaterial({
            color: 0xf6f9fc,
            // transparent: true,
            // opacity: 1, // 激活时亮，否则暗
            emissive: 0xf6f9fc,// 自发光颜色
            emissiveIntensity: 0.2,// 自发光强度的乘数
            metalness: 0.0,     // 非金属
            roughness: 0.5,     // 粗糙度，从0到1逐渐增加粗糙度
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);
        return mesh;
    }

    // 设置指示灯状态
    setIndicatorLight(color1, color2, mode = 'static') {
        if (!this.parts.indicatorLight) {
            console.warn("指示灯未初始化")
            return;
        }

        const mesh = this.parts.indicatorLight;
        const material = mesh.material;

        const lightMesh = this.parts.indicatorPointLight;
        const LightMaterial = lightMesh.material;

        // 停止之前的动画
        if (this.indicatorAnimationId) {
            cancelAnimationFrame(this._indicatorAnimationId);
            this.indicatorAnimationId = null;
        }

        // 设置颜色
        material.color.set(color1);
        material.emissive.set(color1);

        // 根据模式设置行为
        if (mode === 'static') {
            material.emissiveIntensity = 1;// 常亮
            lightMesh.color.set(color1);
            lightMesh.intensity = 2;
        } else if (mode === 'blink') {
            this._startBlinkAnimation(material, lightMesh, color1, color2);
        }
    }

    // 闪烁动画：0.5秒亮，0.5秒灭，循环
    _startBlinkAnimation(material, lightMesh, color1, color2) {
        // const blinkInterval = 500; // 闪烁间隔（毫秒）
        // let lastToggle = performance.now();
        // let isVisible = true;

        // const animate = (currentTime) => {
        //     if (currentTime - lastToggle >= blinkInterval) {
        //         isVisible = !isVisible;
        //         material.color.set(isVisible ? color1 : color2);
        //         lightMesh.color.set(isVisible ? color1 : color2);
        //         lastToggle = currentTime;
        //     }
        //     this._indicatorAnimationId = requestAnimationFrame(animate);
        // };

        // this._indicatorAnimationId = requestAnimationFrame(animate);
        let isVisible = true;

        const toggle = () => {
            isVisible = !isVisible;
            material.color.set(isVisible ? color1 : color2);
            lightMesh.color.set(isVisible ? color1 : color2);
            lightMesh.intensity = 1;
        };

        // 立即执行一次
        toggle();

        // 每800ms切换
        this._blinkIntervalId = setInterval(toggle, 800);
    }

    // 清理指示灯闪烁函数
    _stopBlinkAnimation() {
        if (this._blinkIntervalId) {
            clearInterval(this._blinkIntervalId);
            this._blinkIntervalId = null;
        }
    }

    // ========== GSAP 动画接口 ==========

    // 获取堆垛机当前位置（用于 GSAP 控制）
    get positionX() {
        return this.stackerGroup.position.x;
    }

    // 设置堆垛机位置（GSAP 会调用 setter）
    set positionX(value) {
        this.stackerGroup.position.x = value;
    }

    // 获取当前货叉伸缩长度
    get forkExtension() {
        return this.forkExtensionLength;
    }

    // 设置货叉伸缩（GSAP 调用）
    set forkExtension(value) {
        // 限制伸缩范围（可选）
        const maxExtension = 10; // 最大伸出 2 米
        const minExtension = -10;
        this.forkExtensionLength = Math.max(minExtension, Math.min(maxExtension, value));

        const forkLeft = this.parts.forks?.children[0];
        const forkRight = this.parts.forks?.children[1];
        const forkLeft02 = this.parts.forks?.children[2];
        const forkRight02 = this.parts.forks?.children[3];

        if (forkLeft && forkRight) {
            // 假设货叉默认位于载货台中心，伸出时整体向前（Z轴正向）移动
            const offset = this.forkExtensionLength;

            forkLeft.position.z = offset / 1.75; // 左叉随伸缩偏移
            forkRight.position.z = offset / 1.75; // 右叉随伸缩偏移

            forkLeft02.position.z = offset / 4; // 左叉随伸缩偏移
            forkRight02.position.z = offset / 4; // 右叉随伸缩偏移
        }

        // 可选：触发回调或更新状态
        if (this.onForkMove) this.onForkMove(this.forkExtensionLength);
    }

    // 获取当前升降台高度
    get platformHeightPos() {
        return this.parts.platforms.position.y;
    }

    // 设置升降台高度
    set platformHeightPos(value) {
        this.parts.platforms.position.y = value;
        this.platformLiftHeight = value; // 同步内部状态
    }

    // 可选：回调函数（用于指示灯、音效等）
    _onMoving() {
        this.setIndicatorLight(0x00ff00, 0x00ff00, 'static'); // 移动时绿色
    }

    _onMoveComplete() {
        this.setIndicatorLight(0xf6f9fc, 0xf6f9fc, 'static'); // 恢复蓝色
    }

    _onForkMoving() {
        this.setIndicatorLight(0x00ff00, 0x00ff00, 'static'); // 伸缩时黄色
    }

    _onForkComplete() {
        this.setIndicatorLight(0xf6f9fc, 0xf6f9fc, 'static');
    }

    _onLifting() {
        this.setIndicatorLight(0x00ff00, 0x00ff00, 'static'); // 升降时橙色
    }

    _onLiftComplete() {
        this.setIndicatorLight(0xf6f9fc, 0xf6f9fc, 'static');
    }

    attachBox(box) {
        if (!box || !this.parts.platforms) {
            console.warn("无法吸附:周转箱或载货台不存在");
            return;
        }

        // 获取当前正在“承载”的货叉（比如左叉或右叉，或者创建一个虚拟承载点）
        const carrierFork = this.parts.forks.children[0]; // 假设左叉是主承载叉

        // 保存原始世界变换(位置 + 旋转 + 缩放)
        box.updateMatrixWorld();
        const worldMatrix = box.matrixWorld.clone();

        // 保存原始父级和旋转状态
        box.userData.originalParent = box.parent;
        box.userData.originalQuaternion = box.quaternion.clone();

        // 从原父级移除
        if (box.parent) {
            box.parent.remove(box);
        }

        // 添加到载货台组  ——自动跟随升降/移动
        carrierFork.add(box);

        // 将之前的世界变换转换为当前父对象（货叉）下的局部变换
        carrierFork.updateMatrixWorld();
        const invParentMatrix = new THREE.Matrix4().copy(carrierFork.matrixWorld).invert();
        box.matrix.copy(invParentMatrix.multiply(worldMatrix));
        box.matrix.decompose(box.position, box.quaternion, box.scale);

        // 可选：微调相对位置，让箱子位于货叉中央
        box.position.set(this.platformWidth / 4, this.forkHeight + 0.3, 0);

        this._currentBox = box;
        
        // 更新跟随对象引用，确保相机继续跟随容器
        if (typeof window !== 'undefined' && window.utils) {
            const utils = window.utils;
            if (utils.currentViewMode === 'follow' && utils.followingObject === box) {
                // 容器仍然是跟随对象，不需要重新设置
                const containerId = box.containerId || box.equipmentId || '未知';
                console.log(`堆垛机吸附容器${containerId}，相机继续跟随`);
            }
        }
        
        // 通知全局跟随系统容器被吸附
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('box-attached', { 
                detail: { box: box, stacker: this } 
            }));
        }

        return box;
    }

    // 创建幽灵箱子用于碰撞检测阻挡
    createGhostBox(originalBox) {
        if (this._ghostBox) {
            this.removeGhostBox();
        }

        // 获取原始箱子的世界位置
        let targetObject = originalBox;
        if (originalBox.group) {
            targetObject = originalBox.group;
        }
        targetObject.updateMatrixWorld();
        const worldPos = new THREE.Vector3();
        targetObject.getWorldPosition(worldPos);

        const worldQuat = new THREE.Quaternion();
        targetObject.getWorldQuaternion(worldQuat);

        // 创建幽灵箱子（克隆几何体和材质）
        const ghostGroup = new THREE.Group();
        ghostGroup.userData = {
            containerId: originalBox.containerId,
            isGhost: true,
            originalBoxUuid: originalBox.group ? originalBox.group.uuid : originalBox.uuid
        };

        // 克隆箱子部件
        let hasClonedParts = false;
        if (originalBox.parts && Object.keys(originalBox.parts).length > 0) {
            for (const [key, part] of Object.entries(originalBox.parts)) {
                if (part.clone) {
                    const clonedPart = part.clone();
                    // 确保克隆对象完全不可见
                    clonedPart.visible = false;
                    if (clonedPart.material) {
                        clonedPart.material = clonedPart.material.clone();
                        clonedPart.material.opacity = 0;
                        clonedPart.material.transparent = true;
                        clonedPart.material.visible = false;
                    }
                    ghostGroup.add(clonedPart);
                    hasClonedParts = true;
                }
            }
        } else if (originalBox.group) {
            // 如果是 carton 结构，克隆 group 的子对象
            originalBox.group.children.forEach(child => {
                if (child.clone) {
                    const clonedChild = child.clone();
                    // 确保克隆对象完全不可见
                    clonedChild.visible = false;
                    if (clonedChild.material) {
                        clonedChild.material = clonedChild.material.clone();
                        clonedChild.material.opacity = 0;
                        clonedChild.material.transparent = true;
                        clonedChild.material.visible = false;
                    }
                    ghostGroup.add(clonedChild);
                    hasClonedParts = true;
                }
            });
        } else if (originalBox.clone) {
            // 直接克隆原始对象
            const clonedBox = originalBox.clone();
            // 确保克隆对象完全不可见
            clonedBox.visible = false;
            if (clonedBox.material) {
                clonedBox.material = clonedBox.material.clone();
                clonedBox.material.opacity = 0;
                clonedBox.material.transparent = true;
                clonedBox.material.visible = false;
            }
            ghostGroup.add(clonedBox);
            hasClonedParts = true;
        }

        // 如果没有克隆到任何部件，创建一个简单的立方体作为幽灵箱子
        if (!hasClonedParts) {
            const geometry = new THREE.BoxGeometry(1, 1, 1);
            const material = new THREE.MeshBasicMaterial({ color: 0xff0000, opacity: 0, transparent: true, visible: false });
            const cube = new THREE.Mesh(geometry, material);
            cube.visible = false;
            ghostGroup.add(cube);
        }

        // 设置位置和旋转
        ghostGroup.position.copy(worldPos);
        ghostGroup.quaternion.copy(worldQuat);

        // 添加到场景中
        this.scene.add(ghostGroup);

        this._ghostBox = ghostGroup;
        registerGhostBox(this.equipmentId, ghostGroup);
    }

    // 移除幽灵箱子
    removeGhostBox() {
        if (this._ghostBox) {
            unregisterGhostBox(this.equipmentId);
            if (this._ghostBox.parent) {
                this._ghostBox.parent.remove(this._ghostBox);
            }
            this._ghostBox = null;
        }
    }

    releaseBox(targetWorldPosition = null) {
        if (!this._currentBox) {
            console.warn("没有吸附的周转箱");
            return;
        }

        const box = this._currentBox;

        let finalWorldPos;
        if (targetWorldPosition) {
            // 使用指定的目标位置，并将Y轴坐标提高0.2
            finalWorldPos = targetWorldPosition.clone();
            finalWorldPos.y += 0.2;
        } else {
            // 默认：使用当前世界位置，并将Y轴坐标提高0.2
            box.updateMatrixWorld();
            finalWorldPos = new THREE.Vector3().setFromMatrixPosition(box.matrixWorld);
            finalWorldPos.y += 0.2;
        }

        // 从实际父对象（左货叉）中移除箱子
        if (box.parent) {
            box.parent.remove(box);
        }

        // 添加到场景（或原始父级）
        const newParent = box.userData.originalParent || this.scene;
        newParent.add(box);

        // 设置为世界坐标（转换为 newParent 的局部坐标）
        box.position.copy(finalWorldPos);
        if (newParent !== this.scene) {
            newParent.worldToLocal(box.position);
        }

        // 恢复原始旋转状态，如果有保存的话
        if (box.userData.originalQuaternion) {
            box.quaternion.copy(box.userData.originalQuaternion);
        } else {
            // 如果没有保存旋转状态，保持默认行为
            box.quaternion.identity();
        }

        // 保持缩放不变
        box.scale.set(1, 1, 1);

        this._currentBox = null;
        delete box.userData.originalParent;
        delete box.userData.originalQuaternion;
        
        // 通知全局跟随系统容器被释放
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('box-released', { 
                detail: { box: box, stacker: this } 
            }));
        }

        return box;
    }

    // 使用 GSAP 移动堆垛机，根据距离动态计算持续时间
    gsapMoveTo(targetX, durationFactor = 0.5, ease = "power1.inOut") {
        // 计算移动距离
        const distance = Math.abs(targetX - this.positionX);
        
        // 设置基础速度：每单位距离需要的时间（秒）
        const baseSpeed = 0.07; // 每移动1单位距离需要0.1秒（更快）
        
        // 计算实际持续时间，确保有最小和最大限制
        let actualDuration = distance * baseSpeed * durationFactor;
        actualDuration = Math.max(0.3, Math.min(actualDuration, 3)); // 限制在0.3-3秒之间
        
        return gsap.to(this, {
            positionX: targetX,
            duration: actualDuration,
            ease: ease,
            onUpdate: this._onMoving.bind(this),
            onComplete: this._onMoveComplete.bind(this)
        });
    }

    // 使用 GSAP 伸缩货叉
    gsapExtendFork(targetExtension, duration = 0.8, ease = "power1.inOut") {
        return gsap.to(this, {
            forkExtension: targetExtension,
            duration: duration,
            ease: ease,
            onUpdate: this._onForkMoving.bind(this),
            onComplete: this._onForkComplete.bind(this)
        });
    }

    // 使用 GSAP 升降载货台，根据距离动态计算持续时间
    gsapLiftPlatform(targetHeight, durationFactor = 0.5, ease = "power2.inOut") {
        // 计算升降距离
        const distance = Math.abs(targetHeight - this.platformHeightPos);
        
        // 设置基础速度：每单位距离需要的时间（秒）
        const baseSpeed = 0.12; // 每升降1单位距离需要0.12秒（更快）
        
        // 计算实际持续时间，确保有最小和最大限制
        let actualDuration = distance * baseSpeed * durationFactor;
        actualDuration = Math.max(0.3, Math.min(actualDuration, 2.5)); // 限制在0.3-2.5秒之间
        
        return gsap.to(this, {
            platformHeightPos: targetHeight,
            duration: actualDuration,
            ease: ease,
            onUpdate: this._onLifting.bind(this),
            onComplete: this._onLiftComplete.bind(this)
        });
    }

    // 将世界坐标系中的点转换为堆垛机的相对坐标系中的移动距离
    // 确保堆垛机沿着货架列的方向移动
    worldToLocal(worldX, worldZ) {
        // 创建一个完整的世界坐标点，包含x和z坐标
        const worldPoint = new THREE.Vector3(worldX, 0, worldZ || 0);

        // 获取堆垛机组在世界坐标系中的变换信息
        this.group.updateMatrixWorld(true);
        const invGroupMatrix = new THREE.Matrix4().copy(this.group.matrixWorld).invert();

        // 转换世界坐标到堆垛机的局部空间
        const localPoint = worldPoint.clone().applyMatrix4(invGroupMatrix);

        // 返回局部空间中的x坐标，这将确保堆垛机沿着其自身的x轴（对应货架列的方向）移动
        return localPoint;
    }

    // 模拟从世界坐标系中的 (worldX, worldHeight) 位置取货
    gsapPickupFrom(worldX, worldHeight, box, row = 1, worldZ = 0, baseDuration = 1) {
        const tl = gsap.timeline();

        // 计算堆垛机相对坐标系中的X位置，传入z坐标以正确处理旋转
        const localPoint = this.worldToLocal(worldX, worldZ);

        // 根据排数确定货叉位置，考虑到货叉位置设置时的缩放比例
        // 由于货叉实际位置是 offset / 1.75，需要乘以1.75来补偿
        let forkPosition = localPoint.z * 1.75; // 默认右侧货架

        // 添加一个小的偏移量确保货叉能够准确到达目标位置
        forkPosition += (row === 1 ? -0.2 : 0.2);

        // 在伸叉前创建幽灵箱子，用于阻挡后续箱子继续前进
        tl.add(() => {
            this.createGhostBox(box);
        }, 0);

        tl.add(this.gsapMoveTo(localPoint.x, baseDuration), "+=0.2");
        tl.add(this.gsapLiftPlatform(worldHeight - this.platformHeight / 2, baseDuration * 0.8), "+=0.2");
        tl.add(this.gsapExtendFork(forkPosition, baseDuration * 0.8), "+=0.2");
        tl.add(() => {
            this.attachBox(box);
        }, "+=0.2");
        tl.add(this.gsapLiftPlatform(worldHeight + 0.5, baseDuration * 0.8), "+=0.2");

        // 收缩叉子后移除幽灵箱子，后续箱子可以继续前进
        tl.add(this.gsapExtendFork(0, baseDuration * 0.8), "+=0.2");
        tl.add(() => {
            this.removeGhostBox();
        }, "-=0.2");

        return tl;
    }

    // 模拟放到世界坐标系中的 (worldX, worldHeight) 位置
    gsapPlaceTo(row, worldX, worldHeight, worldZ = 0, baseDuration = 1) {
        const tl = gsap.timeline();

        // 计算堆垛机相对坐标系中的X位置，传入z坐标以正确处理旋转
        const localPoint = this.worldToLocal(worldX, worldZ);
        
        // 根据取料位置计算货叉需要伸出的长度，考虑到货叉位置设置时的缩放比例
        // 由于货叉实际位置是 offset / 1.75，需要乘以1.75来补偿
        let forkPosition = localPoint.z * 1.75;

        // 添加一个小的偏移量确保货叉能够准确到达目标位置
        forkPosition += (row === 1 ? -0.2 : 0.2);

        tl.add(this.gsapMoveTo(localPoint.x, baseDuration), "+=0.2");
        tl.add(this.gsapLiftPlatform(worldHeight, baseDuration * 0.8), "+=0.2");
        tl.add(this.gsapExtendFork(forkPosition, baseDuration * 0.6), "+=0.2");
        tl.add(this.gsapLiftPlatform(worldHeight - 0.6, baseDuration * 0.5), "+=0.2");
        tl.add(() => {
            if (this._currentBox) {
                // 创建目标世界位置向量并传递给releaseBox方法
                const targetWorldPosition = new THREE.Vector3(worldX, worldHeight, worldZ);
                this.releaseBox(targetWorldPosition);
            }
        }, "+=0.2");
        tl.add(this.gsapExtendFork(0, baseDuration * 0.6), "+=0.2");

        return tl;
    }

    showPath(points) {
        const material = new THREE.LineBasicMaterial({ color: 0x00ff00 });
        const geometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(geometry, material);
        this.scene.add(line);
        return line; // 保存引用，以便后续移除
    }
    
    // 应用移动平均滤波，减少数据噪声
    applyMovingAverage(status) {
        // 更新历史记录
        Object.keys(status).forEach(key => {
            if (this.statusHistory[key]) {
                this.statusHistory[key].push(status[key]);
                if (this.statusHistory[key].length > this.MAX_HISTORY_LENGTH) {
                    this.statusHistory[key].shift();
                }
            }
        });
        
        // 计算移动平均值
        const filteredStatus = { ...status };
        Object.keys(this.statusHistory).forEach(key => {
            if (this.statusHistory[key].length > 1) {
                const sum = this.statusHistory[key].reduce((a, b) => a + b, 0);
                filteredStatus[key] = sum / this.statusHistory[key].length;
            }
        });
        
        return filteredStatus;
    }
    
    // 计算基于物理约束的动画持续时间
    calculatePhysicsBasedDuration(targetStatus) {
        // 计算各状态的差值
        const deltaFork = Math.abs(targetStatus.forkExtensionLength - this.forkExtensionLength);
        const deltaPlatform = Math.abs(targetStatus.platformLiftHeight - this.platformLiftHeight);
        const deltaPosition = Math.abs(targetStatus.stackerPosition - this.stackerGroup.position.x);
        
        // 根据物理参数计算所需时间
        const forkTime = deltaFork / this.physicalParams.MAX_ARM_SPEED;
        const platformTime = deltaPlatform / this.physicalParams.MAX_LIFT_SPEED;
        const positionTime = deltaPosition / this.physicalParams.MAX_MOVE_SPEED;
        
        // 取最大时间作为动画持续时间，确保所有动作同步完成
        return Math.max(forkTime, platformTime, positionTime, 0.3); // 最少0.3秒，避免动画过快
    }
    
    // 复用现有动画，避免频繁创建新动画
    reuseOrCreateAnimation(targetParams, duration) {
        // 如果当前有动画正在运行，更新其目标值
        if (this.currentAnimation) {
            // 更新现有动画的目标值
            gsap.to(this, {
                duration: duration,
                ...targetParams,
                onUpdate: () => this.update(),
                ease: "power2.out",
                overwrite: "auto"
            });
        } else {
            // 创建新动画
            const timeline = gsap.timeline();
            timeline.to(this, {
                duration: duration,
                ...targetParams,
                onUpdate: () => this.update(),
                ease: "power2.out"
            });
            this.currentAnimation = timeline;
        }
    }
    
    // 根据当前动作获取后续动作序列
    getNextActions(currentAction) {
        return this.actionSequenceMap[currentAction] || [];
    }
    
    // 动态执行后续动画
    executeNextActions(currentAction, params) {
        const nextActions = this.getNextActions(currentAction);
        const mainTimeline = gsap.timeline();
        
        // 根据后续动作序列创建动画
        nextActions.forEach((action, index) => {
            // 设置动作参数
            let actionParams = {};
            let duration = params.duration || 1;
            
            // 根据动作类型设置不同的参数
            switch (action) {
                case 'lift_down':
                    actionParams = [
                        params.targetLiftHeight - this.platformHeight / 2, // 目标高度
                        duration * 0.8, // 持续时间
                        "power2.inOut" // 缓动函数
                    ];
                    break;
                case 'extend':
                    actionParams = [
                        params.targetArmPosition, // 目标伸叉位置
                        duration * 0.8,
                        "power2.inOut"
                    ];
                    break;
                case 'lift_up':
                    actionParams = [
                        params.targetLiftHeight + 0.5, // 目标高度（升起一点）
                        duration * 0.8,
                        "power2.inOut"
                    ];
                    break;
                case 'retract':
                    actionParams = [
                        0, // 缩回货叉
                        duration * 0.8,
                        "power2.inOut"
                    ];
                    break;
            }
            
            // 添加动作到时间线
            if (this.actionMethodMap[action]) {
                mainTimeline.add(
                    this.actionMethodMap[action].call(this, ...actionParams),
                    `+=0.2`
                );
            }
        });
        
        return mainTimeline;
    }
    
    // 更新实时状态，综合使用平滑插值、状态过滤和动画复用
    updateRealTimeStatus(status, callback = null) {
        this.isRealTimeMode = true;
        
        // 应用移动平均滤波，减少噪声
        const filteredStatus = this.applyMovingAverage(status);
        
        // 更新实时状态
        this.realTimeStatus = { ...this.realTimeStatus, ...filteredStatus };
        
        // 计算物理约束下的动画持续时间
        const duration = this.calculatePhysicsBasedDuration(filteredStatus);
        
        // 复用或创建动画
        this.reuseOrCreateAnimation({
            forkExtensionLength: filteredStatus.forkExtensionLength,
            platformLiftHeight: filteredStatus.platformLiftHeight
        }, duration);
        
        // 更新堆垛机位置
        gsap.to(this.stackerGroup.position, {
            duration: duration,
            x: filteredStatus.stackerPosition,
            ease: "power2.out",
            overwrite: "auto",
            onComplete: () => {
                // 如果提供了回调，在动画完成后执行
                if (callback) {
                    callback();
                }
            }
        });
        
        // 如果WCS指定了当前动作，执行后续动画
        if (filteredStatus.currentAction) {
            // 设置当前动作
            this.realTimeStatus.currentAction = filteredStatus.currentAction;
            
            // 3秒后执行后续动画，确保当前状态已经稳定
            setTimeout(() => {
                // 执行后续动作
                const nextTimeline = this.executeNextActions(filteredStatus.currentAction, {
                    targetLiftHeight: filteredStatus.platformLiftHeight,
                    targetArmPosition: filteredStatus.forkExtensionLength,
                    duration: duration
                });
                this.currentAnimation = nextTimeline;
                console.log(`执行后续动作: ${filteredStatus.currentAction} -> ${this.getNextActions(filteredStatus.currentAction).join(', ')}`);
            }, 3000);
        }
    }
    
    // 退出实时模式，返回动画模式
    exitRealTimeMode() {
        this.isRealTimeMode = false;
        this.currentAnimation = null;
    }
    
    // 执行WCS任务，先更新到当前状态，然后执行动画
    executeWCSTask(task) {
        // 任务结构示例：
        // {
        //     taskType: 'pickup' or 'place' or 'inbound' or 'outbound',
        //     currentStatus: {
        //         stackerPosition: x,        // 堆垛机当前位置
        //         platformLiftHeight: y,      // 载货台当前高度
        //         forkExtensionLength: z,     // 货叉当前伸出长度
        //         isLoaded: true/false        // 是否载货
        //     },
        //     targetParams: {
        //         // 取货参数
        //         pickupParams: {
        //             worldX: x,              // 取货X坐标
        //             worldHeight: y,         // 取货高度
        //             worldZ: z,              // 取货Z坐标
        //             row: 1,                 // 取货排数
        //             box: boxObject          // 箱子对象
        //         },
        //         // 放货参数
        //         placeParams: {
        //             worldX: x,              // 放货X坐标
        //             worldHeight: y,         // 放货高度
        //             worldZ: z,              // 放货Z坐标
        //             row: 2                  // 放货排数
        //         }
        //     },
        //     baseDuration: 1              // 基础动画持续时间
        // }
        
        const { taskType, currentStatus, targetParams, baseDuration = 1 } = task;
        
        // 1. 先退出实时模式，确保可以执行动画
        this.exitRealTimeMode();
        
        // 2. 创建一个过渡时间线，将堆垛机平滑过渡到当前状态
        const transitionTimeline = gsap.timeline();
        
        // 计算状态差异
        const deltaPosition = Math.abs(currentStatus.stackerPosition - this.stackerGroup.position.x);
        const deltaPlatform = Math.abs(currentStatus.platformLiftHeight - this.platformHeightPos);
        const deltaFork = Math.abs(currentStatus.forkExtensionLength - this.forkExtensionLength);
        
        // 计算过渡时间（根据物理参数）
        const positionTime = deltaPosition / this.physicalParams.MAX_MOVE_SPEED;
        const platformTime = deltaPlatform / this.physicalParams.MAX_LIFT_SPEED;
        const forkTime = deltaFork / this.physicalParams.MAX_ARM_SPEED;
        const transitionDuration = Math.max(positionTime, platformTime, forkTime, 0.3);
        
        // 添加过渡动画
        transitionTimeline.to(this.stackerGroup.position, {
            duration: transitionDuration,
            x: currentStatus.stackerPosition,
            ease: "power2.out",
            onUpdate: () => this.update()
        });
        
        transitionTimeline.to(this, {
            duration: transitionDuration,
            platformHeightPos: currentStatus.platformLiftHeight,
            forkExtension: currentStatus.forkExtensionLength,
            ease: "power2.out",
            onUpdate: () => this.update()
        }, 0); // 与位置动画同时开始
        
        // 3. 过渡完成后执行任务动画
        transitionTimeline.add(() => {
            // 更新内部状态，确保与实际位置一致
            this.forkExtensionLength = currentStatus.forkExtensionLength;
            this.platformLiftHeight = currentStatus.platformLiftHeight;
            
            // 根据任务类型执行相应动画
            let taskTimeline;
            
            // 连贯任务处理（入库/出库）
            if (taskType === 'inbound') {
                // 入库任务：取料位取货 + 货架放货
                const { pickupParams, placeParams } = targetParams;
                
                // 创建连贯时间线
                taskTimeline = gsap.timeline();
                
                // 根据isLoaded状态决定是否执行取货动画
                if (!currentStatus.isLoaded) {
                    // 1. 执行取货动画
                    const pickupAnim = this.gsapPickupFrom(
                        pickupParams.worldX,
                        pickupParams.worldHeight,
                        pickupParams.box,
                        pickupParams.row || 1,
                        pickupParams.worldZ || 0,
                        baseDuration
                    );
                    
                    // 2. 执行放货动画
                    const placeAnim = this.gsapPlaceTo(
                        placeParams.row || 1,
                        placeParams.worldX,
                        placeParams.worldHeight,
                        placeParams.worldZ || 0,
                        baseDuration
                    );
                    
                    taskTimeline.add(pickupAnim);
                    taskTimeline.add(placeAnim, "+=0.3"); // 取货完成后稍作停顿，然后执行放货
                } else {
                    // 已经取到货，直接执行放货动画
                    // 但需要确保容器已经被吸附到货叉上
                    taskTimeline.add(() => {
                        // 检查容器是否已经被吸附
                        if (!this._currentBox && pickupParams.box) {
                            // 吸附容器到货叉上
                            this.attachBox(pickupParams.box);
                            console.log("已吸附容器到货叉上");
                        }
                    }, 0);
                    
                    // 执行放货动画
                    const placeAnim = this.gsapPlaceTo(
                        placeParams.row || 1,
                        placeParams.worldX,
                        placeParams.worldHeight,
                        placeParams.worldZ || 0,
                        baseDuration
                    );
                    taskTimeline.add(placeAnim, "+=0.1");
                }
                
                console.log(`执行入库任务: ${currentStatus.isLoaded ? '直接放货' : '取料位取货 -> 货架放货'}`);
                
            } else if (taskType === 'outbound') {
                // 出库任务：货架取货 + 放料位放货
                const { pickupParams, placeParams } = targetParams;
                
                // 创建连贯时间线
                taskTimeline = gsap.timeline();
                
                // 根据isLoaded状态决定是否执行取货动画
                if (!currentStatus.isLoaded) {
                    // 1. 执行取货动画
                    const pickupAnim = this.gsapPickupFrom(
                        pickupParams.worldX,
                        pickupParams.worldHeight,
                        pickupParams.box,
                        pickupParams.row || 1,
                        pickupParams.worldZ || 0,
                        baseDuration
                    );
                    
                    // 2. 执行放货动画
                    const placeAnim = this.gsapPlaceTo(
                        placeParams.row || 1,
                        placeParams.worldX,
                        placeParams.worldHeight,
                        placeParams.worldZ || 0,
                        baseDuration
                    );
                    
                    // 将两个动画添加到连贯时间线
                    taskTimeline.add(pickupAnim);
                    taskTimeline.add(placeAnim, "+=0.3"); // 取货完成后稍作停顿，然后执行放货
                } else {
                    // 已经取到货，直接执行放货动画
                    // 但需要确保容器已经被吸附到货叉上
                    taskTimeline.add(() => {
                        // 检查容器是否已经被吸附
                        if (!this._currentBox && pickupParams.box) {
                            // 吸附容器到货叉上
                            this.attachBox(pickupParams.box);
                            console.log("已吸附容器到货叉上");
                        }
                    }, 0);
                    
                    // 执行放货动画
                    const placeAnim = this.gsapPlaceTo(
                        placeParams.row || 1,
                        placeParams.worldX,
                        placeParams.worldHeight,
                        placeParams.worldZ || 0,
                        baseDuration
                    );
                    taskTimeline.add(placeAnim, "+=0.1");
                }
                
                console.log(`执行出库任务: ${currentStatus.isLoaded ? '直接放货' : '货架取货 -> 放料位放货'}`);
                
            } else if (taskType === 'pickup') {
                // 单个取货任务
                taskTimeline = this.gsapPickupFrom(
                    targetParams.worldX,
                    targetParams.worldHeight,
                    targetParams.box,
                    targetParams.row || 1,
                    targetParams.worldZ || 0,
                    baseDuration
                );
                
                console.log("执行单个取货任务");
                
            } else if (taskType === 'place') {
                // 单个放货任务
                taskTimeline = this.gsapPlaceTo(
                    targetParams.row || 1,
                    targetParams.worldX,
                    targetParams.worldHeight,
                    targetParams.worldZ || 0,
                    baseDuration
                );
                
                console.log("执行单个放货任务");
            }
            
            // 保存当前动画，以便后续控制
            if (taskTimeline) {
                this.currentAnimation = taskTimeline;
                
                // 动画完成后重置状态
                taskTimeline.eventCallback('onComplete', () => {
                    this.currentAnimation = null;
                    console.log("任务动画执行完成");
                });
            }
        }, `+=0.1`); // 短暂延迟后执行任务动画
        
        // 保存过渡动画，以便后续控制
        this.currentAnimation = transitionTimeline;
        
        console.log(`开始执行任务: ${taskType}`);
        return transitionTimeline;
    }
}

