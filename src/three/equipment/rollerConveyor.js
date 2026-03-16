// 滚筒输送线代码
import { BaseEquipment } from '../equipment/baseEquipment'
import * as THREE from "three";
import gsap from 'gsap';
import { registerGhostBox, unregisterGhostBox } from '../manger/containerManager';

export default class rollerConveyor extends BaseEquipment {
    constructor(scene, config = {}) {
        const fullConfig = {
            equipmentType: "CONVEYOR",
            ...config// 外部传入会覆盖默认值
        }
        super(fullConfig);

        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.parts = {};               // 部件集合

        this._isAlarming = false;// 是否报警
        this._isSelected = false;// 是否被选中
        this._blinkIntervalId = null;

        this.conveyorLength = 16;// 输送线长度
        this.conveyorWidth = 4;// 输送线宽度
        this.conveyorHeight = 4;// 输送线高度
        this.conveyorAngle = 0;// 输送线在y轴的角度

        this.frameworkLength = this.conveyorLength;// 框架初始长度
        this.frameworkWidth = 0.2; // 框架初始宽度
        this.frameworkHeight = 1;// 框架初始高度

        this.guardInterval = 0.4;// 护栏和输送线的间隔
        this.guardrailLength = this.conveyorLength - 0.2;// 护栏长度
        this.guardrailWidth = 0.2;// 护栏宽度
        this.guardrailHeight = 0.4;// 护栏高度

        this.drumRadius = 0.4;// 滚筒半径
        this.drumLength = this.conveyorWidth;// 滚筒长度
        this.drumInterval = 0.2;//滚筒间隔
        this.drumSpeed = 0.2; // 滚筒转速

        this.bracketlength = 0.4;// 垂直支架长度
        this.bracketWidth = 0.2;// 垂直支架宽度
        this.bracketheight = this.conveyorHeight;// 垂直支架高度

        this.crossbeamLength = this.conveyorWidth;// 水平横梁长度
        this.crossbeamWidth = this.bracketWidth;// 水平横梁宽度
        this.crossbeamHeight = this.bracketWidth;// 水平横梁高度

        this.liftTransferWidth = this.conveyorWidth - 0.1;// 顶升移栽宽度
        this.liftTransferHeight = this.frameworkHeight - 0.4;// 顶升移栽高度
        this.liftTransferLength = this.drumInterval;// 顶升移栽长度
        this.liftTransferNum = 4;// 顶升移栽数量
        this.liftTransferSequence = 0;// 左侧顶升移栽序列

        // 物理相关属性
        this.physics = null;
        this.physicsBodies = new Map(); // 存储物理体，key为Three.js对象
        this.drumBodies = []; // 滚筒物理体数组，方便更新
        this.physicsEnabled = true; // 是否启用物理

        // 坐标触发参数
        this.triggerPoint = config.triggerPoint || null; // 触发点坐标（世界坐标）
        this.triggerThreshold = config.triggerThreshold || 0.5; // 触发阈值（距离）
        
        // 幽灵箱子相关
        this._ghostBox = null; // 用于阻挡检测的幽灵箱子
        this.triggeredBoxes = new Set(); // 已触发的料箱集合，避免重复触发

        // 预定义共享材质
        this.shareMaterials = {
            // 框架
            framework: new THREE.MeshPhongMaterial({
                color: 0x808080,
            }),
            // 护栏
            guardrail: new THREE.MeshPhongMaterial({
                // color: 0x07c160,
                color: 0x6cbd97,
            }),
            // 滚筒
            drum: new THREE.MeshPhongMaterial({
                color: 0xaaaaaa,
            }),
            // 水平横梁
            crossbeam: new THREE.MeshPhongMaterial({
                color: 0x999999,
            }),
            // 垂直支架
            bracket: new THREE.MeshPhongMaterial({
                color: 0x808080,
            }),
            // 顶升移栽
            liftTransfer: new THREE.MeshPhongMaterial({
                // color: 0xf0f0f0,      // 更亮的银色，明显区别于滚筒颜色
                // color: 0xfafdff,      // 亮银色
                color: 0xffffff,      // 更亮的银色，明显区别于滚筒颜色
                specular: 0xffffff,   // 白色高光，增强金属感
                shininess: 100,       // 最大光泽度，使金属更闪亮
                side: THREE.DoubleSide // 渲染双面
            }),
            // 顶设移栽皮带
            belt: new THREE.MeshPhongMaterial({
                // color: 0x78787a,
                color: 0xffffff,
                side: THREE.DoubleSide // 渲染双面
            })
        }

        this.guardrailColor = this.shareMaterials.guardrail.color.getHex();// 周转箱颜色

        this.preConveyorLength = this.conveyorLength;// 用于检测输送线长度变化
        this.preConveyorWidth = this.conveyorWidth;// 用于检测输送线宽度变化
        this.preConveyorHeight = this.conveyorHeight;// 用于检测输送线高度变化
        this.preDrumRadius = this.drumRadius;// 用于检测滚筒半径变化
        this.preDrumSpeed = this.drumSpeed;// 用于检测滚筒转速变化
        this.preConveyorAngle = this.conveyorAngle;// 用于检测输送线在Y轴角度的变化
        this.preLiftTransferNum = this.liftTransferNum;// 用于检测顶升移栽数量的变化
        this.preLiftTransferSequence = this.liftTransferSequence;// 用于检测顶升移栽序列的变化
        this.preLiftTransferFlag = this.liftTransferFlag;// 用于检测顶升移栽功能变化
        this.guardrailRemovalHistory = []; // 记录每次删除操作的段
        this.isShowBrackets = true;
        this.liftTransferFlag = false; // 是否启用输送线顶升移栽功能
        this.liftTransferFlagUUid = null; // 顶升移栽功能唯一标识

        // 预定义共享几何体
        // this.shareGeometies = {
        //     framework : new THREE.BoxGeometry(this.frameworkWidth, this.frameworkHeight, this.frameworkLength),// 框架
        //     guardrail : new THREE.BoxGeometry(this.guardrailWidth, this.guardrailHeight, this.guardrailLength),// 护栏
        //     drum : new THREE.CylinderGeometry(this.drumRadius, this.drumRadius, this.drumLength),// 滚筒
        //     crossbeam : new THREE.BoxGeometry(this.crossbeamLength, this.crossbeamHeight, this.crossbeamWidth),// 水平横梁
        //     bracket : new THREE.BoxGeometry(this.bracketWidth, this.bracketheight, this.bracketlength),// 垂直支架
        // }

        this._initStructure();
    }

    // 初始化结构
    _initStructure() {
        //==========  框 架 ==========
        this.parts.frameworks = new THREE.Group();
        const leftframework = this._CreateFramework(this.conveyorWidth / 2, this.conveyorHeight, 0);
        const rightframework = this._CreateFramework(-this.conveyorWidth / 2, this.conveyorHeight, 0);
        this.parts.frameworks.add(leftframework, rightframework)

        // //==========  护 栏 ==========
        // this.parts.guardrails = new THREE.Group();
        // const leftGuardrail = this._createGuardrail(this.conveyorWidth / 2, this.conveyorHeight + this.frameworkHeight / 2 + this.guardInterval, 0);
        // const rightGuardrail = this._createGuardrail(-this.conveyorWidth / 2, this.conveyorHeight + this.frameworkHeight / 2 + this.guardInterval, 0);
        // this.parts.guardrails.add(leftGuardrail, rightGuardrail);

        //==========  护 栏 ========== 分段创建
        this.parts.guardrails = new THREE.Group();

        const y = this.conveyorHeight + this.frameworkHeight / 2 + this.guardInterval;
        const halfLength = this.conveyorLength / 2;
        const segmentLength = 0.4; // 每段护栏长度（可调，越小越精细）

        // 左右两侧
        [-1, 1].forEach(side => {
            let z = -halfLength + segmentLength / 2; // 从头开始
            while (z < halfLength) {
                const zStart = z - segmentLength / 2;
                const zEnd = Math.min(z + segmentLength / 2, halfLength);
                const x = side * this.conveyorWidth / 2;

                const segment = this._createGuardrail(x, zStart, zEnd, y);
                if (segment) {
                    this.parts.guardrails.add(segment);
                }

                z += segmentLength;
            }
        });

        //==========  滚 筒 ==========
        this.parts.drums = new THREE.Group();
        const drumNums = Math.floor(this.conveyorLength / (this.drumRadius * 2 + this.drumInterval));
        for (let i = 0; i < drumNums; i++) {
            const drum = this._createDrum(0, this.conveyorHeight, this.conveyorLength / 2 - this.drumRadius - (this.drumRadius * 2 + this.drumInterval) * i);
            this.parts.drums.add(drum);
        }

        //========== 水平横梁 ==========
        this.parts.crossbeams = new THREE.Group();
        const headCrossbeam = this._createCrossbeam(0, this.conveyorHeight / 4, this.conveyorLength / 2 - this.crossbeamWidth);
        const tailCrossbeam = this._createCrossbeam(0, this.conveyorHeight / 4, -(this.conveyorLength / 2 - this.crossbeamWidth));
        this.parts.crossbeams.add(headCrossbeam, tailCrossbeam)

        //========== 垂直支架 ==========
        this.parts.brackets = new THREE.Group();
        const bracketHeadLeft = this._createBracket(-this.conveyorWidth / 2, this.conveyorHeight / 2, this.conveyorLength / 2 - this.bracketWidth);
        const bracketHeadRight = this._createBracket(this.conveyorWidth / 2, this.conveyorHeight / 2, this.conveyorLength / 2 - this.bracketWidth);
        const brackettailLeft = this._createBracket(-this.conveyorWidth / 2, this.conveyorHeight / 2, -(this.conveyorLength / 2 - this.bracketWidth));
        const brackettailRight = this._createBracket(this.conveyorWidth / 2, this.conveyorHeight / 2, -(this.conveyorLength / 2 - this.bracketWidth));
        this.parts.brackets.add(bracketHeadLeft, bracketHeadRight, brackettailLeft, brackettailRight)

        //========== 顶升移栽 ==========
        if (this.liftTransferFlag) {
            this.parts.liftTransfers = new THREE.Group();
            for(let i = this.liftTransferSequence; i < this.liftTransferNum + this.liftTransferSequence; i++){
                const liftTransfer1X = this.liftTransferWidth / 2 - 0.2;
                const liftTransfer1Y = this.liftTransferHeight / 2 + this.conveyorHeight - 0.2;

                const liftTransfer = this._createLiftTransfer(0, this.conveyorHeight - 0.2, this.conveyorLength / 2 + this.drumInterval / 2 - (this.drumRadius * 2 + this.drumInterval) * i);
                const liftTransfer1 = this._createLiftTransfer1(liftTransfer1X, 
                    liftTransfer1Y, 
                    this.liftTransferLength / 4 + this.conveyorLength / 2 + this.drumInterval / 2 - (this.drumRadius * 2 + this.drumInterval) * i, 
                    -Math.PI / 2,
                    0);
                const liftTransfer2 = this._createLiftTransfer1(-liftTransfer1X,
                    liftTransfer1Y,
                    -this.liftTransferLength / 4 + this.conveyorLength / 2 + this.drumInterval / 2 - (this.drumRadius * 2 + this.drumInterval) * i,
                    -Math.PI / 2,
                    Math.PI);
                const liftTransfer3 = this._createLiftTransfer2(0,
                    this.liftTransferHeight / 1.5 + this.conveyorHeight - 0.2,
                    this.conveyorLength / 2 + this.drumInterval / 2 - (this.drumRadius * 2 + this.drumInterval) * i);
                const belt1 = this._createBelt1(liftTransfer1X, 
                    liftTransfer1Y, 
                    -0.02 + this.liftTransferLength / 4 + this.conveyorLength / 2 + this.drumInterval / 2 - (this.drumRadius * 2 + this.drumInterval) * i, 
                    -Math.PI / 2,
                    0);
                const belt2 = this._createBelt1(-liftTransfer1X,
                    liftTransfer1Y,
                    0.02 - this.liftTransferLength / 4 + this.conveyorLength / 2 + this.drumInterval / 2 - (this.drumRadius * 2 + this.drumInterval) * i,
                    -Math.PI / 2,
                    Math.PI);
                const belt3 = this._createBelt2(0,
                    this.liftTransferHeight / 1.5 + this.conveyorHeight - 0.2,
                    this.conveyorLength / 2 + this.drumInterval / 2 - (this.drumRadius * 2 + this.drumInterval) * i);
                this.parts.liftTransfers.add(liftTransfer, liftTransfer1, liftTransfer2, liftTransfer3, belt1, belt2, belt3);
            }
        }

        //========== 组 装 ==========
        this.group.add(
            this.parts.frameworks,// 框架
            this.parts.guardrails,// 护栏
            this.parts.drums,// 滚筒
            this.parts.crossbeams,// 水平横梁
            this.parts.brackets,// 垂直支架
        );
        if (this.liftTransferFlag) {
            this.group.add(this.parts.liftTransfers)// 顶升移栽
        }

        this.group.rotation.y = Math.PI * (this.conveyorAngle / 180); // 设置旋转角度

        this.group.userData.conveyorLength = this.conveyorLength;
        this.group.userData.conveyorWidth = this.conveyorWidth;
        this.group.userData.conveyorHeight = this.conveyorHeight;
        this.group.userData.drumRadius = this.drumRadius;
        this.group.userData.drumSpeed = this.drumSpeed;
        this.group.userData.conveyorAngle = this.conveyorAngle;
        this.group.userData.isShowBrackets = this.isShowBrackets;
        this.group.userData.liftTransferFlag = this.liftTransferFlag;
        this.group.userData.liftTransferNum = this.liftTransferNum;
        this.group.userData.liftTransferSequence = this.liftTransferSequence;
        this.group.userData.guardrailColor = this.guardrailColor;
        this.group.userData.liftTransferFlagUUid = this.liftTransferFlagUUid; // 顶升移栽功能唯一标识
        this.group.name = "rollerConveyor";

        this.scene.add(this.group);

        // this._updateDrumRotation()
    }

    // 在线修改方法
    update(turnoverBoxes = []) {
        // 检测输送线长度变化
        if (this.conveyorLength !== this.preConveyorLength) {
            this.frameworkLength = this.conveyorLength;
            this.guardrailLength = this.conveyorLength - 0.2;
            this._updateAllStructure();
            // this._updateConveyorLength();
            this.preConveyorLength = this.conveyorLength;
        }
        // 检测输送线宽度变化
        if (this.conveyorWidth !== this.preConveyorWidth) {
            this.drumLength = this.conveyorWidth;
            this.crossbeamLength = this.conveyorWidth;
            this.liftTransferWidth = this.conveyorWidth - 0.1;// 顶升移栽宽度
            this._updateAllStructure();
            // this._updateConveyorWidth();
            this.preConveyorWidth = this.conveyorWidth;
        }
        // 检测输送线高度变化
        if (this.conveyorHeight !== this.preConveyorHeight) {
            this.bracketheight = this.conveyorHeight;
            this._updateAllStructure();
            // this._updateConveyorHeight();
            this.preConveyorHeight = this.conveyorHeight;
        }
        // 检测输送线滚筒半径变化
        if (this.drumRadius !== this.preDrumRadius) {
            this._updateAllStructure();
            // this._updateConveyorHeight();
            this.preDrumRadius = this.drumRadius;
        }
        // 检测输送线滚筒转速变化
        if (this.drumSpeed !== this.preDrumSpeed) {
            this._updateDrumRotation(); // 更新滚筒旋转
            // this._updateConveyorHeight();
            this.preDrumSpeed = this.drumSpeed;
        }
        // 检测输送线在Y轴角度变化
        if (this.conveyorAngle !== this.preConveyorAngle) {
            this.setRotation(this.conveyorAngle);// 更新输送线在Y轴角度
            this.preConveyorAngle = this.conveyorAngle;
        }
        // 检测顶升移栽的变化
        if (this.liftTransferNum !== this.preLiftTransferNum || this.liftTransferSequence !== this.preLiftTransferSequence || this.liftTransferFlag !== this.preLiftTransferFlag) {
            this._updateAllStructure();
            this.preLiftTransferNum = this.liftTransferNum;
            this.preLiftTransferSequence = this.liftTransferSequence;
            this.preLiftTransferFlag = this.liftTransferFlag;
        }
        // 检测护栏颜色的变化
        if (this.guardrailColor !== this.preGuardrailColor) {
            this.shareMaterials.guardrail.color.set(this.guardrailColor);
            this._updateAllStructure();
            this.preGuardrailColor = this.guardrailColor;
        }
        
        // 检查所有周转箱是否到达触发点
        turnoverBoxes.forEach(turnoverBox => {
            this.checkBoxAtTriggerPoint(turnoverBox);
        });
    }

    // 创建框架
    _CreateFramework(x, y, z) {
        const frameworkGeometry = new THREE.BoxGeometry(this.frameworkWidth, this.frameworkHeight, this.frameworkLength);
        const framework = new THREE.Mesh(frameworkGeometry, this.shareMaterials.framework);
        // const framework = new THREE.Mesh(this.shareGeometies.framework, this.shareMaterials.framework);
        framework.position.set(x, y, z);
        framework.castShadow = true;
        return framework;
    }

    // // 创建护栏
    // _createGuardrail(x, y, z) {
    //     const guardrailkGeometry = new THREE.BoxGeometry(this.guardrailWidth, this.guardrailHeight, this.guardrailLength);
    //     const guardrail = new THREE.Mesh(guardrailkGeometry, this.shareMaterials.guardrail);
    //     // const guardrail = new THREE.Mesh(this.shareGeometies.guardrail, this.shareMaterials.guardrail);
    //     guardrail.position.set(x, y, z);
    //     guardrail.castShadow = true;
    //     return guardrail;
    // }

    // 创建护栏（支持分段）
    _createGuardrail(x, zStart, zEnd, y) {
        const length = Math.abs(zEnd - zStart);
        if (length <= 0) return null;

        const guardrailGeometry = new THREE.BoxGeometry(this.guardrailWidth, this.guardrailHeight, length);
        const guardrail = new THREE.Mesh(guardrailGeometry, this.shareMaterials.guardrail);
        guardrail.position.set(x, y, (zStart + zEnd) / 2); // 放在中间
        guardrail.castShadow = true;

        // 👇 添加 userData，记录它覆盖的 Z 区间，方便后续控制
        guardrail.userData = {
            zStart: Math.min(zStart, zEnd),
            zEnd: Math.max(zStart, zEnd),
            side: x > 0 ? 'right' : 'left', // 标记左右
            visible: true
        };

        return guardrail;
    }

    // 创建滚筒
    _createDrum(x, y, z) {
        const drumGeometry = new THREE.CylinderGeometry(this.drumRadius, this.drumRadius, this.drumLength);
        const drum = new THREE.Mesh(drumGeometry, this.shareMaterials.drum);
        // const drum = new THREE.Mesh(this.shareGeometies.drum, this.shareMaterials.drum);
        drum.rotation.z = Math.PI / 2;
        drum.position.set(x, y, z);
        drum.castShadow = true;
        return drum;
    }

    // 创建水平横梁
    _createCrossbeam(x, y, z) {
        const crossbeamGeometry = new THREE.BoxGeometry(this.crossbeamLength, this.crossbeamHeight, this.crossbeamWidth);
        const crossbeam = new THREE.Mesh(crossbeamGeometry, this.shareMaterials.crossbeam);
        // const crossbeam = new THREE.Mesh(this.shareGeometies.crossbeam, this.shareMaterials.crossbeam);
        crossbeam.position.set(x, y, z);
        crossbeam.castShadow = true;
        return crossbeam;
    }

    // 创建垂直支架
    _createBracket(x, y, z) {
        const bracketGeometry = new THREE.BoxGeometry(this.bracketWidth, this.bracketheight, this.bracketlength);
        const bracket = new THREE.Mesh(bracketGeometry, this.shareMaterials.bracket);
        // const bracket = new THREE.Mesh(this.shareGeometies.bracket, this.shareMaterials.bracket);
        bracket.position.set(x, y, z);
        bracket.castShadow = true;

        // 👇 添加 userData，仅记录位置信息
        bracket.userData = {
            position: { x, y, z },
            visible: true
        };

        return bracket;
    }

    // 创建顶升移栽
    _createLiftTransfer(x, y, z) {
        const liftTransferGeometry = new THREE.BoxGeometry(this.liftTransferWidth, this.liftTransferHeight, this.liftTransferLength / 2);
        const liftTransfer = new THREE.Mesh(liftTransferGeometry, this.shareMaterials.liftTransfer);
        liftTransfer.position.set(x, y, z);
        liftTransfer.castShadow = true;
        return liftTransfer;
    }

    // 创建顶升移栽
    _createLiftTransfer1(x, y, z, rotationx, rotationz) {
        const beltPoints = [];
        beltPoints.push(new THREE.Vector2(0, this.liftTransferLength / 2));
        beltPoints.push(new THREE.Vector2(this.liftTransferLength, this.liftTransferLength / 2));
        beltPoints.push(new THREE.Vector2(this.liftTransferLength, 0));
        beltPoints.push(new THREE.Vector2(0, 0));
        const liftTransferGeometry = new THREE.LatheGeometry(beltPoints, 32, 0, Math.PI * 0.5);
        const liftTransfer = new THREE.Mesh(liftTransferGeometry, this.shareMaterials.liftTransfer);
        liftTransfer.position.set(x, y, z);
        liftTransfer.castShadow = true;
        liftTransfer.rotation.x = rotationx;
        liftTransfer.rotation.z = rotationz;
        return liftTransfer;
    }

    // 创建顶升移栽
    _createLiftTransfer2(x, y, z) {
        const liftTransferGeometry = new THREE.BoxGeometry(this.liftTransferWidth - this.liftTransferLength * 2, this.liftTransferLength, this.liftTransferLength / 2);
        const liftTransfer = new THREE.Mesh(liftTransferGeometry, this.shareMaterials.liftTransfer);
        liftTransfer.position.set(x, y, z);
        liftTransfer.castShadow = true;
        return liftTransfer;
    }

    // 创建顶升移栽
    _createBelt1(x, y, z, rotationx, rotationz) {
        const beltPoints = [];
        beltPoints.push(new THREE.Vector2(0, this.liftTransferLength / 2 - 0.04));
        beltPoints.push(new THREE.Vector2(this.liftTransferLength, this.liftTransferLength / 2 - 0.04));
        beltPoints.push(new THREE.Vector2(this.liftTransferLength, 0));
        beltPoints.push(new THREE.Vector2(0, 0));
        const liftTransferGeometry = new THREE.LatheGeometry(beltPoints, 32, 0, Math.PI * 0.5);
        const liftTransfer = new THREE.Mesh(liftTransferGeometry, this.shareMaterials.belt);
        liftTransfer.position.set(x, y + 0.01, z);
        liftTransfer.castShadow = true;
        liftTransfer.rotation.x = rotationx;
        liftTransfer.rotation.z = rotationz;
        return liftTransfer;
    }

    // 创建顶升移栽
    _createBelt2(x, y, z) {
        const liftTransferGeometry = new THREE.BoxGeometry(this.liftTransferWidth - this.liftTransferLength * 2, this.liftTransferLength, this.liftTransferLength / 2 - 0.04);
        const liftTransfer = new THREE.Mesh(liftTransferGeometry, this.shareMaterials.belt);
        liftTransfer.position.set(x, y + 0.01, z);
        liftTransfer.castShadow = true;
        return liftTransfer;
    }

    // 根据转速更新滚筒的旋转
    _updateDrumRotation() {
        this.parts.drums.children.forEach((drum, index) => {
            if (this.drumBodies && this.drumBodies[index]) {
                const drumBody = this.drumBodies[index];
                
                // 更新物理体的角速度，而不是直接设置旋转
                drumBody.angularVelocity.set(0, this.drumSpeed * 100, 0); // 放大速度值以产生明显效果，使用Y轴作为旋转轴
                
                // 从物理体同步旋转到3D模型（因为现在物理体驱动旋转）
                drum.quaternion.copy(drumBody.quaternion);
            }
        });
    }

    updateParameters(params) {
        // 1. 更新根属性（根据你的 JSON 结构）
        if (params.conveyorLength !== undefined) {
            this.conveyorLength = params.conveyorLength;
            this.frameworkLength = this.conveyorLength;
            this.guardrailLength = this.conveyorLength - 0.2;
        }
        if (params.conveyorWidth !== undefined) {
            this.conveyorWidth = params.conveyorWidth;
            this.drumLength = this.conveyorWidth;
            this.crossbeamLength = this.conveyorWidth;
            this.liftTransferWidth = this.conveyorWidth - 0.1;// 顶升移栽宽度
        }
        if (params.conveyorHeight !== undefined) {
            this.conveyorHeight = params.conveyorHeight;
            this.bracketheight = this.conveyorHeight;
        }
        if (params.conveyorRadius !== undefined) this.conveyorRadius = params.conveyorRadius;
        if (params.durmRadius !== undefined) this.durmRadius = params.durmRadius;
        if (params.drumSpeed !== undefined) this.drumSpeed = params.drumSpeed;
        if (params.conveyorAngle !== undefined) this.conveyorAngle = params.conveyorAngle;
        if (params.isShowBrackets !== undefined) this.isShowBrackets = params.isShowBrackets;
        if (params.liftTransferFlag !== undefined) this.liftTransferFlag = params.liftTransferFlag;
        if (params.liftTransferNum !== undefined) this.liftTransferNum = params.liftTransferNum;
        if (params.liftTransferSequence !== undefined) this.liftTransferSequence = params.liftTransferSequence;
        if (params.guardrailColor !== undefined){
            this.guardrailColor = params.guardrailColor;
            this.shareMaterials.guardrail.color.set(params.guardrailColor);
        } 
        if (params.liftTransferFlagUUid !== undefined) this.liftTransferFlagUUid = params.liftTransferFlagUUid; // 顶升移栽功能唯一标识

        // 触发结构重建
        this._updateAllStructure();

        // 更新预存值，避免重复更新
        this.preConveyorLength = this.conveyorLength;// 用于检测输送线长度变化
        this.preConveyorWidth = this.conveyorWidth;// 用于检测输送线宽度变化
        this.preConveyorHeight = this.conveyorHeight;// 用于检测输送线高度变化
        this.preDrumRadius = this.drumRadius;// 用于检测滚筒半径变化
        this.preDrumSpeed = this.drumSpeed;// 用于检测滚筒转速变化
        this.preConveyorAngle = this.conveyorAngle;// 用于检测输送线在Y轴角度的变化
        this.preLiftTransferFlag = this.liftTransferFlag;// 用于检测顶升移栽是否开启
        this.preLiftTransferNum = this.liftTransferNum;// 用于检测顶升移栽数量变化
        this.preLiftTransferSequence = this.liftTransferSequence;// 用于检测顶升移栽序列变化
        this.preGuardrailColor = this.guardrailColor;// 用于检测护栏颜色变化
    }

    // 调整输送线角度的方法
    setRotation(angle) {
        this.group.rotation.y = Math.PI * (angle / 180); // 设置旋转角度
    }

    // 全结构更新方法
    _updateAllStructure() {
        // 移除所有旧组件
        this._removeAllComponents();

        // 重新初始化结构
        this._initStructure();
    }

    // 移除全部组件
    _removeAllComponents() {
        this.group.remove(this.parts.frameworks);// 框架
        this.group.remove(this.parts.guardrails);// 护栏
        this.group.remove(this.parts.drums);// 滚筒
        this.group.remove(this.parts.crossbeams);// 水平横梁
        this.group.remove(this.parts.brackets);// 垂直支架
        this.group.remove(this.parts.liftTransfers);// 顶升移栽
        this._disposeGroup(this.group);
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

    // 删除输送线对应线体段
    _removeGuardrailSection(zStart, zEnd, side = 'both') {
        const minZ = Math.min(zStart, zEnd);
        const maxZ = Math.max(zStart, zEnd);

        const affectedSegments = [];// 记录本次被隐藏的段

        this.parts.guardrails.children.forEach(segment => {
            if (!segment.userData) return;

            // 检查是否在目标区间内
            const segStart = segment.userData.zStart;
            const segEnd = segment.userData.zEnd;

            const isOverlap = !(segEnd <= minZ || segStart >= maxZ);
            const matchSide = side === 'both' || segment.userData.side === side;

            if (isOverlap && matchSide && segment.visible) {
                segment.visible = false; // 隐藏，不删除（方便恢复）
                affectedSegments.push(segment);// 记录此次删除
                // 或者你也可以 this.parts.guardrails.remove(segment); + dispose()
            }
        });

        // 如果本次有隐藏任何段，就保存到历史记录
        if (affectedSegments.length > 0) {
            this.guardrailRemovalHistory.push({
                segments: affectedSegments,
                range: { start: zStart, end: zEnd, side },
                timestamp: Date.now()
            })
        }
    }

    // 将世界坐标点转换为沿输送线方向的局部 Z 坐标
    getLocalZFromWorld(worldPoint) {
        // 创建一个临时向量（可复用）
        const localPoint = new THREE.Vector3();
        // 创建一个临时矩阵（推荐复用，避免每帧 new）
        const inverseMatrix = new THREE.Matrix4();

        // 计算 group 的世界矩阵的逆矩阵
        inverseMatrix.copy(this.group.matrixWorld).invert();

        // 将世界坐标转换为局部坐标
        localPoint.copy(worldPoint).applyMatrix4(inverseMatrix);

        return localPoint.z;
    }

    // 撤销删除输送线对应线体段的操作
    undoLastGuardrailRemoval() {
        if (this.guardrailRemovalHistory.length === 0) {
            return false;
        }

        // 取出最后一次操作（栈顶）
        const lastOperation = this.guardrailRemovalHistory.pop();

        // 恢复所有被隐藏的段
        lastOperation.segments.forEach(segment => {
            segment.visible = true;
        });

        return true;
    }

    // 获取当前被隐藏的护栏段信息（用于复制/保存状态）
    getHiddenGuardrailRanges() {
        const hiddenRanges = [];

        this.parts.guardrails.children.forEach(segment => {
            if (!segment.userData || segment.visible) return; // 只收集被隐藏的

            hiddenRanges.push({
                zStart: segment.userData.zStart,
                zEnd: segment.userData.zEnd,
                side: segment.userData.side
            });
        });

        return hiddenRanges;
    }

    // 隐藏所有垂直支架
    _hideAllBrackets(value) {
        this.parts.brackets.children.forEach(bracket => {
            bracket.visible = value; // 隐藏，不删除（方便恢复）
        });
        this.parts.crossbeams.children.forEach(crossbeam => {
            crossbeam.visible = value; // 隐藏，不删除（方便恢复）
        });
        this.group.userData.isShowBrackets = value;
    }

    // 设置物理引擎实例
    setPhysics(physics) {
        this.physics = physics;
    }
    
    // 初始化物理体
    initPhysics() {
        if (!this.physics || !this.physicsEnabled) return;

        // 清除旧的物理体
        this.clearPhysicsBodies();

        // 创建框架物理体
        this._createFrameworkPhysics();

        // 创建滚筒物理体
        this._createDrumsPhysics();

        // 创建护栏物理体
        this._createGuardrailsPhysics();

        // 创建支架和横梁物理体
        this._createBracketsPhysics();

        // 创建顶升移栽物理体
        if (this.liftTransferFlag){
            this._createLiftTransferPhysics();
        }
    }

     // 创建框架物理体
    _createFrameworkPhysics() {
        if (!this.parts.frameworks || !this.physics) return;

        const framework = this.parts.frameworks.children[0];
        if (!framework) return;

        // 创建静态物理体
        const frameworkBody = this.physics.createBoxBody(
            { x: this.frameworkWidth / 2, y: this.frameworkHeight / 2, z: this.frameworkLength / 2 },
            { mass: 0, position: framework.position.clone() }
        );

        this.physics.addBody(frameworkBody, framework);
        this.physicsBodies.set(framework, frameworkBody);
    }

    // 创建滚筒物理体
    _createDrumsPhysics() {
        if (!this.parts.drums || !this.physics) return;

        this.drumBodies = [];

        this.parts.drums.children.forEach(drum => {
            // 创建滚筒物理体 - 使用小质量使其成为动态物理体，但不受重力影响
            const drumBody = this.physics.createCylinderBody(
                this.drumRadius, 
                this.drumRadius, 
                this.drumLength, 
                16, 
                { 
                    mass: 0, // 小质量使其成为动态物体
                    position: drum.position.clone(),
                    // 设置高摩擦力，低弹性
                    friction: 1.5, // 增加摩擦力以更好地推动物体
                    restitution: 0.1,
                    linearDamping: 10, // 高线性阻尼防止滚筒移动
                    angularDamping: 0.5, // 适度角阻尼使旋转更平滑
                    allowSleep: false // 防止滚筒休眠
                }
            );

            // 关闭滚筒的重力影响
            drumBody.allowGravity = false;

            // 同步3D模型的旋转到物理体
            drum.updateMatrixWorld(true);
            const worldQuaternion = drum.getWorldQuaternion(new THREE.Quaternion());
            drumBody.quaternion.copy(worldQuaternion);

            // 设置滚筒的初始角速度（根据drumSpeed）
            drumBody.angularVelocity.set(0, this.drumSpeed * 100, 0); // 放大速度值以产生明显效果，使用Y轴作为旋转轴

            this.physics.addBody(drumBody, drum);
            this.physicsBodies.set(drum, drumBody);
            this.drumBodies.push(drumBody);
        });
    }

    // 创建护栏物理体
    _createGuardrailsPhysics() {
        if (!this.parts.guardrails || !this.physics) return;

        this.parts.guardrails.children.forEach(guardrail => {
            // 获取护栏的尺寸和位置
            const geometry = guardrail.geometry;
            const box3 = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position);
            const size = new THREE.Vector3();
            box3.getSize(size);

            // 创建静态物理体
            const guardrailBody = this.physics.createBoxBody(
                { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
                { mass: 0, position: guardrail.position.clone() }
            );

            this.physics.addBody(guardrailBody, guardrail);
            this.physicsBodies.set(guardrail, guardrailBody);
        });
    }

    // 创建支架和横梁物理体
    _createBracketsPhysics() {
        if (!this.physics) return;

        // 创建支架物理体
        if (this.parts.brackets) {
            this.parts.brackets.children.forEach(bracket => {
                // 获取支架的尺寸和位置
                const geometry = bracket.geometry;
                const box3 = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position);
                const size = new THREE.Vector3();
                box3.getSize(size);

                // 创建静态物理体
                const bracketBody = this.physics.createBoxBody(
                    { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
                    { mass: 0, position: bracket.position.clone() }
                );

                this.physics.addBody(bracketBody, bracket);
                this.physicsBodies.set(bracket, bracketBody);
            });
        }

        // 创建横梁物理体
        if (this.parts.crossbeams) {
            this.parts.crossbeams.children.forEach(crossbeam => {
                // 获取横梁的尺寸和位置
                const geometry = crossbeam.geometry;
                const box3 = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position);
                const size = new THREE.Vector3();
                box3.getSize(size);

                // 创建静态物理体
                const crossbeamBody = this.physics.createBoxBody(
                    { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
                    { mass: 0, position: crossbeam.position.clone() }
                );

                this.physics.addBody(crossbeamBody, crossbeam);
                this.physicsBodies.set(crossbeam, crossbeamBody);
            });
        }
    }

    // 创建顶升移栽物理体
    _createLiftTransferPhysics() {
        if (!this.parts.liftTransfers || !this.physics) return;

        this.parts.liftTransfers.children.forEach(liftTransfer => {
            // 获取顶升移栽的尺寸和位置
            const geometry = liftTransfer.geometry;
            const box3 = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position);
            const size = new THREE.Vector3();
            box3.getSize(size);

            // 创建静态物理体
            const liftTransferBody = this.physics.createBoxBody(
                { x: size.x / 2, y: size.y / 2, z: size.z / 2 },
                { mass: 0, position: liftTransfer.position.clone() }
            );

            this.physics.addBody(liftTransferBody, liftTransfer);
            this.physicsBodies.set(liftTransfer, liftTransferBody);
        });
    }

    // 清除所有物理体
    clearPhysicsBodies() {
        if (!this.physics) return;

        this.physicsBodies.forEach(body => {
            this.physics.removeBody(body);
        });
        this.physicsBodies.clear();
        this.drumBodies = [];
    }

    // 设置顶升移栽标志
    setLiftTransferFlag(flag) {
        if (this.liftTransferFlag !== flag) {
            this.liftTransferFlag = flag;
            this._initStructure();
        }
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
    
    // 激活顶升移栽（升起）
    activateLiftTransfer(container = null, isOccupied, y) {
        const timeline = gsap.timeline();
        
        if (!this.liftTransferFlag) return timeline;
        
        // 创建幽灵箱子用于阻挡后续箱子
        if (isOccupied) {
            timeline.add(() => {
                this.createGhostBox(container);
            }, 0);
        }
        
        // 找到顶升移栽结构并升起
        if (this.parts.liftTransfers) {
            // 使用GSAP平滑升起
            timeline.add(gsap.to(this.parts.liftTransfers.position, {
                y: y,
                duration: 1,
                ease: 'power2.out'
            }));
        }
        
        // 如果有周转箱，同步抬起
        if (container && container.group) {
            timeline.add(gsap.to(container.group.position, {
                y: `+=${y}`,
                duration: 1,
                ease: 'power2.out',
            }), "<");
        }
        
        return timeline;
    }

    // 关闭顶升移栽（降下）
    deactivateLiftTransfer(container = null, y) {
        const timeline = gsap.timeline();
        
        if (!this.liftTransferFlag) return timeline;
        
        // 找到顶升移栽结构并降下
        if (this.parts.liftTransfers) {
            // 使用GSAP平滑降下
            timeline.add(gsap.to(this.parts.liftTransfers.position, {
                y: 0,
                duration: 1,
                ease: 'power2.out'
            }));
        }
        
        // 如果有周转箱，同步降下
        if (container && container.group) {
            timeline.add(gsap.to(container.group.position, {
                y: `-=${y}`,
                duration: 1,
                ease: 'power2.out'
            }), "<");
        }
        
        // 移除幽灵箱子，允许后续箱子继续前进
        timeline.add(() => {
            this.removeGhostBox();
        }, '+=0.2');
        
        return timeline;
    }

    // 检查顶升移栽是否激活
    isLiftTransferActive() {
        if (!this.liftTransferFlag || !this.parts.liftTransfers) return false;
        return this.parts.liftTransfers.position.y > 0.1;
    }

    // 设置触发点坐标（世界坐标）
    setTriggerPoint(x, y, z) {
        this.triggerPoint = new THREE.Vector3(x, y, z);
    }

    // 设置触发阈值
    setTriggerThreshold(threshold) {
        this.triggerThreshold = threshold;
    }

    // 检测周转箱是否到达触发点
    checkBoxAtTriggerPoint(turnoverBox) {
        if (!this.triggerPoint || !this.liftTransferFlag) return false;

        // 获取周转箱的世界坐标
        const boxPos = turnoverBox.calculateWorldPosition();
        
        // 将周转箱的世界坐标转换为输送线的局部坐标
        const localPos = this.group.worldToLocal(boxPos.clone());
        
        // 计算周转箱在Z轴方向与触发点的距离
        const distance = Math.abs(localPos.z - this.triggerPoint);
        
        // 如果距离小于阈值，且料箱未被触发过
        if (distance <= this.triggerThreshold && !this.triggeredBoxes.has(turnoverBox)) {
            // 标记料箱已触发
            this.triggeredBoxes.add(turnoverBox);
            // 激活顶升移栽，并传递周转箱参数
            this.activateLiftTransfer(turnoverBox);
            return true;
        }
        
        // 如果距离大于阈值，且料箱已被触发过
        if (distance > this.triggerThreshold && this.triggeredBoxes.has(turnoverBox)) {
            // 移除触发标记
            this.triggeredBoxes.delete(turnoverBox);
            // 关闭顶升移栽，并传递周转箱参数
            this.deactivateLiftTransfer(turnoverBox);
            console.log(`周转箱离开触发点，关闭顶升移栽`);
            return false;
        }
        
        return false;
    }

    // 清除触发状态
    clearTriggerState() {
        this.triggeredBoxes.clear();
        this.deactivateLiftTransfer();
    }

    // 获取输送线头部位置（起点，Z轴正方向）
    getHeadPosition() {
        const localPos = new THREE.Vector3(0, 0, this.conveyorLength / 2);
        const worldPos = localPos.clone();
        worldPos.applyMatrix4(this.group.matrixWorld);

        const direction = new THREE.Vector3(0, 0, 1);
        direction.applyQuaternion(this.group.quaternion);

        return {
            position: worldPos,
            direction: direction,
            type: 'head'
        };
    }

    // 获取输送线尾部位置（终点，Z轴负方向）
    getTailPosition() {
        const localPos = new THREE.Vector3(0, 0, -this.conveyorLength / 2);
        const worldPos = localPos.clone();
        worldPos.applyMatrix4(this.group.matrixWorld);

        const direction = new THREE.Vector3(0, 0, -1);
        direction.applyQuaternion(this.group.quaternion);

        return {
            position: worldPos,
            direction: direction,
            type: 'tail'
        };
    }

    // 获取输送线两端的位置信息
    getEndpoints() {
        return {
            head: this.getHeadPosition(),
            tail: this.getTailPosition()
        };
    }

    // 设置位置（同时更新世界矩阵）
    setPosition(x, y, z) {
        this.group.position.set(x, y, z);
        this.group.updateMatrixWorld(true);
    }

    // 克隆当前输送线配置
    cloneConfig() {
        return {
            conveyorLength: this.conveyorLength,
            conveyorWidth: this.conveyorWidth,
            conveyorHeight: this.conveyorHeight,
            conveyorAngle: this.conveyorAngle,
            drumRadius: this.drumRadius,
            drumSpeed: this.drumSpeed,
            guardrailColor: this.guardrailColor,
            liftTransferFlag: this.liftTransferFlag,
            liftTransferNum: this.liftTransferNum,
            liftTransferSequence: this.liftTransferSequence
        };
    }
}
