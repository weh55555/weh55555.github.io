// 机械臂代码
import { BaseEquipment } from "./baseEquipment";
import * as THREE from "three";
import gsap from 'gsap';

export default class RoboticArm extends BaseEquipment {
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
        this.baseHeight = 2.1;

        // 肩关节
        this.shouldersRadiusTop = 1.47;
        this.shouldersRadiusBottom = 1.5;
        this.shouldersHeight = 0.24;

        // 大臂
        this.upperArmsRadiusTop1 = 1.2;
        this.upperArmsRadiusBottom1 = 1.44;
        this.upperArmsHeight1 = 1.2;
        this.upperArmsFrustumTopWidth = 3.6;
        this.upperArmsFrustumBottomWidth = 4.2;
        this.upperArmsFrustumTopLength = 1.5;
        this.upperArmsFrustumBottomLength = 2.1;
        this.upperArmsFrustumHeight = 0.24;
        this.upperArmsRadiusTop2 = 0.9;
        this.upperArmsRadiusBottom2 = 1.2;
        this.upperArmsHeight2 = 0.3;

        // 肘关节
        this.elbowRadius = 0.9;
        this.elbowHeight = 1.8;

        // 小臂
        this.lowerArmWidth = 1.2;
        this.lowerArmDepth = 1.2;
        this.lowerArmHeight = 3.0;
        this.lowerArmsFrustumTopWidth = 2.4;
        this.lowerArmsFrustumBottomWidth = 3.0;
        this.lowerArmsFrustumTopLength = 0.9;
        this.lowerArmsFrustumBottomLength = 1.2;
        this.lowerArmsFrustumHeight = 0.24;
        this.lowerArmsRadiusTop1 = 0.45;
        this.lowerArmsRadiusBottom1 = 0.75;
        this.lowerArmHeight1 = 0.3;

        // 腕关节
        this.wristRadius = 0.6;
        this.wristHeight = 1.2;

        // 末端执行器
        this.endEffectorRadiusTop = 0.42;
        this.endEffectorRadiusBottom = 0.54;
        this.endEffectorHeight = 3.9;

        // 大转轴
        this.bigAxisRadius = 0.5;
        this.bigAxisHeight = 0.4;

        // 小转轴
        this.smallAxisRadius = 0.4;
        this.smallAxisHeight = 0.3;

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

        this.shouldersAngle = null;
        this.elbowsAngle = null;
        this.wristsAngle = null;
        this.smallAxisesAngle = null;

        // 动作组
        this.actionGroup = {};

        this.preBracketHeight = this.bracketHeight;// 用于检测支架高度变化
        this.preBaseHeight = this.baseHeight;// 用于检测基座高度变化
        this.preUpperArmsFrustumBottomWidth = this.upperArmsFrustumBottomWidth;// 用于检测大臂长度变化
        this.preLowerArmHeight = this.lowerArmHeight;// 用于检测小臂长度变化
        this.preEndEffectorHeight = this.endEffectorHeight;// 用于检测末端执行器高度变化
        this.preRoboticArmColor = this.roboticArmColor;// 用于检测颜色变化
        // 用于检测初始姿态是否改变
        this.preInitialShoulderAngle = this.initialShoulderAngle;
        this.preInitialElbowAngle = this.initialElbowAngle;
        this.preInitialWristAngle = this.initialWristAngle;
        this.preInitialSmallAxisAngle = this.initialSmallAxisAngle;

        this._initStructure();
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

        this.parts.shoulders = new THREE.Group();
        const shoulder = this._createShoulder();
        this.parts.shoulders.add(shoulder);

        this.parts.upperArms = new THREE.Group();
        const upperArm1 = this._createUpperArm1();
        const upperArm2 = this._createUpperArm2(-(this.upperArmsRadiusTop1 - this.shouldersHeight * 2), Math.PI / 2);
        const upperArm3 = this._createUpperArm2(this.upperArmsRadiusTop1 - this.shouldersHeight * 2, -Math.PI / 2);
        const upperArm4 = this._createUpperArm4(-(this.upperArmsRadiusTop1 - this.shouldersHeight * 2), Math.PI / 2);
        const upperArm5 = this._createUpperArm4(this.upperArmsRadiusTop1 - this.shouldersHeight * 2, -Math.PI / 2);
        this.parts.upperArms.add(upperArm1, upperArm2, upperArm3, upperArm4, upperArm5);

        this.parts.elbows = new THREE.Group();
        const elbow = this._createElbow();
        this.parts.elbows.add(elbow);

        this.parts.lowerArms = new THREE.Group();
        const lowerArm1 = this._createLowerArm1();
        const lowerArm2 = this._createLowerArm2(-(this.lowerArmWidth / 2 + this.lowerArmsFrustumHeight / 2), Math.PI / 2);
        const lowerArm3 = this._createLowerArm2(this.lowerArmWidth / 2 + this.lowerArmsFrustumHeight / 2, -Math.PI / 2);
        const lowerArm4 = this._createLowerArm3(-(this.lowerArmsRadiusTop1 + this.lowerArmHeight1), Math.PI / 2);
        const lowerArm5 = this._createLowerArm3(this.lowerArmsRadiusTop1 + this.lowerArmHeight1, -Math.PI / 2);
        this.parts.lowerArms.add(lowerArm1, lowerArm2, lowerArm3, lowerArm4, lowerArm5);

        this.parts.wrists = new THREE.Group();
        const wrist = this._createWrist();
        this.parts.wrists.add(wrist);

        this.parts.endEffectors = new THREE.Group();
        const endEffector = this._createEndEffector();
        this.parts.endEffectors.add(endEffector);

        // 大转轴
        this.parts.bigAxis = new THREE.Group();
        const bigAxis = this._createBigAxis();
        this.parts.bigAxis.add(bigAxis);

        // 小转轴
        this.parts.smallAxis = new THREE.Group();
        const smallAxis = this._createSmallAxis();
        this.parts.smallAxis.add(smallAxis);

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
        this.bones.shoulderJoint = new THREE.Group(); // 肩关节旋转节点
        this.bones.upperArm = new THREE.Group();     // 大臂容器
        this.bones.elbowJoint = new THREE.Group();   // 肘关节旋转节点  
        this.bones.lowerArm = new THREE.Group();     // 小臂容器
        this.bones.wristJoint = new THREE.Group();   // 腕关节旋转节点
        this.bones.endEffector = new THREE.Group();  // 末端执行器容器
        this.bones.bigAxis = new THREE.Group();         // 大转轴容器
        this.bones.smallAxis = new THREE.Group();        // 小转轴容器
        this.bones.gripper = new THREE.Group();        // 抓手容器

        // 设置层级关系

        // 基座
        this.bones.bracket.add(this.parts.brackets);

        // 基座连接着支架
        this.bones.bracket.add(this.bones.base);
        this.bones.base.add(this.parts.bases);
        this.parts.bases.position.set(0, this.bracketHeight, 0); // 调整到基座中心

        // 肩关节位于基座上方
        this.bones.base.add(this.bones.shoulderJoint);
        this.bones.shoulderJoint.position.y =this.bracketHeight + this.baseHeight + this.shouldersHeight / 2;
        this.bones.shoulderJoint.add(this.parts.shoulders);
        this.parts.shoulders.position.y = 0; // 重置位置，由关节节点控制

        // 大臂连接着肩关节
        this.bones.shoulderJoint.add(this.bones.upperArm);
        this.bones.upperArm.add(this.parts.upperArms);
        this.parts.upperArms.position.y = this.upperArmsHeight1 / 2; // 调整到大臂中心

        // 肘关节连接着大臂末端
        this.bones.upperArm.add(this.bones.elbowJoint);
        this.bones.elbowJoint.position.y = this.parts.upperArms.position.y + this.upperArmsFrustumBottomWidth; // 定位到大臂末端
        this.bones.elbowJoint.add(this.parts.elbows);
        this.parts.elbows.position.set(0, 0, 0); // 肘关节部件在旋转中心

        // 小臂连接着肘关节
        this.bones.elbowJoint.add(this.bones.lowerArm);
        this.bones.lowerArm.add(this.parts.lowerArms);
        this.parts.lowerArms.position.y = this.lowerArmHeight / 2; // 调整到小臂中心

        // 腕关节连接着小臂末端
        this.bones.lowerArm.add(this.bones.wristJoint);
        this.bones.wristJoint.position.y = this.lowerArmHeight + this.lowerArmsFrustumBottomLength + this.lowerArmsRadiusBottom1; // 定位到小臂末端
        this.bones.wristJoint.add(this.parts.wrists);
        this.parts.wrists.position.set(0, 0, 0); // 腕关节部件在旋转中心

        // 末端执行器连接着腕关节
        this.bones.wristJoint.add(this.bones.endEffector);
        this.bones.endEffector.add(this.parts.endEffectors);
        this.parts.endEffectors.position.y = this.endEffectorHeight / 2; // 调整到末端执行器中心

        // 大转轴连接着末端执行器
        this.bones.endEffector.add(this.bones.bigAxis);
        this.bones.bigAxis.add(this.parts.bigAxis);
        this.parts.bigAxis.position.y = this.endEffectorHeight; // 调整到末端执行器末端

        // 小转轴连接着大转轴
        this.bones.bigAxis.add(this.bones.smallAxis);
        this.bones.smallAxis.add(this.parts.smallAxis);
        this.parts.smallAxis.position.y = this.endEffectorHeight + this.bigAxisHeight / 2; // 调整到末端执行器末端

        // 抓手连接着小转轴
        this.bones.smallAxis.add(this.bones.gripper);
        if (this.adsorptionGripperFlag) {
            this.bones.gripper.add(this.parts.adsorptionGripper);
            this.parts.adsorptionGripper.position.set(0, this.endEffectorHeight + this.bigAxisHeight, 0); // 调整到末端执行器末端

        } else if (this.graspGripperFlag) {
            this.bones.gripper.add(this.parts.graspGripper);
            this.parts.graspGripper.position.set(0, this.endEffectorHeight + this.bigAxisHeight + this.graspGripperHeight / 2, 0); // 调整到末端执行器末端
        }

        this.group.add(this.bones.bracket);

        this.group.userData.bracketHeight = this.bracketHeight;
        this.group.userData.baseHeight = this.baseHeight;
        this.group.userData.upperArmsFrustumBottomWidth = this.upperArmsFrustumBottomWidth;
        this.group.userData.lowerArmHeight = this.lowerArmHeight;
        this.group.userData.endEffectorHeight = this.endEffectorHeight;
        this.group.userData.actionGroup = this.actionGroup;
        this.group.name = "roboticArm";
        this.scene.add(this.group);

        this.setInitialPose();
    }

    updateParameters(params) {
        if (params.baseHeight !== undefined) {
            this.baseHeight = params.baseHeight;
        }
        if (params.upperArmsFrustumBottomWidth !== undefined) {
            this.upperArmsFrustumBottomWidth = params.upperArmsFrustumBottomWidth;
            this.upperArmsFrustumTopWidth = this.upperArmsFrustumBottomWidth - 0.8;

        }
        if (params.lowerArmHeight !== undefined) {
            this.lowerArmHeight = params.lowerArmHeight;
        }
        if (params.endEffectorHeight !== undefined) {
            this.endEffectorHeight = params.endEffectorHeight;
        }
        if (params.initialShoulderAngle !== undefined) {
            this.initialShoulderAngle = params.initialShoulderAngle;
        }
        if (params.initialElbowAngle !== undefined) {
            this.initialElbowAngle = params.initialElbowAngle;
        }
        if (params.initialWristAngle !== undefined) {
            this.initialWristAngle = params.initialWristAngle;
        }
        if (params.initialSmallAxisAngle !== undefined) {
            this.initialSmallAxisAngle = params.initialSmallAxisAngle;
        }
        if (params.actionGroup !== undefined) {
            this.actionGroup = params.actionGroup;
        }

        // 触发结构重建
        this._updateAllStructure();

        this.setInitialPose();

        this.preBaseHeight = this.baseHeight;
        this.preUpperArmsFrustumBottomWidth = this.upperArmsFrustumBottomWidth;
        this.preLowerArmHeight = this.lowerArmHeight;
        this.preEndEffectorHeight = this.endEffectorHeight;
        this.preInitialShoulderAngle = this.initialShoulderAngle;
        this.preInitialElbowAngle = this.initialElbowAngle;
        this.preInitialWristAngle = this.initialWristAngle;
        this.preInitialSmallAxisAngle = this.initialSmallAxisAngle;
    }

    // 在线修改方法
    update() {
        // 检测初始姿态是否改变
        if (this.initialShoulderAngle !== this.preInitialShoulderAngle ||
            this.initialElbowAngle !== this.preInitialElbowAngle ||
            this.initialWristAngle !== this.preInitialWristAngle ||
            this.initialSmallAxisAngle !== this.preInitialSmallAxisAngle) {
            this.setInitialPose();
            this.preInitialShoulderAngle = this.initialShoulderAngle;
            this.preInitialElbowAngle = this.initialElbowAngle;
            this.preInitialWristAngle = this.initialWristAngle;
            this.preInitialSmallAxisAngle = this.initialSmallAxisAngle;
        }

        // 检测支架高度
        if (this.bracketHeight !== this.preBracketHeight) {
            this._updateAllStructure();
            this.preBracketHeight = this.bracketHeight;
        }

        // 检测基座高度
        if (this.baseHeight !== this.preBaseHeight) {
            this._updateAllStructure();
            this.preBaseHeight = this.baseHeight;
        }

        // 检测大臂长度
        if (this.upperArmsFrustumBottomWidth !== this.preUpperArmsFrustumBottomWidth) {
            this.upperArmsFrustumTopWidth = this.upperArmsFrustumBottomWidth - 0.8;
            this._updateAllStructure();
            this.preUpperArmsFrustumBottomWidth = this.upperArmsFrustumBottomWidth;
        }

        // 检测小臂长度
        if (this.lowerArmHeight !== this.preLowerArmHeight) {
            this._updateAllStructure();
            this.preLowerArmHeight = this.lowerArmHeight;
        }
        
        // 检测末端执行器高度
        if (this.endEffectorHeight !== this.preEndEffectorHeight) {
            this._updateAllStructure();
            this.preEndEffectorHeight = this.endEffectorHeight;
        }

        if (this.roboticArmColor !== this.preRoboticArmColor) {
            this.shareMaterials.base.color.set(this.roboticArmColor);
            this._updateAllStructure();
            this.preRoboticArmColor = this.roboticArmColor;
        }
    }

    // 创建机械臂底座 bracket
    _createBracket01() {
        const BracketGeometry = new THREE.BoxGeometry(this.bracketLength,  this.bracketHeight / 8, this.bracketWidth);
        const bracket = new THREE.Mesh(BracketGeometry, this.shareMaterials.bracket);
        bracket.position.set(0, this.bracketHeight, 0);
        return bracket;
    }

    // 创建机械臂底座的立柱 bracket
    _createBracketcolumn(x, z) {
        const BracketGeometry = new THREE.BoxGeometry(this.bracketLength / 8,  this.bracketHeight, this.bracketWidth / 8);
        const bracket = new THREE.Mesh(BracketGeometry, this.shareMaterials.bracket);
        bracket.position.set(x, this.bracketHeight / 2, z);
        return bracket;
    }

    // 创建 bracket 交叉栏
    _createBracketCrossbar(x, z, rotationY) {
        const CrossbarGeometry = new THREE.BoxGeometry(this.bracketLength - this.bracketLength / 8,  this.bracketHeight / 16, this.bracketWidth / 8);
        const crossbar = new THREE.Mesh(CrossbarGeometry, this.shareMaterials.bracket);
        crossbar.position.set(x, this.bracketHeight / 4, z);
        crossbar.rotation.set(0, rotationY, 0);
        return crossbar;
    }

    // 创建基座
    _createBase() {
        const BaseGeometry = new THREE.CylinderGeometry(this.baseRadius, this.baseRadius, this.baseHeight, 100, 150);
        const base = new THREE.Mesh(BaseGeometry, this.shareMaterials.base);
        base.position.set(0, this.baseHeight / 2, 0);
        return base;
    }

    // 创建肘关节
    _createShoulder() {
        const ShoulderGeometry = new THREE.CylinderGeometry(this.shouldersRadiusTop, this.shouldersRadiusBottom, this.shouldersHeight, 100, 150);
        const shoulder = new THREE.Mesh(ShoulderGeometry, this.shareMaterials.base);
        shoulder.position.set(0, 0, 0); // 位置由关节节点控制
        return shoulder;
    }

    // 创建大臂
    _createUpperArm1() {
        const UpperArmGeometry = new THREE.CylinderGeometry(this.upperArmsRadiusTop1, this.upperArmsRadiusBottom1, this.upperArmsHeight1, 100, 150);
        const upperArm = new THREE.Mesh(UpperArmGeometry, this.shareMaterials.base);
        upperArm.position.set(0, 0, 0); // 位置由容器控制
        return upperArm;
    }

    // 创建大臂
    _createUpperArm2(x, rotationZ) {
        const UpperArmGeometry = new THREE.CylinderGeometry(this.upperArmsRadiusTop2, this.upperArmsRadiusBottom2, this.upperArmsHeight2, 100, 150);
        const upperArm = new THREE.Mesh(UpperArmGeometry, this.shareMaterials.base);
        upperArm.rotation.set(0, 0, rotationZ);
        upperArm.position.set(x, this.upperArmsFrustumBottomWidth, 0);
        return upperArm;
    }

    // 创建大臂
    _createUpperArm4(x, rotationZ) {
        const UpperArmGeometry = this.createFrustumGeometry(this.upperArmsFrustumTopWidth, this.upperArmsFrustumTopLength, this.upperArmsFrustumBottomWidth, this.upperArmsFrustumBottomLength, this.upperArmsFrustumHeight);
        const upperArm = new THREE.Mesh(UpperArmGeometry, this.shareMaterials.base);
        upperArm.rotation.set(0, 0, rotationZ);
        upperArm.position.set(x, this.upperArmsHeight1 - this.upperArmsRadiusTop2 + this.upperArmsFrustumBottomWidth / 2, 0);
        return upperArm;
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

    // 创建肘关节
    _createElbow() {
        const ElbowGeometry = new THREE.CylinderGeometry(this.elbowRadius, this.elbowRadius, this.elbowHeight, 100, 150);
        const elbow = new THREE.Mesh(ElbowGeometry, this.shareMaterials.base);
        elbow.rotation.set(0, 0, Math.PI / 2);
        elbow.position.set(0, 0, 0); // 位置由关节节点控制
        return elbow;
    }

    // 创建小臂 
    _createLowerArm1() {
        const lowerArmGeometry = new THREE.BoxGeometry(this.lowerArmWidth, this.lowerArmHeight, this.lowerArmDepth);
        const lowerArm = new THREE.Mesh(lowerArmGeometry, this.shareMaterials.base);
        lowerArm.position.set(0, 0, 0); // 位置由容器控制
        return lowerArm;
    }

    // 创建小臂
    _createLowerArm2(x, rotationZ) {
        const lowerArmGeometry = this.createFrustumGeometry(this.lowerArmsFrustumTopWidth, this.lowerArmsFrustumTopLength, this.lowerArmsFrustumBottomWidth, this.lowerArmsFrustumBottomLength, this.lowerArmsFrustumHeight);
        const lowerArm = new THREE.Mesh(lowerArmGeometry, this.shareMaterials.base);
        lowerArm.rotation.set(0, 0, rotationZ);
        lowerArm.position.set(x, this.lowerArmHeight / 2 + this.lowerArmsFrustumBottomLength / 2, 0);
        return lowerArm;
    }

    // 创建小臂
    _createLowerArm3(x, rotationZ) {
        const lowerArmGeometry = new THREE.CylinderGeometry(this.lowerArmsRadiusTop1, this.lowerArmsRadiusBottom1, this.lowerArmHeight1, 100, 150);
        const lowerArm = new THREE.Mesh(lowerArmGeometry, this.shareMaterials.base);
        lowerArm.rotation.set(0, 0, rotationZ);
        lowerArm.position.set(x, this.lowerArmHeight / 2 + this.lowerArmsFrustumBottomLength + this.lowerArmsRadiusBottom1, 0);
        return lowerArm;
    }

    // 创建腕关节
    _createWrist() {
        const wristGeometry = new THREE.CylinderGeometry(this.wristRadius, this.wristRadius, this.wristHeight, 100, 150);
        const wrist = new THREE.Mesh(wristGeometry, this.shareMaterials.base);
        wrist.rotation.set(0, 0, Math.PI / 2);
        wrist.position.set(0, 0, 0); // 位置由关节节点控制
        return wrist;
    }

    // 创建末端执行器
    _createEndEffector() {
        const endEffectorGeometry = new THREE.CylinderGeometry(this.endEffectorRadiusTop, this.endEffectorRadiusBottom, this.endEffectorHeight, 100, 150);
        const endEffector = new THREE.Mesh(endEffectorGeometry, this.shareMaterials.base);
        endEffector.position.set(0, 0, 0); // 位置由容器控制
        return endEffector;
    }
    
    // 创建大转轴
    _createBigAxis() {
        const axisGeometry = new THREE.CylinderGeometry(this.bigAxisRadius, this.bigAxisRadius, this.bigAxisHeight, 100, 150);
        const bigAxis = new THREE.Mesh(axisGeometry, this.shareMaterials.bracket);
        bigAxis.position.set(0, 0, 0); // 位置由关节节点控制
        return bigAxis;
    }

    // 创建小转轴
    _createSmallAxis() {
        const axisGeometry = new THREE.CylinderGeometry(this.smallAxisRadius, this.smallAxisRadius, this.smallAxisHeight, 100, 150);
        const smallAxis = new THREE.Mesh(axisGeometry, this.shareMaterials.bracket);
        smallAxis.position.set(0, 0, 0); // 位置由关节节点控制
        return smallAxis;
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

    // 控制肩关节旋转
    rotateShoulder(angle) {
        this.bones.shoulderJoint.rotation.y = Math.PI * (angle / 180); // 绕X轴旋转
        this.shouldersAngle = angle;
    }

    // 控制轴关节旋转
    rotateElbow(angle) {
        this.bones.elbowJoint.rotation.x = Math.PI * (angle / 180); // 绕X轴旋转
        this.elbowsAngle = angle;
    }

    // 控制腕关节旋转
    rotateWrist(angle) {
        this.bones.wristJoint.rotation.x = Math.PI * (angle / 180); // 绕X轴旋转
        this.wristsAngle = angle;
    }

    // 控制小轴旋转
    rotateSmallAxis(angle) {
        this.bones.smallAxis.rotation.y = Math.PI * (angle / 180); // 绕X轴旋转
        this.smallAxisesAngle = angle;
    }

    setPose(pose) {
        if (pose.shoulder !== undefined) this.rotateShoulder(pose.shoulder);
        if (pose.elbow !== undefined) this.rotateElbow(pose.elbow);
        if (pose.wrist !== undefined) this.rotateWrist(pose.wrist);
        if (pose.smallAxis !== undefined) this.rotateSmallAxis(pose.smallAxis);
    }

    // ========== GSAP 动画接口 ==========
    
    // 获取肩关节角度（用于 GSAP 控制）
    get shoulderAngle() {
        return (this.bones.shoulderJoint.rotation.y * 180) / Math.PI;
    }
    
    // 设置肩关节角度（GSAP 会调用 setter）
    set shoulderAngle(value) {
        this.bones.shoulderJoint.rotation.y = (value * Math.PI) / 180;
    }
    
    // 获取肘关节角度（用于 GSAP 控制）
    get elbowAngle() {
        return (this.bones.elbowJoint.rotation.x * 180) / Math.PI;
    }
    
    // 设置肘关节角度（GSAP 会调用 setter）
    set elbowAngle(value) {
        this.bones.elbowJoint.rotation.x = (value * Math.PI) / 180;
    }
    
    // 获取腕关节角度（用于 GSAP 控制）
    get wristAngle() {
        return (this.bones.wristJoint.rotation.x * 180) / Math.PI;
    }
    
    // 设置腕关节角度（GSAP 会调用 setter）
    set wristAngle(value) {
        this.bones.wristJoint.rotation.x = (value * Math.PI) / 180;
    }
    
    // 获取小轴角度（用于 GSAP 控制）
    get smallAxisAngle() {
        return (this.bones.smallAxis.rotation.y * 180) / Math.PI;
    }
    
    // 设置小轴角度（GSAP 会调用 setter）
    set smallAxisAngle(value) {
        this.bones.smallAxis.rotation.y = (value * Math.PI) / 180;
    }
    
    setInitialPose() {
        this.setPose({
            shoulder: this.initialShoulderAngle,
            elbow: this.initialElbowAngle,
            wrist: this.initialWristAngle,
            smallAxis: this.initialSmallAxisAngle
        });
        this.group.userData.initialShoulderAngle = this.initialShoulderAngle;
        this.group.userData.initialElbowAngle = this.initialElbowAngle;
        this.group.userData.initialWristAngle = this.initialWristAngle;
        this.group.userData.initialSmallAxisAngle = this.initialSmallAxisAngle;
    }
    
    // 使用 GSAP 控制肩关节旋转
    gsapRotateShoulder(targetAngle, duration = 0.3, ease = "power1.inOut") {
        return gsap.to(this, {
            shoulderAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }
    
    // 使用 GSAP 控制肘关节旋转
    gsapRotateElbow(targetAngle, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            elbowAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }
    
    // 使用 GSAP 控制腕关节旋转
    gsapRotateWrist(targetAngle, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            wristAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }
    
    // 使用 GSAP 控制小轴旋转
    gsapRotateSmallAxis(targetAngle, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            smallAxisAngle: targetAngle,
            duration: duration,
            ease: ease
        });
    }
    
    // 使用 GSAP 控制多个关节同时运动
    gsapSetPose(pose, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            shoulderAngle: pose.shoulder || this.shoulderAngle,
            elbowAngle: pose.elbow || this.elbowAngle,
            wristAngle: pose.wrist || this.wristAngle,
            smallAxisAngle: pose.smallAxis || this.smallAxisAngle,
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
    releaseBox(targetWorldPosition = null) {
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

    // 使用 GSAP 时间线创建复杂动作序列
    gsapComplexAction(actionSequence, baseDuration = 1) {
        const tl = gsap.timeline();
        
        actionSequence.forEach(action => {
            const duration = action.duration || baseDuration;
            const delay = action.delay || 0;
            const position = delay > 0 ? `+=${delay}` : "";
            
            if (action.type === 'shoulder') {
                tl.add(this.gsapRotateShoulder(action.angle, duration, action.ease), position);
            } else if (action.type === 'elbow') {
                tl.add(this.gsapRotateElbow(action.angle, duration, action.ease), position);
            } else if (action.type === 'wrist') {
                tl.add(this.gsapRotateWrist(action.angle, duration, action.ease), position);
            } else if (action.type === 'smallAxis') {
                tl.add(this.gsapRotateSmallAxis(action.angle, duration, action.ease), position);
            } else if (action.type === 'pose') {
                tl.add(this.gsapSetPose(action.pose, duration, action.ease), position);
            } else if (action.type === 'attach') {
                // 在动作序列中添加吸附动作
                tl.add(() => {
                    this.attachBox(action.box);
                }, position);
            } else if (action.type === 'release') {
                // 在动作序列中添加释放动作
                tl.add(() => {
                    this.releaseBox(action.targetPosition);
                }, position);
            }
        });
        
        return tl;
    }
}