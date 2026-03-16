// 机械臂代码
import { BaseEquipment } from "./baseEquipment";
import * as THREE from "three";
import gsap from 'gsap';
import { v4 as uuidv4 } from 'uuid';
import { registerGhostBox, unregisterGhostBox } from '../manger/containerManager';

export default class RoboticArm extends BaseEquipment {
    // 静态几何体缓存，避免重复创建相同的几何体
    static geometryCache = {};

    // 获取缓存的几何体或创建新的几何体
    static getCachedGeometry(key, creator) {
        if (!this.geometryCache[key]) {
            this.geometryCache[key] = creator();
        }
        return this.geometryCache[key];
    }

    constructor(scene, config = {}) {
        const fullConfig = {
            equipmentType: "ROBOTICARM",
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0 },
            name: "RoboticArm",
            ...config
        };
        super(fullConfig);

        this.scene = scene;
        this.group = new THREE.Group();
        this.parts = {};
        this.bones = {};
        this._ghostBox = null; // 用于阻挡检测的幽灵箱子

        this.shareMaterials = {
            bracket: new THREE.MeshPhongMaterial({
                color: 0xFFFFFF,
                specular: 0xAAAAAA,
                side: THREE.DoubleSide
            }),
            base: new THREE.MeshPhongMaterial({
                color: 0xfe9154,
                specular: 0xAAAAAA,
                side: THREE.DoubleSide
            }),
            graspGripper: new THREE.MeshPhongMaterial({
                color: 0x8e8d8f,
                specular: 0xAAAAAA,
                side: THREE.DoubleSide
            }),
        }

        this.roboticArmColor = this.shareMaterials.base.color.getHex();// 机械臂颜色

        // 机械臂底座 bracket
        this.bracketLength = 3.5;
        this.bracketWidth = 3.5;
        this.bracketHeight = 3;

        // 基座
        this.baseRadius = 1.5;
        this.baseHeight = 1;

        // J1轴
        this.J1AxisRadiusTop = 1.47;
        this.J1AxisRadiusBottom = 1.5;
        this.J1AxisHeight = 0.24;

        // 肩部
        this.shouldersRadiusTop1 = 1.2;
        this.shouldersRadiusBottom1 = 1.44;
        this.shouldersHeight1 = 1.2;
        this.shouldersFrustumTopWidth = 3.6;
        this.shouldersFrustumBottomWidth = 3.2;
        this.shouldersFrustumTopLength = 1.5;
        this.shouldersFrustumBottomLength = 2.1;
        this.shouldersFrustumHeight = 0.24;
        this.shouldersRadiusTop2 = 0.9;
        this.shouldersRadiusBottom2 = 1.2;
        this.shouldersHeight2 = 0.3;

        // J2轴
        this.J2AxisRadius = 0.9;
        this.J2AxisHeight = 1.8;

        // 大臂
        this.upperArmWidth = 1.2;
        this.upperArmDepth = 1.2;
        this.upperArmHeight = 5.0;
        this.upperArmFrustumTopWidth = 2.4;
        this.upperArmFrustumBottomWidth = 3.0;
        this.upperArmFrustumTopLength = 0.9;
        this.upperArmFrustumBottomLength = 1.2;
        this.upperArmFrustumHeight = 0.24;
        this.upperArmRadiusTop1 = 0.45;
        this.upperArmRadiusBottom1 = 0.75;
        this.upperArmHeight1 = 0.3;

        // J3轴
        this.J3AxisRadius = 0.6;
        this.J3AxisHeight = 1.2;

        // 小臂
        this.lowerArmRadius = 0.6;
        this.lowerArmHeight = 1.5;

        // J4轴
        this.J4AxisLength = 1;
        this.J4AxisWidth = 1;
        this.J4AxisHeight = 4.1;

        // 腕部
        this.wristFrustumTopWidth = 1.2;
        this.wristFrustumBottomWidth = 1.8;
        this.wristFrustumTopLength = 0.7;
        this.wristFrustumBottomLength = 0.9;
        this.wristFrustumHeight = 0.24;

        this.wristRadiusTop = 0.4;
        this.wristRadiusBottom = 0.6;
        this.wristHeight = 0.26;

        // J5轴
        this.J5AxisRadius = 0.5;
        this.J5AxisHeight = 1;

        // 末端执行器
        this.endEffectorRadiusTop = 0.36;
        this.endEffectorRadiusBottom = 0.50;
        this.endEffectorHeight = 4;

        // 大转轴
        this.bigAxisRadius = 0.45;
        this.bigAxisHeight = 0.4;

        // J6轴
        this.j6AxisRadius = 0.4;
        this.j6AxisHeight = 0.3;

        // 吸附式抓手
        this.adsorptionGripperFlag = true;
        this.adsorptionGripperLength = 5;
        this.adsorptionGripperWidth = 3;
        this.adsorptionGripperHeight = 0.2;

        // 抓取式抓手
        this.graspGripperFlag = false;
        this.graspGripperLength = 6;
        this.graspGripperWidth = 4;
        this.graspGripperHeight = 0.4;
        this.gripperLength = 1;
        this.gripperHeight = 0.1;
        this.gripperWidth = 0.6;

        this.initialShoulderAngle = 0;
        this.initialElbowAngle = 40;
        this.initialWristAngle = 90;
        this.initialSmallAxisAngle = 0;

        this.initialJ1AxisAngle = 0;
        this.initialJ2AxisAngle = 31;
        this.initialJ3AxisAngle = 75;
        this.initialJ4AxisAngle = 0;
        this.initialJ5AxisAngle = 76;
        this.initialJ6AxisAngle = 0;

        // 机械臂角度
        this.roboticArmAngle = 0;

        this._axisAngles = {
            J1AxisAngle: null,
            J2AxisAngle: null,
            J3AxisAngle: null,
            J4AxisAngle: null,
            J5AxisAngle: null,
            J6AxisAngle: null
        };

        // 动作组
        this.actionGroup = {};

        this.preBracketHeight = this.bracketHeight;// 用于检测支架高度变化
        this.preLowerArmHeight = this.upperArmHeight;// 用于检测大臂长度变化
        this.preJ4AxisHeight = this.J4AxisHeight;// 用于检测小臂长度变化
        this.preEndEffectorHeight = this.endEffectorHeight;// 用于检测末端执行器高度变化
        this.preRoboticArmColor = this.roboticArmColor;// 用于检测颜色变化
        this.preRoboticArmAngle = this.roboticArmAngle;// 用于检测机械臂角度变化
        // 用于检测初始姿态是否改变
        this.preInitialJ1AxisAngle = this.initialJ1AxisAngle;
        this.preInitialJ2AxisAngle = this.initialJ2AxisAngle;
        this.preInitialJ3AxisAngle = this.initialJ3AxisAngle;
        this.preInitialJ4AxisAngle = this.initialJ4AxisAngle;
        this.preInitialJ5AxisAngle = this.initialJ5AxisAngle;
        this.preInitialJ6AxisAngle = this.initialJ6AxisAngle;

        this._initStructure();

        this.setInitialPose();
    }

    _initStructure() {
        // 创建各个部件
        this.parts.brackets = new THREE.Group();
        const bracket01 = this._createBracket01();
        const columnX = this.bracketLength / 2 - this.bracketLength / 8;
        const columnZ = this.bracketWidth / 2 - this.bracketWidth / 8;
        const bracketcolumn01 = this._createBracketcolumn(columnX, columnZ);
        const bracketcolumn02 = this._createBracketcolumn(-columnX, -columnZ);
        const bracketcolumn03 = this._createBracketcolumn(-columnX, columnZ);
        const bracketcolumn04 = this._createBracketcolumn(columnX, -columnZ);
        const crossbar01 = this._createBracketCrossbar(0, columnZ, 0);
        const crossbar02 = this._createBracketCrossbar(0, -columnZ, 0);
        const crossbar03 = this._createBracketCrossbar(columnX, 0, Math.PI / 2);
        const crossbar04 = this._createBracketCrossbar(0 - columnX, 0, Math.PI / 2);
        this.parts.brackets.add(bracket01, bracketcolumn01, bracketcolumn02, bracketcolumn03,
            bracketcolumn04, crossbar01, crossbar02, crossbar03, crossbar04);

        this.parts.bases = new THREE.Group();
        const base = this._createBase();
        this.parts.bases.add(base);

        this.parts.J1Axis = new THREE.Group();
        const J1Axis = this._createJ1Axis();
        this.parts.J1Axis.add(J1Axis);

        this.parts.shoulders = new THREE.Group();
        const shoulders1 = this._createShoulders1();
        const shoulders2 = this._createShoulders2(-(this.shouldersRadiusTop1 - this.J1AxisHeight * 2), Math.PI / 2);
        const shoulders3 = this._createShoulders2(this.shouldersRadiusTop1 - this.J1AxisHeight * 2, -Math.PI / 2);
        const shoulders4 = this._createShoulders4(-(this.shouldersRadiusTop1 - this.J1AxisHeight * 2), Math.PI / 2);
        const shoulders5 = this._createShoulders4(this.shouldersRadiusTop1 - this.J1AxisHeight * 2, -Math.PI / 2);
        this.parts.shoulders.add(shoulders1, shoulders2, shoulders3, shoulders4, shoulders5);

        this.parts.J2Axis = new THREE.Group();
        const J2Axis = this._createJ2Axis();
        this.parts.J2Axis.add(J2Axis);

        this.parts.upperArms = new THREE.Group();
        const upperArm1 = this._createupperArm1();
        const upperArm2 = this._createupperArm2(-(this.upperArmWidth / 2 + this.upperArmFrustumHeight / 2), Math.PI / 2);
        const upperArm3 = this._createupperArm2(this.upperArmWidth / 2 + this.upperArmFrustumHeight / 2, -Math.PI / 2);
        const upperArm4 = this._createupperArm3(-(this.upperArmRadiusTop1 + this.upperArmHeight1), Math.PI / 2);
        const upperArm5 = this._createupperArm3(this.upperArmRadiusTop1 + this.upperArmHeight1, -Math.PI / 2);
        this.parts.upperArms.add(upperArm1, upperArm2, upperArm3, upperArm4, upperArm5);

        this.parts.J3Axis = new THREE.Group();
        const J3Axis = this._createJ3Axis();
        this.parts.J3Axis.add(J3Axis);

        this.parts.lowerArms = new THREE.Group();
        const lowerArm1 = this._createLowerArm1();
        this.parts.lowerArms.add(lowerArm1);

        this.parts.J4Axis = new THREE.Group();
        const J4Axis01 = this._createJ4Axis01();
        this.parts.J4Axis.add(J4Axis01);

        this.parts.wrist = new THREE.Group();
        const wrist01 = this._createWrist01(-this.J4AxisWidth / 2 - this.wristFrustumHeight / 3, Math.PI / 2);
        const wrist02 = this._createWrist01(this.J4AxisWidth / 2 + this.wristFrustumHeight / 3, -Math.PI / 2);
        const wrist03 = this._createWrist02(this.J4AxisWidth / 2 + this.wristHeight / 2, -Math.PI / 2);
        const wrist04 = this._createWrist02(-this.J4AxisWidth / 2 - this.wristHeight / 2, Math.PI / 2);
        this.parts.wrist.add(wrist01, wrist02, wrist03, wrist04);

        this.parts.J5Axis = new THREE.Group();
        const J5Axis = this._createJ5Axis();
        this.parts.J5Axis.add(J5Axis);

        this.parts.endEffectors = new THREE.Group();
        const endEffector = this._createEndEffector();
        this.parts.endEffectors.add(endEffector);

        // 大转轴
        this.parts.bigAxis = new THREE.Group();
        const bigAxis = this._createBigAxis();
        this.parts.bigAxis.add(bigAxis);

        // 小转轴
        this.parts.J6Axis = new THREE.Group();
        const J6Axis = this._createJ6Axis();
        this.parts.J6Axis.add(J6Axis);

        // 吸附式抓手
        if (this.adsorptionGripperFlag) {
            this.parts.adsorptionGripper = new THREE.Group();
            const adsorptionGripper = this._createAdsorptionGripper();
            this.parts.adsorptionGripper.add(adsorptionGripper);
        }

        // 抓取式抓手
        if (this.graspGripperFlag) {
            this.parts.graspGripper = new THREE.Group();
            const graspGripper = this._createGraspGripper();
            const griperX = this.graspGripperLength / 2 - this.gripperHeight / 2;
            const griperY = this.gripperLength / 2 + this.graspGripperHeight / 2;
            const griperZ = this.graspGripperWidth / 2 - this.gripperWidth / 2
            const gripper01 = this._createGripper(griperX, griperY, griperZ);
            const gripper02 = this._createGripper(-griperX, griperY, griperZ);
            const gripper03 = this._createGripper(griperX, griperY, -griperZ);
            const gripper04 = this._createGripper(-griperX, griperY, -griperZ);
            const gripper05 = gripper01.clone();
            gripper05.rotation.y = Math.PI / 2;
            gripper05.position.set(griperX - this.gripperWidth / 2, griperY, griperZ + this.gripperWidth / 2);
            const gripper06 = gripper02.clone();
            gripper06.rotation.y = Math.PI / 2;
            gripper06.position.set(-griperX + this.gripperWidth / 2, griperY, griperZ + this.gripperWidth / 2);
            const gripper07 = gripper03.clone();
            gripper07.rotation.y = Math.PI / 2;
            gripper07.position.set(griperX - this.gripperWidth / 2, griperY, -griperZ - this.gripperWidth / 2);
            const gripper08 = gripper04.clone();
            gripper08.rotation.y = Math.PI / 2;
            gripper08.position.set(-griperX + this.gripperWidth / 2, griperY, -griperZ - this.gripperWidth / 2);
            this.parts.graspGripper.add(graspGripper, gripper01, gripper02, gripper03, gripper04, gripper05, gripper06, gripper07, gripper08);
        }

        // 重新构建骨骼层级 - 关键修改
        this.bones.bracket = new THREE.Group();
        this.bones.base = new THREE.Group();
        this.bones.J1AxisJoint = new THREE.Group(); // J1轴
        this.bones.shoulders = new THREE.Group();     // 肩部容器
        this.bones.J2AxisJoint = new THREE.Group();   // J2轴  
        this.bones.upperArm = new THREE.Group();     // 大臂容器
        this.bones.J3AxisJoint = new THREE.Group();   // J3轴
        this.bones.lowerArm = new THREE.Group();     // 小臂容器
        this.bones.J4AxisJoint = new THREE.Group();   // J4轴
        this.bones.wrist = new THREE.Group();         // 腕部容器
        this.bones.J5AxisJoint = new THREE.Group();   // J5轴
        this.bones.endEffector = new THREE.Group();  // 末端执行器容器
        this.bones.bigAxis = new THREE.Group();         // 大转轴容器
        this.bones.J6AxisJoint = new THREE.Group();        // 小转轴容器
        this.bones.gripper = new THREE.Group();        // 抓手容器

        // 设置层级关系

        // 基座
        this.bones.bracket.add(this.parts.brackets);

        // 基座连接着支架
        this.bones.bracket.add(this.bones.base);
        this.bones.base.add(this.parts.bases);
        this.parts.bases.position.set(0, this.bracketHeight, 0); // 调整到基座中心

        // J1轴位于基座上方
        this.bones.base.add(this.bones.J1AxisJoint);
        this.bones.J1AxisJoint.position.y = this.bracketHeight + this.baseHeight + this.J1AxisHeight / 2;
        this.bones.J1AxisJoint.add(this.parts.J1Axis);
        this.parts.J1Axis.position.y = 0; // 重置位置，由关节节点控制

        // 肩部连接着J1轴
        this.bones.J1AxisJoint.add(this.bones.shoulders);
        this.bones.shoulders.add(this.parts.shoulders);
        this.parts.shoulders.position.y = this.shouldersHeight1 / 2; // 调整到大臂中心

        // J2轴连接着肩部
        this.bones.shoulders.add(this.bones.J2AxisJoint);
        this.bones.J2AxisJoint.position.y = this.parts.shoulders.position.y + this.shouldersFrustumBottomWidth; // 定位到大臂末端
        this.bones.J2AxisJoint.add(this.parts.J2Axis);
        this.parts.J2Axis.position.set(0, 0, 0);

        // 大臂连接着J2轴
        this.bones.J2AxisJoint.add(this.bones.upperArm);
        this.bones.upperArm.add(this.parts.upperArms);
        this.parts.upperArms.position.y = this.upperArmHeight / 2; // 调整到大臂中心

        // J3轴连接着大臂末端
        this.bones.upperArm.add(this.bones.J3AxisJoint);
        this.bones.J3AxisJoint.position.y = this.upperArmHeight + this.upperArmFrustumBottomLength + this.upperArmRadiusBottom1; // 定位到小臂末端
        this.bones.J3AxisJoint.add(this.parts.J3Axis);
        this.parts.J3Axis.position.set(0, 0, 0);

        // 小臂连接着J3轴
        this.bones.J3AxisJoint.add(this.bones.lowerArm);
        this.bones.lowerArm.add(this.parts.lowerArms);
        this.parts.lowerArms.position.y = this.lowerArmHeight / 2; // 调整到小臂中心

        // J4轴连接着小臂末端
        this.bones.lowerArm.add(this.bones.J4AxisJoint);
        this.bones.J4AxisJoint.position.y = this.lowerArmHeight + this.J4AxisHeight / 2; // 定位到小臂末端
        this.bones.J4AxisJoint.add(this.parts.J4Axis);
        this.parts.J4Axis.position.set(0, 0, 0);

        // 腕部连接着J4轴
        this.bones.J4AxisJoint.add(this.bones.wrist);
        this.bones.wrist.add(this.parts.wrist);
        this.parts.wrist.position.y = this.J4AxisHeight / 2; // 调整到J4轴末端

        // J5轴连接着腕部
        this.bones.wrist.add(this.bones.J5AxisJoint);
        this.bones.J5AxisJoint.position.y = this.J4AxisHeight / 2 + this.wristFrustumHeight + this.wristHeight * 2; // 定位到腕部末端
        this.bones.J5AxisJoint.add(this.parts.J5Axis);
        this.parts.J5Axis.position.set(0, 0, 0);

        // 末端执行器连接着J5轴
        this.bones.J5AxisJoint.add(this.bones.endEffector);
        this.bones.endEffector.add(this.parts.endEffectors);
        this.parts.endEffectors.position.y = this.endEffectorHeight / 2; // 调整到末端执行器中心

        // 大转轴连接着末端执行器
        this.bones.endEffector.add(this.bones.bigAxis);
        this.bones.bigAxis.add(this.parts.bigAxis);
        this.parts.bigAxis.position.y = this.endEffectorHeight; // 调整到末端执行器末端

        // J6轴连接着大转轴
        this.bones.bigAxis.add(this.bones.J6AxisJoint);
        this.bones.J6AxisJoint.add(this.parts.J6Axis);
        this.parts.J6Axis.position.y = this.endEffectorHeight + this.bigAxisHeight / 2; // 调整到末端执行器末端

        // 抓手连接着小转轴
        this.bones.J6AxisJoint.add(this.bones.gripper);
        if (this.adsorptionGripperFlag) {
            this.bones.gripper.add(this.parts.adsorptionGripper);
            this.parts.adsorptionGripper.position.set(0, this.endEffectorHeight + this.bigAxisHeight, 0); // 调整到末端执行器末端

        } else if (this.graspGripperFlag) {
            this.bones.gripper.add(this.parts.graspGripper);
            this.parts.graspGripper.position.set(0, this.endEffectorHeight + this.bigAxisHeight + this.graspGripperHeight / 2, 0); // 调整到末端执行器末端
        }

        this.group.add(this.bones.bracket);

        this.group.userData.bracketHeight = this.bracketHeight;// 支架高度
        this.group.userData.upperArmHeight = this.upperArmHeight;// 大臂长度
        this.group.userData.J4AxisHeight = this.J4AxisHeight;// 小臂长度
        this.group.userData.endEffectorHeight = this.endEffectorHeight;// 末端执行器高度
        this.group.userData.roboticArmColor = this.roboticArmColor;// 颜色
        this.group.name = "roboticArm";
        this.scene.add(this.group);

        this.setPose({
            j1AxisAngle: this._axisAngles.J1AxisAngle,
            j2AxisAngle: this._axisAngles.J2AxisAngle,
            j3AxisAngle: this._axisAngles.J3AxisAngle,
            j4AxisAngle: this._axisAngles.J4AxisAngle,
            j5AxisAngle: this._axisAngles.J5AxisAngle,
            j6AxisAngle: this._axisAngles.J6AxisAngle
        });
    }

    updateParameters(params) {
        if (params.bracketHeight !== undefined) {
            this.bracketHeight = params.bracketHeight;
        }
        if (params.upperArmHeight !== undefined) {
            this.upperArmHeight = params.upperArmHeight;
        }
        if (params.J4AxisHeight !== undefined) {
            this.J4AxisHeight = params.J4AxisHeight;
        }
        if (params.endEffectorHeight !== undefined) {
            this.endEffectorHeight = params.endEffectorHeight;
        }
        if (params.initialJ1AxisAngle !== undefined) {
            this.initialJ1AxisAngle = params.initialJ1AxisAngle;
        }
        if (params.initialJ2AxisAngle !== undefined) {
            this.initialJ2AxisAngle = params.initialJ2AxisAngle;
        }
        if (params.initialJ3AxisAngle !== undefined) {
            this.initialJ3AxisAngle = params.initialJ3AxisAngle;
        }
        if (params.initialJ4AxisAngle !== undefined) {
            this.initialJ4AxisAngle = params.initialJ4AxisAngle;
        }
        if (params.initialJ5AxisAngle !== undefined) {
            this.initialJ5AxisAngle = params.initialJ5AxisAngle;
        }
        if (params.initialJ6AxisAngle !== undefined) {
            this.initialJ6AxisAngle = params.initialJ6AxisAngle;
        }
        if (params.actionGroup !== undefined) {
            this.actionGroup = params.actionGroup;
        }
        if (params.roboticArmColor !== undefined) {
            this.roboticArmColor = params.roboticArmColor;
            this.shareMaterials.base.color.set(params.roboticArmColor);
            this.shareMaterials.graspGripper.color.set(params.roboticArmColor);
        }

        // 触发结构重建
        this._updateAllStructure();

        this.setInitialPose();

        this.preBaseHeight = this.baseHeight;
        this.preUpperArmHeight = this.upperArmHeight;
        this.preEndEffectorHeight = this.endEffectorHeight;
        this.preJ4AxisHeight = this.J4AxisHeight;
        this.preRoboticArmColor = this.roboticArmColor;
        this.preInitialJ1AxisAngle = this._axisAngles.J1AxisAngle;
        this.preInitialJ2AxisAngle = this._axisAngles.J2AxisAngle;
        this.preInitialJ3AxisAngle = this._axisAngles.J3AxisAngle;
        this.preInitialJ4AxisAngle = this._axisAngles.J4AxisAngle;
        this.preInitialJ5AxisAngle = this._axisAngles.J5AxisAngle;
        this.preInitialJ6AxisAngle = this._axisAngles.J6AxisAngle;
    }

    // 在线修改方法
    update() {
        // 检测初始姿态是否改变
        if (this.initialJ1AxisAngle !== this.preInitialJ1AxisAngle ||
            this.initialJ2AxisAngle !== this.preInitialJ2AxisAngle ||
            this.initialJ3AxisAngle !== this.preInitialJ3AxisAngle ||
            this.initialJ4AxisAngle !== this.preInitialJ4AxisAngle ||
            this.initialJ5AxisAngle !== this.preInitialJ5AxisAngle ||
            this.initialJ6AxisAngle !== this.preInitialJ6AxisAngle) {
            this.setInitialPose();
            this.preInitialJ1AxisAngle = this.initialJ1AxisAngle;
            this.preInitialJ2AxisAngle = this.initialJ2AxisAngle;
            this.preInitialJ3AxisAngle = this.initialJ3AxisAngle;
            this.preInitialJ4AxisAngle = this.initialJ4AxisAngle;
            this.preInitialJ5AxisAngle = this.initialJ5AxisAngle;
            this.preInitialJ6AxisAngle = this.initialJ6AxisAngle;
        }

        // 检测支架高度
        if (this.bracketHeight !== this.preBracketHeight) {
            this._updateAllStructure();
            this.preBracketHeight = this.bracketHeight;
        }

        // 检测大臂长度
        if (this.upperArmHeight !== this.preUpperArmHeight) {
            this._updateAllStructure();
            this.preUpperArmHeight = this.upperArmHeight;
        }

        // 检测小臂长度
        if (this.J4AxisHeight !== this.preJ4AxisHeight) {
            this._updateAllStructure();
            this.preJ4AxisHeight = this.J4AxisHeight;
        }

        // 检测末端执行器高度
        if (this.endEffectorHeight !== this.preEndEffectorHeight) {
            this._updateAllStructure();
            this.preEndEffectorHeight = this.endEffectorHeight;
        }

        // 检测机械臂颜色修改
        if (this.roboticArmColor !== this.preRoboticArmColor) {
            this.shareMaterials.base.color.set(this.roboticArmColor);
            // this.shareMaterials.graspGripper.color.set(this.roboticArmColor);
            this.preRoboticArmColor = this.roboticArmColor;
        }

        // 检测机械臂角度修改
        if (this.roboticArmAngle !== this.preRoboticArmAngle) {
            this.group.rotation.y = Math.PI * (this.roboticArmAngle / 180);
            this.preRoboticArmAngle = this.roboticArmAngle;
        }
    }

    // 创建机械臂底座 bracket
    _createBracket01() {
        const key = `bracket01_${this.bracketLength}_${this.bracketHeight}_${this.bracketWidth}`;
        const BracketGeometry = RoboticArm.getCachedGeometry(key, () => {
            return new THREE.BoxGeometry(this.bracketLength, this.bracketHeight / 8, this.bracketWidth);
        });
        const bracket = new THREE.Mesh(BracketGeometry, this.shareMaterials.bracket);
        bracket.position.set(0, this.bracketHeight, 0);
        return bracket;
    }

    // 创建机械臂底座的立柱 bracket
    _createBracketcolumn(x, z) {
        const key = `bracketcolumn_${this.bracketLength}_${this.bracketHeight}_${this.bracketWidth}`;
        const BracketGeometry = RoboticArm.getCachedGeometry(key, () => {
            return new THREE.BoxGeometry(this.bracketLength / 8, this.bracketHeight, this.bracketWidth / 8);
        });
        const bracket = new THREE.Mesh(BracketGeometry, this.shareMaterials.bracket);
        bracket.position.set(x, this.bracketHeight / 2, z);
        return bracket;
    }

    // 创建 bracket 交叉栏
    _createBracketCrossbar(x, z, rotationY) {
        const key = `bracketcrossbar_${this.bracketLength}_${this.bracketHeight}_${this.bracketWidth}`;
        const CrossbarGeometry = RoboticArm.getCachedGeometry(key, () => {
            return new THREE.BoxGeometry(this.bracketLength - this.bracketLength / 8, this.bracketHeight / 16, this.bracketWidth / 8);
        });
        const crossbar = new THREE.Mesh(CrossbarGeometry, this.shareMaterials.bracket);
        crossbar.position.set(x, this.bracketHeight / 4, z);
        crossbar.rotation.set(0, rotationY, 0);
        return crossbar;
    }

    // 创建基座
    _createBase() {
        const BaseGeometry = new THREE.CylinderGeometry(this.baseRadius, this.baseRadius, this.baseHeight, 32, 16);
        const base = new THREE.Mesh(BaseGeometry, this.shareMaterials.base);
        base.position.set(0, this.baseHeight / 2, 0);
        return base;
    }

    // 创建J1轴
    _createJ1Axis() {
        const ShoulderGeometry = new THREE.CylinderGeometry(this.J1AxisRadiusTop, this.J1AxisRadiusBottom, this.J1AxisHeight, 32, 16);
        const shoulder = new THREE.Mesh(ShoulderGeometry, this.shareMaterials.base);
        shoulder.position.set(0, 0, 0); // 位置由关节节点控制
        return shoulder;
    }

    // 创建肩部
    _createShoulders1() {
        const ShoulderGeometry = new THREE.CylinderGeometry(this.shouldersRadiusTop1, this.shouldersRadiusBottom1, this.shouldersHeight1, 32, 16);
        const shoulder = new THREE.Mesh(ShoulderGeometry, this.shareMaterials.base);
        shoulder.position.set(0, 0, 0); // 位置由容器控制
        return shoulder;
    }

    // 创建肩部
    _createShoulders2(x, rotationZ) {
        const ShoulderGeometry = new THREE.CylinderGeometry(this.shouldersRadiusTop2, this.shouldersRadiusBottom2, this.shouldersHeight2, 32, 16);
        const shoulder = new THREE.Mesh(ShoulderGeometry, this.shareMaterials.base);
        shoulder.rotation.set(0, 0, rotationZ);
        shoulder.position.set(x, this.shouldersFrustumBottomWidth, 0);
        return shoulder;
    }

    // 创建肩部4
    _createShoulders4(x, rotationZ) {
        const ShoulderGeometry = this.createFrustumGeometry(this.shouldersFrustumTopWidth, this.shouldersFrustumTopLength, this.shouldersFrustumBottomWidth, this.shouldersFrustumBottomLength, this.shouldersFrustumHeight);
        const shoulder = new THREE.Mesh(ShoulderGeometry, this.shareMaterials.base);
        shoulder.rotation.set(0, 0, rotationZ);
        shoulder.position.set(x, this.shouldersHeight2 - this.shouldersRadiusTop2 + this.shouldersFrustumBottomWidth / 2, 0);
        return shoulder;
    }

    // 手动定义四棱台几何体
    createFrustumGeometry(topWidth, topLength, bottomWidth, bottomLength, height) {
        const geometry = new THREE.BufferGeometry();

        // 上底面顶点
        const topVertices = [
            new THREE.Vector3(-topWidth / 2, height / 2, -topLength / 2),
            new THREE.Vector3(topWidth / 2, height / 2, -topLength / 2),
            new THREE.Vector3(topWidth / 2, height / 2, topLength / 2),
            new THREE.Vector3(-topWidth / 2, height / 2, topLength / 2)
        ];

        // 下底面顶点
        const bottomVertices = [
            new THREE.Vector3(-bottomWidth / 2, -height / 2, -bottomLength / 2),
            new THREE.Vector3(bottomWidth / 2, -height / 2, -bottomLength / 2),
            new THREE.Vector3(bottomWidth / 2, -height / 2, bottomLength / 2),
            new THREE.Vector3(-bottomWidth / 2, -height / 2, bottomLength / 2)
        ];

        // 合并顶点
        const vertices = [...topVertices, ...bottomVertices];
        const positions = new Float32Array(vertices.length * 3);
        vertices.forEach((v, i) => {
            positions[i * 3] = v.x;
            positions[i * 3 + 1] = v.y;
            positions[i * 3 + 2] = v.z;
        });
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        // 定义面索引
        const indices = [
            0, 1, 2, 0, 2, 3,  // 上底面
            4, 5, 6, 4, 6, 7,  // 下底面
            0, 1, 5, 0, 5, 4,  // 后侧面
            1, 2, 6, 1, 6, 5,  // 右侧面
            2, 3, 7, 2, 7, 6,  // 前侧面
            3, 0, 4, 3, 4, 7   // 左侧面
        ];
        geometry.setIndex(new THREE.Uint32BufferAttribute(indices, 1));

        // 计算法向量
        geometry.computeVertexNormals();
        return geometry;
    }

    // 创建J2轴
    _createJ2Axis() {
        const J2AxisGeometry = new THREE.CylinderGeometry(this.J2AxisRadius, this.J2AxisRadius, this.J2AxisHeight, 100, 150);
        const J2Axis = new THREE.Mesh(J2AxisGeometry, this.shareMaterials.base);
        J2Axis.rotation.set(0, 0, Math.PI / 2);
        J2Axis.position.set(0, 0, 0); // 位置由关节节点控制
        return J2Axis;
    }

    // 创建大臂1
    _createupperArm1() {
        // 创建适当分辨率的长方体几何体
        const upperArmGeometry = new THREE.BoxGeometry(this.upperArmWidth, this.upperArmHeight, this.upperArmDepth, 8, 8, 8);

        // 获取几何体的顶点位置
        const positions = upperArmGeometry.attributes.position;

        // 圆角半径，确保不超过最小半边长的一半
        const minDimension = Math.min(this.upperArmWidth, this.upperArmHeight, this.upperArmDepth);
        const radius = Math.min(0.18, minDimension / 4); // 安全的圆角半径

        // 计算长方体各维度的半长
        const halfWidth = this.upperArmWidth / 2;
        const halfHeight = this.upperArmHeight / 2;
        const halfLength = this.upperArmDepth / 2;

        // 对每个顶点进行圆角处理
        for (let i = 0; i < positions.count; i++) {
            // 获取顶点坐标
            const vertexX = positions.getX(i);
            const vertexY = positions.getY(i);
            const vertexZ = positions.getZ(i);

            // 计算顶点在每个维度上超出圆角区域的距离
            const dx = Math.abs(vertexX) - (halfWidth - radius);
            const dy = Math.abs(vertexY) - (halfHeight - radius);
            const dz = Math.abs(vertexZ) - (halfLength - radius);

            // 如果顶点在圆角区域内
            if (dx > 0 || dy > 0 || dz > 0) {
                // 确定顶点所在的圆角区域（长方体的面、边或角）
                let vx = vertexX;
                let vy = vertexY;
                let vz = vertexZ;

                // 如果在X方向超出圆角区域
                if (dx > 0) {
                    vx = Math.sign(vertexX) * (halfWidth - radius);
                }

                // 如果在Y方向超出圆角区域
                if (dy > 0) {
                    vy = Math.sign(vertexY) * (halfHeight - radius);
                }

                // 如果在Z方向超出圆角区域
                if (dz > 0) {
                    vz = Math.sign(vertexZ) * (halfLength - radius);
                }

                // 计算从圆角圆心到顶点的向量
                const nx = vertexX - vx;
                const ny = vertexY - vy;
                const nz = vertexZ - vz;
                const length = Math.sqrt(nx * nx + ny * ny + nz * nz);

                // 如果长度大于0，进行圆角处理
                if (length > 0) {
                    const ratio = radius / length;
                    positions.setXYZ(
                        i,
                        vx + nx * ratio,
                        vy + ny * ratio,
                        vz + nz * ratio
                    );
                }
            }
        }

        // 更新几何体的法线和边界信息
        upperArmGeometry.computeVertexNormals();

        const upperArm = new THREE.Mesh(upperArmGeometry, this.shareMaterials.base);
        upperArm.position.set(0, 0, 0); // 位置由容器控制
        return upperArm;
    }

    // 创建大臂2
    _createupperArm2(x, rotationZ) {
        const lowerArmGeometry = this.createFrustumGeometry(this.upperArmFrustumTopWidth, this.upperArmFrustumTopLength, this.upperArmFrustumBottomWidth, this.upperArmFrustumBottomLength, this.upperArmFrustumHeight);
        const upperArm = new THREE.Mesh(lowerArmGeometry, this.shareMaterials.base);
        upperArm.rotation.set(0, 0, rotationZ);
        upperArm.position.set(x, this.upperArmHeight / 2 + this.upperArmFrustumBottomLength / 2, 0);
        return upperArm;
    }

    // 创建大臂3
    _createupperArm3(x, rotationZ) {
        const lowerArmGeometry = new THREE.CylinderGeometry(this.upperArmRadiusTop1, this.upperArmRadiusBottom1, this.upperArmHeight1, 32, 16);
        const upperArm = new THREE.Mesh(lowerArmGeometry, this.shareMaterials.base);
        upperArm.rotation.set(0, 0, rotationZ);
        upperArm.position.set(x, this.upperArmHeight / 2 + this.upperArmFrustumBottomLength + this.upperArmRadiusBottom1, 0);
        return upperArm;
    }

    // 创建J3轴
    _createJ3Axis() {
        const wristGeometry = new THREE.CylinderGeometry(this.J3AxisRadius, this.J3AxisRadius, this.J3AxisHeight, 32, 16);
        const wrist = new THREE.Mesh(wristGeometry, this.shareMaterials.base);
        wrist.rotation.set(0, 0, Math.PI / 2);
        wrist.position.set(0, 0, 0); // 位置由关节节点控制
        return wrist;
    }

    // 创建小臂1
    _createLowerArm1() {
        const lowerArmGeometry = new THREE.CylinderGeometry(this.lowerArmRadius, this.lowerArmRadius, this.lowerArmHeight, 32, 16);
        const lowerArm = new THREE.Mesh(lowerArmGeometry, this.shareMaterials.base);
        // lowerArm.rotation.set(0, 0, rotationZ);
        // lowerArm.position.set(x, this.lowerArmHeight / 2 + this.lowerArmRadiusBottom1, 0);
        return lowerArm;
    }

    // 创建J4轴
    _createJ4Axis01() {
        // 创建工业机械臂风格的平滑长方体关节形状
        const radius = 0.18; // 圆角半径

        // 创建适当分辨率的长方体几何体
        const J4AxisGeometry = new THREE.BoxGeometry(this.J4AxisWidth, this.J4AxisHeight, this.J4AxisLength, 8, 8, 8);

        // 获取几何体的顶点位置
        const positions = J4AxisGeometry.attributes.position;

        // 计算长方体各维度的半长
        const halfWidth = this.J4AxisWidth / 2;
        const halfHeight = this.J4AxisHeight / 2;
        const halfLength = this.J4AxisLength / 2;

        // 对每个顶点进行圆角处理
        for (let i = 0; i < positions.count; i++) {
            // 获取顶点坐标
            const vertexX = positions.getX(i);
            const vertexY = positions.getY(i);
            const vertexZ = positions.getZ(i);

            // 计算顶点在每个维度上超出圆角区域的距离
            const dx = Math.abs(vertexX) - (halfWidth - radius);
            const dy = Math.abs(vertexY) - (halfHeight - radius);
            const dz = Math.abs(vertexZ) - (halfLength - radius);

            // 如果顶点在圆角区域内
            if (dx > 0 || dy > 0 || dz > 0) {
                // 确定顶点所在的圆角区域（长方体的面、边或角）
                let vx = vertexX;
                let vy = vertexY;
                let vz = vertexZ;

                // 如果在X方向超出圆角区域
                if (dx > 0) {
                    vx = Math.sign(vertexX) * (halfWidth - radius);
                }

                // 如果在Y方向超出圆角区域
                if (dy > 0) {
                    vy = Math.sign(vertexY) * (halfHeight - radius);
                }

                // 如果在Z方向超出圆角区域
                if (dz > 0) {
                    vz = Math.sign(vertexZ) * (halfLength - radius);
                }

                // 计算从圆角圆心到顶点的向量
                const nx = vertexX - vx;
                const ny = vertexY - vy;
                const nz = vertexZ - vz;
                const length = Math.sqrt(nx * nx + ny * ny + nz * nz);

                // 如果长度大于0，进行圆角处理
                if (length > 0) {
                    const ratio = radius / length;
                    positions.setXYZ(
                        i,
                        vx + nx * ratio,
                        vy + ny * ratio,
                        vz + nz * ratio
                    );
                }
            }
        }

        // 更新几何体的法线
        J4AxisGeometry.computeVertexNormals();

        // 创建网格
        const J4Axis = new THREE.Mesh(J4AxisGeometry, this.shareMaterials.base);
        J4Axis.rotation.set(0, 0, 0);
        J4Axis.position.set(0, 0, 0); // 位置由关节节点控制
        return J4Axis;
    }

    // 创建腕部
    _createWrist01(x, rototionZ) {
        const J4AxisGeometry = this.createFrustumGeometry(this.wristFrustumTopWidth, this.wristFrustumTopLength, this.wristFrustumBottomWidth, this.wristFrustumBottomLength, this.wristFrustumHeight);
        const J4Axis = new THREE.Mesh(J4AxisGeometry, this.shareMaterials.base);
        J4Axis.rotation.set(0, 0, rototionZ);
        J4Axis.position.set(x, this.wristFrustumHeight / 2, 0); // 位置由关节节点控制
        return J4Axis;
    }

    // 创建腕部
    _createWrist02(x, rotationZ) {
        const wristGeometry = new THREE.CylinderGeometry(this.wristRadiusTop, this.wristRadiusBottom, this.wristHeight, 32, 16);
        const wrist = new THREE.Mesh(wristGeometry, this.shareMaterials.base);
        wrist.rotation.set(0, 0, rotationZ);
        wrist.position.set(x, this.wristFrustumHeight + this.wristHeight * 2, 0);
        return wrist;
    }

    // 创建J5轴
    _createJ5Axis() {
        const J5AxisGeometry = new THREE.CylinderGeometry(this.J5AxisRadius, this.J5AxisRadius, this.J5AxisHeight, 32, 16);
        const J5Axis = new THREE.Mesh(J5AxisGeometry, this.shareMaterials.base);
        J5Axis.rotation.set(0, 0, Math.PI / 2);
        J5Axis.position.set(0, 0, 0); // 位置由关节节点控制
        return J5Axis;
    }

    // 创建末端执行器
    _createEndEffector() {
        const endEffectorGeometry = new THREE.CylinderGeometry(this.endEffectorRadiusTop, this.endEffectorRadiusBottom, this.endEffectorHeight, 32, 16);
        const endEffector = new THREE.Mesh(endEffectorGeometry, this.shareMaterials.base);
        endEffector.position.set(0, 0, 0); // 位置由容器控制
        return endEffector;
    }

    // 创建大转轴
    _createBigAxis() {
        const axisGeometry = new THREE.CylinderGeometry(this.bigAxisRadius, this.bigAxisRadius, this.bigAxisHeight, 32, 16);
        const bigAxis = new THREE.Mesh(axisGeometry, this.shareMaterials.bracket);
        bigAxis.position.set(0, 0, 0); // 位置由关节节点控制
        return bigAxis;
    }

    // 创建J6轴
    _createJ6Axis() {
        const axisGeometry = new THREE.CylinderGeometry(this.j6AxisRadius, this.j6AxisRadius, this.j6AxisHeight, 32, 16);
        const j6Axis = new THREE.Mesh(axisGeometry, this.shareMaterials.bracket);
        j6Axis.position.set(0, 0, 0); // 位置由关节节点控制
        return j6Axis;
    }

    // 吸附式抓手
    _createAdsorptionGripper() {
        const gripperGeometry = new THREE.BoxGeometry(this.adsorptionGripperLength, this.adsorptionGripperHeight, this.adsorptionGripperWidth);
        const adsorptionGripper = new THREE.Mesh(gripperGeometry, this.shareMaterials.bracket);
        adsorptionGripper.position.set(0, 0, 0); // 位置由关节节点控制
        return adsorptionGripper;
    }

    // 抓取式抓手
    _createGraspGripper() {
        const gripperGeometry = new THREE.BoxGeometry(this.graspGripperLength, this.graspGripperHeight, this.graspGripperWidth);
        const graspGripper = new THREE.Mesh(gripperGeometry, this.shareMaterials.bracket);
        graspGripper.position.set(0, 0, 0); // 位置由关节节点控制
        return graspGripper;
    }

    // 创建抓取式抓手的抓取点
    _createGripper(x, y, z) {
        const pointGeometry = new THREE.BoxGeometry(this.gripperHeight, this.gripperLength, this.gripperWidth);
        const graspPoint = new THREE.Mesh(pointGeometry, this.shareMaterials.graspGripper);
        graspPoint.position.set(x, y, z); // 位置由关节节点控制
        return graspPoint;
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
        this.group.remove(this.bones.bracket);// 框架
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

    // 控制J1轴旋转
    rotateJ1Axis(angle) {
        this.bones.J1AxisJoint.rotation.y = Math.PI * (angle / 180); // 绕Y轴旋转
        this._axisAngles.J1AxisAngle = angle;
    }

    // 控制J2轴旋转
    rotateJ2Axis(angle) {
        this.bones.J2AxisJoint.rotation.x = Math.PI * (angle / 180); // 绕X轴旋转
        this._axisAngles.J2AxisAngle = angle;
    }

    // 控制J3轴旋转
    rotateJ3Axis(angle) {
        this.bones.J3AxisJoint.rotation.x = Math.PI * (angle / 180); // 绕X轴旋转
        this._axisAngles.J3AxisAngle = angle;
    }

    // 控制J4轴旋转
    rotateJ4Axis(angle) {
        this.bones.J4AxisJoint.rotation.y = Math.PI * (angle / 180); // 绕X轴旋转
        this._axisAngles.J4AxisAngle = angle;
    }

    // 控制J5轴旋转
    rotateJ5Axis(angle) {
        this.bones.J5AxisJoint.rotation.x = Math.PI * (angle / 180); // 绕Y轴旋转
        this._axisAngles.J5AxisAngle = angle;
    }

    // 控制J6轴旋转
    rotateJ6Axis(angle) {
        this.bones.J6AxisJoint.rotation.y = Math.PI * (angle / 180); // 绕X轴旋转
        this._axisAngles.J6AxisAngle = angle;
    }

    setPose(pose) {
        if (pose.j1AxisAngle !== undefined) this.rotateJ1Axis(pose.j1AxisAngle);
        if (pose.j2AxisAngle !== undefined) this.rotateJ2Axis(pose.j2AxisAngle);
        if (pose.j3AxisAngle !== undefined) this.rotateJ3Axis(pose.j3AxisAngle);
        if (pose.j4AxisAngle !== undefined) this.rotateJ4Axis(pose.j4AxisAngle);
        if (pose.j5AxisAngle !== undefined) this.rotateJ5Axis(pose.j5AxisAngle);
        if (pose.j6AxisAngle !== undefined) this.rotateJ6Axis(pose.j6AxisAngle);
    }

    // ========== GSAP 动画接口 ==========

    // 获取J1轴角度（用于 GSAP 控制）
    get J1AxisAngle() {
        return (this.bones.J1AxisJoint.rotation.y * 180) / Math.PI;
    }

    // 设置J1轴角度（GSAP 会调用 setter）
    set J1AxisAngle(value) {
        this.bones.J1AxisJoint.rotation.y = (value * Math.PI) / 180;
    }

    // 获取J1轴角度（用于 GSAP 控制）
    get J2AxisAngle() {
        return (this.bones.J2AxisJoint.rotation.x * 180) / Math.PI;
    }

    // 设置J2轴角度（GSAP 会调用 setter）
    set J2AxisAngle(value) {
        this.bones.J2AxisJoint.rotation.x = (value * Math.PI) / 180;
    }

    // 获取J3轴角度（用于 GSAP 控制）
    get J3AxisAngle() {
        return (this.bones.J3AxisJoint.rotation.x * 180) / Math.PI;
    }

    // 设置J3轴角度（GSAP 会调用 setter）
    set J3AxisAngle(value) {
        this.bones.J3AxisJoint.rotation.x = (value * Math.PI) / 180;
    }

    // 获取J4轴角度（用于 GSAP 控制）
    get J4AxisAngle() {
        return (this.bones.J4AxisJoint.rotation.y * 180) / Math.PI;
    }

    // 设置J4轴角度（GSAP 会调用 setter）
    set J4AxisAngle(value) {
        this.bones.J4AxisJoint.rotation.y = (value * Math.PI) / 180;
    }

    // 获取J5轴角度（用于 GSAP 控制）
    get J5AxisAngle() {
        return (this.bones.J5AxisJoint.rotation.x * 180) / Math.PI;
    }

    // 设置J5轴角度（GSAP 会调用 setter）
    set J5AxisAngle(value) {
        this.bones.J5AxisJoint.rotation.x = (value * Math.PI) / 180;
    }

    // 获取J6轴角度（用于 GSAP 控制）
    get J6AxisAngle() {
        return (this.bones.J6AxisJoint.rotation.y * 180) / Math.PI;
    }

    // 设置J6轴角度（GSAP 会调用 setter）
    set J6AxisAngle(value) {
        this.bones.J6AxisJoint.rotation.y = (value * Math.PI) / 180;
    }

    setInitialPose() {
        this.setPose({
            j1AxisAngle: this.initialJ1AxisAngle,
            j2AxisAngle: this.initialJ2AxisAngle,
            j3AxisAngle: this.initialJ3AxisAngle,
            j4AxisAngle: this.initialJ4AxisAngle,
            j5AxisAngle: this.initialJ5AxisAngle,
            j6AxisAngle: this.initialJ6AxisAngle
        });
        this.group.userData.initialJ1AxisAngle = this.initialJ1AxisAngle;
        this.group.userData.initialJ2AxisAngle = this.initialJ2AxisAngle;
        this.group.userData.initialJ3AxisAngle = this.initialJ3AxisAngle;
        this.group.userData.initialJ4AxisAngle = this.initialJ4AxisAngle;
        this.group.userData.initialJ5AxisAngle = this.initialJ5AxisAngle;
        this.group.userData.initialJ6AxisAngle = this.initialJ6AxisAngle;
    }

    // 使用 GSAP 控制J1轴旋转
    gsapRotateJ1Axis(targetAngle, duration = 0.3, ease = "power1.inOut") {
        return gsap.to(this, {
            J1AxisAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }

    // 使用 GSAP 控制J2轴旋转
    gsapRotateJ2Axis(targetAngle, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            J2AxisAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }

    // 使用 GSAP 控制J3轴旋转
    gsapRotateJ3Axis(targetAngle, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            J3AxisAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }

    // 使用 GSAP 控制J4轴旋转
    gsapRotateJ4Axis(targetAngle, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            J4AxisAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }

    // 使用 GSAP 控制J5轴旋转
    gsapRotateJ5Axis(targetAngle, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            J5AxisAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }

    // 使用 GSAP 控制J6轴旋转
    gsapRotateJ6Axis(targetAngle, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            J6AxisAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }

    // 使用 GSAP 控制多个关节同时运动
    gsapSetPose(pose, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            J1AxisAngle: pose.J1AxisAngle,
            J2AxisAngle: pose.J2AxisAngle,
            J3AxisAngle: pose.J3AxisAngle,
            J4AxisAngle: pose.J4AxisAngle,
            J5AxisAngle: pose.J5AxisAngle,
            J6AxisAngle: pose.J6AxisAngle,
            duration: duration,
            ease: ease
        });
    }

    // 吸附箱子到机械臂抓手上
    attachBox(box) {
        if (!box || (!this.parts.adsorptionGripper && !this.parts.graspGripper)) {
            console.warn("无法吸附: 箱子或抓手不存在");
            return;
        }

        // 获取当前正在“承载”的抓手
        const gripper = this.parts.adsorptionGripper || this.parts.graspGripper;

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

        // 添加到抓手组  ——自动跟随抓手移动
        gripper.add(box);

        // 将之前的世界变换转换为当前父对象（抓手）下的局部变换
        gripper.updateMatrixWorld();
        const invParentMatrix = new THREE.Matrix4().copy(gripper.matrixWorld).invert();
        box.matrix.copy(invParentMatrix.multiply(worldMatrix));
        box.matrix.decompose(box.position, box.quaternion, box.scale);

        // 可选：微调相对位置，让箱子位于抓手中央
        box.position.set(0, box.userData.height, 0);

        this._currentBox = box;

        return box;
    }

    // 释放箱子
    releaseBox(targetWorldPosition = null, targetWorldQuaternion = null) {
        if (!this._currentBox) {
            console.warn("没有吸附的箱子");
            return null;
        }

        const box = this._currentBox;

        // 保存当前世界变换
        box.updateMatrixWorld();
        const worldMatrix = box.matrixWorld.clone();

        // 从抓手移除
        box.parent.remove(box);

        // 如果指定了目标位置，将箱子移动到该位置
        if (targetWorldPosition) {
            box.position.copy(targetWorldPosition);
            // 如果指定了目标旋转，应用目标旋转
            if (targetWorldQuaternion) {
                box.quaternion.copy(targetWorldQuaternion);
            }
        } else {
            // 否则保持当前世界位置
            box.matrix.copy(worldMatrix);
            box.matrix.decompose(box.position, box.quaternion, box.scale);
        }

        // 恢复原始父级（如果存在）
        if (box.userData.originalParent) {
            box.userData.originalParent.add(box);
        } else {
            // 如果原始父级不存在，添加到场景
            this.scene.add(box);
        }

        // 恢复原始旋转（可选）
        // box.quaternion.copy(box.userData.originalQuaternion);

        // 清除引用
        const releasedBox = this._currentBox;
        this._currentBox = null;

        return releasedBox;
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

        // 获取原始箱子的尺寸
        let boxLength = 4.0; // 默认长度
        let boxWidth = 3.0;  // 默认宽度
        let boxHeight = 2.0; // 默认高度

        // 根据箱子类型获取真实尺寸
        if (originalBox.group && originalBox.group.name === 'carton') {
            boxLength = originalBox.cartonLength || 6.0;
            boxWidth = originalBox.cartonWidth || 4.0;
            boxHeight = originalBox.cartonHeight || 2.48;
        } else if (originalBox.group && (originalBox.group.name === 'turnoverBox' || originalBox.group.name === 'turnoverBox')) {
            boxLength = originalBox.boxLength || 6.0;
            boxWidth = originalBox.boxWidth || 4.0;
            boxHeight = originalBox.boxHeight || 2.48;
        } else if (originalBox.parts && Object.keys(originalBox.parts).length > 0) {
            // 尝试从部件中获取尺寸
            // 这里可以根据具体的箱子结构进行调整
            boxLength = 6.0;
            boxWidth = 4.0;
            boxHeight = 2.48;
        }

        // 创建幽灵箱子（克隆几何体和材质）
        const ghostGroup = new THREE.Group();
        ghostGroup.userData = {
            containerId: originalBox.containerId,
            isGhost: true,
            originalBoxUuid: originalBox.group ? originalBox.group.uuid : originalBox.uuid,
            length: boxLength,
            width: boxWidth,
            height: boxHeight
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
            // 临时保存userData，避免循环引用
            const originalUserData = originalBox.userData;
            originalBox.userData = {};

            // 直接克隆原始对象
            const clonedBox = originalBox.clone();

            // 恢复原始userData
            originalBox.userData = originalUserData;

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

        // 如果没有克隆到任何部件，创建一个与原始箱子尺寸相同的立方体作为幽灵箱子
        if (!hasClonedParts) {
            const geometry = new THREE.BoxGeometry(boxLength, boxHeight, boxWidth);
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

    // 使用 GSAP 时间线创建复杂动作序列
    gsapComplexAction(actionSequence, baseDuration = 1) {
        const tl = gsap.timeline();

        actionSequence.forEach((action, index) => {
            const duration = action.duration || baseDuration;
            const delay = action.delay || 0;

            // 第一个动作直接从时间线开始处执行，后面的动作默认在前一个动作结束后执行
            // 如果有delay，就在前一个动作结束后延迟delay秒开始
            let position;
            if (index === 0) {
                // 第一个动作，如果有delay就从delay秒开始
                position = delay > 0 ? `${delay}` : 0;
            } else {
                // 后续动作，在前一个动作结束后延迟delay秒开始
                position = delay > 0 ? `+=${delay}` : ">";
            }

            if (action.type === 'J1AxisAngle') {
                tl.add(this.gsapRotateJ1Axis(action.angle, duration, action.ease), position);
            } else if (action.type === 'J2AxisAngle') {
                tl.add(this.gsapRotateJ2Axis(action.angle, duration, action.ease), position);
            } else if (action.type === 'J3AxisAngle') {
                tl.add(this.gsapRotateJ3Axis(action.angle, duration, action.ease), position);
            } else if (action.type === 'J4AxisAngle') {
                tl.add(this.gsapRotateJ4Axis(action.angle, duration, action.ease), position);
            } else if (action.type === 'J5AxisAngle') {
                tl.add(this.gsapRotateJ5Axis(action.angle, duration, action.ease), position);
            } else if (action.type === 'J6AxisAngle') {
                tl.add(this.gsapRotateJ6Axis(action.angle, duration, action.ease), position);
            } else if (action.type === 'pose') {
                tl.add(this.gsapSetPose(action.pose, duration, action.ease), position);
            } else if (action.type === 'attach') {
                // 在动作序列中添加吸附动作，先创建幽灵箱子
                tl.add(() => {
                    this.createGhostBox(action.box);
                }, position);

                // 第二步：执行吸附动作（在同一时间点执行）
                tl.add(() => {
                    this.attachBox(action.box);
                }, position);
            } else if (action.type === 'release') {
                // 在动作序列中添加释放动作，并且释放幽灵箱子
                tl.add(() => {
                    this.releaseBox(action.targetPosition, action.targetQuaternion);
                }, position);

                tl.add(() => {
                    this.removeGhostBox();
                }, position);
            }
        });

        // 自动播放动画
        tl.play();

        return tl;
    }

    // 绑定托盘
    bindPallet(pallet) {
        if (!this._pallets) {
            this._pallets = [];
        }

        // 检查托盘是否已经被其他机械臂绑定
        if (pallet._boundToRoboticArm && pallet._boundToRoboticArm !== this.equipmentId) {
            console.warn('托盘已被其他机械臂绑定');
            return null;
        }

        // 检查托盘是否已经绑定到当前机械臂
        const existingIndex = this._pallets.findIndex(p => p.pallet === pallet);
        if (existingIndex === -1) {
            const palletData = {
                pallet: pallet,
                position: new THREE.Vector3(),
                id: `pallet-` + uuidv4(),
            };

            if (pallet.group) {
                pallet.group.updateMatrixWorld();
                pallet.group.getWorldPosition(palletData.position);
            }

            // 标记托盘已绑定到当前机械臂
            pallet._boundToRoboticArm = this.equipmentId;

            this._pallets.push(palletData);

            return pallet.equipmentId;
        }

        // 托盘已经绑定到当前机械臂，返回现有ID
        console.warn('托盘已绑定到当前机械臂');
        // return this._pallets[existingIndex].id;
        return pallet.equipmentId;
    }

    // 解绑托盘
    unbindPallet(palletId) {
        if (this._pallets) {
            // 找到要解绑的托盘
            const palletToUnbind = this._pallets.find(p => p.id === palletId);
            if (palletToUnbind) {
                // 清除托盘上的绑定标记
                if (palletToUnbind.pallet) {
                    delete palletToUnbind.pallet._boundToRoboticArm;
                }
            }
            // 从绑定列表中移除
            this._pallets = this._pallets.filter(p => p.id !== palletId);
        }
    }

    // 获取所有绑定的托盘
    getBoundPallets() {
        return this._pallets || [];
    }

    // 根据ID获取托盘
    getPalletById(palletId) {
        if (!this._pallets) return null;
        return this._pallets.find(p => p.pallet.equipmentId === palletId);
    }

    // 逆运动学计算
    inverseKinematics(targetPosition, container = null, targetRotation = null) {
        try {
            // 计算机械臂基座到目标点的向量
            const basePosition = new THREE.Vector3();
            if (this.bones && this.bones.base) {
                this.bones.base.updateMatrixWorld();
                this.bones.base.getWorldPosition(basePosition);
            } else {
                console.warn('Bones not initialized');
                return null;
            }

            const upperArmLength = this.J2AxisRadius + this.upperArmHeight + this.J3AxisRadius; // 大臂长度
            const lowerArmLength = this.lowerArmRadius + this.J4AxisHeight + this.J5AxisHeight; // 小臂长度
            const endEffectorLength = this.endEffectorHeight + this.bigAxisHeight + this.graspGripperHeight; // 末端执行器长度（不包括抓手）

            // 大臂坐标
            const upperArm = new THREE.Vector3();
            if (this.bones && this.bones.upperArm) {
                this.bones.upperArm.updateMatrixWorld();
                this.bones.upperArm.getWorldPosition(upperArm);
            }

            // 目标位置坐标（调整后的位置，考虑末端执行器长度）
            const adjustedTargetPosition = new THREE.Vector3(
                targetPosition.x,
                targetPosition.y + endEffectorLength,
                targetPosition.z
            );

            // 计算大臂到调整后目标位置的向量
            const adjustedDirection = new THREE.Vector3().subVectors(adjustedTargetPosition, upperArm);
            const distance = adjustedDirection.length();

            // 计算机械臂基座到调整后目标点的向量
            const baseToAdjustedTarget = new THREE.Vector3().subVectors(adjustedTargetPosition, basePosition);

            // 计算J1轴角度（水平方向）- 考虑机械臂和取料位的相对位置
            // 同时考虑机械臂整体旋转角度
            const J1Angle = Math.atan2(baseToAdjustedTarget.x, baseToAdjustedTarget.z) * 180 / Math.PI;

            // 减去机械臂整体旋转角度，确保计算出的角度是相对于机械臂当前旋转状态的
            const adjustedForArmRotation = J1Angle - this.roboticArmAngle;

            // 调整J1角度,限制J1角度在-180到180度之间，确保机械臂在工作范围内
            const normalizedJ1Angle = ((adjustedForArmRotation % 360) + 360) % 360;
            const adjustedJ1Angle = normalizedJ1Angle > 180 ? normalizedJ1Angle - 360 : normalizedJ1Angle;

            // 计算J2和J3轴角度（垂直平面）
            const horizontalDistance = Math.sqrt(adjustedDirection.x * adjustedDirection.x + adjustedDirection.z * adjustedDirection.z);
            const verticalDistance = adjustedDirection.y;

            // // 判断三边是否能组成三角形
            // const canFormTriangle = 
            //     (upperArmLength + lowerArmLength > distance) &&
            //     (upperArmLength + distance > lowerArmLength) &&
            //     (lowerArmLength + distance > upperArmLength);

            // if (!canFormTriangle) {
            //     console.warn('Cannot form triangle with given lengths', upperArmLength, lowerArmLength, distance);
            //     return null;
            // }

            let J2Angle, J3Angle, J4Angle, J5Angle, J6Angle;

            // 计算竖直方向与两点连线之间的角度
            const verticalToTargetAngle = 90 - Math.atan2(verticalDistance, horizontalDistance) * 180 / Math.PI;

            // 使用余弦定理计算大臂与两点连线之间的角度
            const cosUpperArmToTarget = (upperArmLength * upperArmLength + distance * distance - lowerArmLength * lowerArmLength) / (2 * upperArmLength * distance);
            const upperArmToTargetAngle = Math.acos(Math.max(-1, Math.min(1, cosUpperArmToTarget))) * 180 / Math.PI;

            // J2是竖直方向和两点之间的连线的角度减去大臂和两点之间的连线的角度
            J2Angle = verticalToTargetAngle - upperArmToTargetAngle;

            // 使用余弦定理计算J3轴角度（大臂和小臂之间的角度）
            const cosJ3 = (upperArmLength * upperArmLength + lowerArmLength * lowerArmLength - distance * distance) / (2 * upperArmLength * lowerArmLength);
            J3Angle = 180 - Math.acos(Math.max(-1, Math.min(1, cosJ3))) * 180 / Math.PI;

            // 调整J2和J3角度，确保机械臂在工作范围内
            if (J2Angle < -90) {
                J2Angle += 180;
                J3Angle = -J3Angle;
            }

            // 计算J5轴角度（腕部），始终保持竖直向下
            J5Angle = 180 - (J2Angle + J3Angle);

            // 计算J4轴角度（小臂旋转）- 保持末端执行器朝向目标
            J4Angle = Math.atan2(baseToAdjustedTarget.x, baseToAdjustedTarget.z) * 180 / Math.PI - J1Angle;

            // 计算J6轴角度（末端执行器旋转）- 根据容器尺寸和旋转角度调整，确保长对长、宽对宽
            J6Angle = 0;
            if (targetRotation) {
                // 如果传入了目标旋转（托盘的旋转），直接使用
                const targetEuler = new THREE.Euler().setFromQuaternion(targetRotation);
                let containerRotation = targetEuler.y * 180 / Math.PI;
                containerRotation = ((containerRotation % 360) + 360) % 360;
                
                // 考虑末端执行器在场景中的实际旋转角度
                let endEffectorRotation = 0;
                if (this.bones && this.bones.endEffector) {
                    try {
                        const endEffectorWorldRotation = new THREE.Euler();
                        if (typeof this.bones.endEffector.updateMatrixWorld === 'function') {
                            this.bones.endEffector.updateMatrixWorld();
                        }
                        if (typeof this.bones.endEffector.getWorldRotation === 'function') {
                            this.bones.endEffector.getWorldRotation(endEffectorWorldRotation);
                            endEffectorRotation = endEffectorWorldRotation.y * 180 / Math.PI;
                            endEffectorRotation = ((endEffectorRotation % 360) + 360) % 360;
                        }
                    } catch (error) {
                        endEffectorRotation = 0;
                    }
                }
                
                const rotationDifference = containerRotation - endEffectorRotation;
                J6Angle = adjustedJ1Angle - 90 - rotationDifference;
                
                J6Angle = ((J6Angle % 360) + 360) % 360;
                if (J6Angle > 180) {
                    J6Angle -= 360;
                }
            } else if (container) {
                // 获取容器尺寸
                const containerLength = container.cartonLength || container.length || 4;
                const containerWidth = container.cartonWidth || container.width || 3;
                
                // 获取末端执行器尺寸
                const endEffectorLength = this.adsorptionGripperLength || 4;
                const endEffectorWidth = this.adsorptionGripperWidth || 3;
                
                // 检查末端执行器的长边是否与容器的长边方向一致
                const containerIsLonger = containerLength > containerWidth;
                const endEffectorIsLonger = endEffectorLength > endEffectorWidth;
                
                // 基础旋转角度：如果方向不一致，需要旋转90度
                let baseRotation = 0;
                if (containerIsLonger !== endEffectorIsLonger) {
                    baseRotation = 90;
                }
                
                // 考虑容器在场景中的实际旋转角度
                let containerRotation = 0;
                if (container.group && container.group.rotation) {
                    // 将弧度转换为角度
                    containerRotation = container.group.rotation.y * 180 / Math.PI;
                    // 标准化角度到0-360度
                    containerRotation = ((containerRotation % 360) + 360) % 360;
                }
                
                // 考虑末端执行器在场景中的实际旋转角度
                let endEffectorRotation = 0;
                if (this.bones && this.bones.endEffector) {
                    try {
                        // 获取末端执行器的世界旋转角度
                        const endEffectorWorldRotation = new THREE.Euler();
                        if (typeof this.bones.endEffector.updateMatrixWorld === 'function') {
                            this.bones.endEffector.updateMatrixWorld();
                        }
                        if (typeof this.bones.endEffector.getWorldRotation === 'function') {
                            this.bones.endEffector.getWorldRotation(endEffectorWorldRotation);
                            // 将弧度转换为角度
                            endEffectorRotation = endEffectorWorldRotation.y * 180 / Math.PI;
                            // 标准化角度到0-360度
                            endEffectorRotation = ((endEffectorRotation % 360) + 360) % 360;
                        } else if (this.bones.endEffector.rotation) {
                            // 如果没有getWorldRotation方法，使用本地旋转
                            endEffectorRotation = this.bones.endEffector.rotation.y * 180 / Math.PI;
                            // 标准化角度到0-360度
                            endEffectorRotation = ((endEffectorRotation % 360) + 360) % 360;
                        }
                    } catch (error) {
                        console.warn('Error getting end effector rotation:', error);
                        // 发生错误时使用默认值
                        endEffectorRotation = 0;
                    }
                }
                
                // 计算角度差
                const rotationDifference = containerRotation - endEffectorRotation;
                
                // 结合基础旋转和角度差，计算最终的J6Angle
                J6Angle = baseRotation + rotationDifference;
                
                // 标准化角度到-180到180度
                J6Angle = ((J6Angle % 360) + 360) % 360;
                if (J6Angle > 180) {
                    J6Angle -= 360;
                }
            }

            // 限制角度范围，避免过度旋转
            J2Angle = Math.max(-180, Math.min(180, J2Angle));
            J3Angle = Math.max(-180, Math.min(180, J3Angle));
            J5Angle = Math.max(-180, Math.min(180, J5Angle));
            J4Angle = Math.max(-180, Math.min(180, J4Angle));
            J6Angle = Math.max(-180, Math.min(180, J6Angle));

            return {
                J1AxisAngle: adjustedJ1Angle,
                J2AxisAngle: J2Angle,
                J3AxisAngle: J3Angle,
                J4AxisAngle: J4Angle,
                J5AxisAngle: J5Angle,
                J6AxisAngle: J6Angle
            };
        } catch (error) {
            console.error('Error in inverse kinematics calculation:', error);
            return null;
        }
    }

    // 生成码垛动作序列
    generatePalletizingSequence(pickupPosition, container, layerIndex, columnIndex, rowIndex, palletId) {
        let targetPallet;

        if (palletId) {
            // 根据ID获取托盘
            const palletData = this.getPalletById(palletId);
            if (!palletData) {
                console.warn('Pallet with id', palletId, 'not found');
                return null;
            }
            targetPallet = palletData.pallet;
        } else if (this._pallets && this._pallets.length > 0) {
            // 使用第一个绑定的托盘
            targetPallet = this._pallets[0].pallet;
        } else {
            console.warn('No pallet bound');
            return null;
        }

        // 计算取料位姿态
        const pickupPose = this.inverseKinematics(pickupPosition, container);
        if (!pickupPose) {
            console.warn('Pickup position out of reach');
            return null;
        }

        // 计算取料位上方的位置
        const pickupPositionAbove = new THREE.Vector3(
            pickupPosition.x,
            pickupPosition.y + 4,
            pickupPosition.z
        );

        // 计算取料位上方的姿态
        const pickupPoseAbove = this.inverseKinematics(pickupPositionAbove, container);
        if (!pickupPoseAbove) {
            console.warn('Pickup position above out of reach');
            return null;
        }

        // 使用传入的层列排参数
        const level = layerIndex;
        const column = columnIndex;
        const row = rowIndex;
        
        // 检查指定位置是否空闲
        const storagePositions = targetPallet.storagePositions || [];
        const targetPosition = storagePositions.find(pos => 
            pos.level === level && pos.column === column && pos.row === row
        );
        
        if (!targetPosition) {
            console.warn('Invalid storage position:', { level, column, row });
            return null;
        }
        
        if (targetPosition.status !== 'empty') {
            console.warn('Storage position is not empty:', { level, column, row });
            return null;
        }
        
        // 计算放料位（直接使用库位的worldY，不需要再加container.cartonHeight）
        const positionObj = targetPallet.getStorageWorldPosition(level, column, row);
        
        const dropPosition = new THREE.Vector3(
            positionObj.worldX, positionObj.worldY, positionObj.worldZ
        );

        const dropPosition1 = new THREE.Vector3(
            dropPosition.x,
            dropPosition.y + container.cartonHeight,
            dropPosition.z
        );

        // 获取目标位置的旋转（托盘的旋转）
        const targetQuaternion = positionObj.quaternion || targetPallet.getRotationQuaternion();

        // 计算放料位姿态（传入目标旋转，使J6轴与托盘角度一致）
        const dropPose = this.inverseKinematics(dropPosition1, container, targetQuaternion);
        if (!dropPose) {
            console.warn('Drop position out of reach');
            return null;
        }

        // 计算放料位上方的位置
        const dropPositionAbove = new THREE.Vector3(
            dropPosition.x,
            dropPosition.y + container.cartonHeight + 4,
            dropPosition.z
        );

        // 计算放料位上方的姿态（传入目标旋转，使J6轴与托盘角度一致）
        const dropPoseAbove = this.inverseKinematics(dropPositionAbove, container, targetQuaternion);
        if (!dropPoseAbove) {
            console.warn('Drop position above out of reach');
            return null;
        }

        // 生成动作序列
        const actionSequence = [
            // 移动到取料位上方
            {
                type: 'pose',
                pose: pickupPoseAbove,
                duration: 2
            },
            // 移动到取料位
            {
                type: 'pose',
                pose: pickupPose,
                duration: 1
            },
            // 吸附容器
            {
                type: 'attach',
                box: container.group || container,
                duration: 0.5
            },
            // 提升容器
            {
                type: 'pose',
                pose: pickupPoseAbove,
                duration: 1
            },
            // 移动到放料位上方
            {
                type: 'pose',
                pose: dropPoseAbove,
                duration: 2
            },
            // 移动到放料位
            {
                type: 'pose',
                pose: dropPose,
                duration: 1
            },
            // 释放容器
            {
                type: 'release',
                targetPosition: dropPosition,
                targetQuaternion: targetQuaternion,
                duration: 0.5
            },
            // 提升机械臂
            {
                type: 'pose',
                pose: dropPoseAbove,
                duration: 1
            },
            // 回到初始位置
            {
                type: 'pose',
                pose: {
                    J1AxisAngle: this.initialJ1AxisAngle,
                    J2AxisAngle: this.initialJ2AxisAngle,
                    J3AxisAngle: this.initialJ3AxisAngle,
                    J4AxisAngle: this.initialJ4AxisAngle,
                    J5AxisAngle: this.initialJ5AxisAngle,
                    J6AxisAngle: this.initialJ6AxisAngle
                },
                duration: 2
            }
        ];

        // 更新库位状态
        targetPallet.updateStorageStatus(level, column, row, 'occupied', '111');

        return actionSequence;
    }

    // 执行码垛操作
    executePalletizing(pickupPosition, container, layerIndex, columnIndex, stackingMethod, rowIndex, palletId) {
        const actionSequence = this.generatePalletizingSequence(pickupPosition, container, layerIndex, columnIndex, stackingMethod, rowIndex ,palletId);
        if (actionSequence) {
            return this.gsapComplexAction(actionSequence);
        }
        return null;
    }
}