// 拐弯滚筒输送线代码
import { BaseEquipment } from '../equipment/baseEquipment'
import * as THREE from "three";

export default class curvedRollerConveyor extends BaseEquipment {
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

        this.angle = 90;// 转弯角度(度)
        this.curveRadius = 8;// 转弯半径
        this.curveAngle = Math.PI * (this.angle / 180);// 转弯角度

        this.conveyorLength = 16;// 输送线长度
        this.conveyorWidth = 4;// 输送线宽度
        this.conveyorHeight = 4;// 输送线高度
        this.conveyorAngle = 0;// 输送线在y轴的角度

        this.frameworkLength = this.conveyorLength;// 框架初始长度
        this.frameworkWidth = 1; // 框架初始宽度
        this.frameworkHeight = 0.5;// 框架初始高度

        this.guardInterval = 0;// 护栏和输送线的间隔
        this.guardrailLength = this.conveyorLength - 0.2;// 护栏长度
        this.guardrailWidth = 0.6;// 护栏宽度
        this.guardrailHeight = 0.4;// 护栏高度

        this.drumRadius = 0.4;// 滚筒半径
        this.drumLength = this.conveyorWidth;// 滚筒长度
        this.drumInterval = 0.2;//滚筒间隔
        this.drumSpeed = 0.01; // 滚筒转速

        this.bracketlength = 0.4;// 垂直支架长度
        this.bracketWidth = this.conveyorHeight;// 垂直支架宽度
        this.bracketheight = this.conveyorHeight;// 垂直支架高度

        this.crossbeamLength = 0.4;// 水平横梁长度
        this.crossbeamWidth = this.frameworkHeight / 2 + this.guardInterval;// 水平横梁宽度
        this.crossbeamHeight = this.bracketWidth;// 水平横梁高度

                // 预定义共享材质
        this.shareMaterials = {
            // 框架
            framework: new THREE.MeshPhongMaterial({
                color: 0x808080,
                side: THREE.DoubleSide,
                wireframe: false
            }),
            // 护栏
            guardrail: new THREE.MeshPhongMaterial({
                // color: 0x07c160,
                color: 0x6cbd97,
                side: THREE.DoubleSide
            }),
            // 滚筒
            drum: new THREE.MeshPhongMaterial({
                color: 0xaaaaaa,
                side: THREE.DoubleSide
            }),
            // 水平横梁
            crossbeam: new THREE.MeshPhongMaterial({
                color: 0x999999,
                side: THREE.DoubleSide
            }),
            // 垂直支架
            bracket: new THREE.MeshPhongMaterial({
                color: 0x808080,
                side: THREE.DoubleSide
            })
        }

        this.guardrailColor = this.shareMaterials.guardrail.color.getHex();// 周转箱颜色

        this.preConveyorLength = this.conveyorLength;// 用于检测输送线长度变化
        this.preConveyorWidth = this.conveyorWidth;// 用于检测输送线宽度变化
        this.preConveyorHeight = this.conveyorHeight;// 用于检测输送线高度变化
        this.preDrumRadius = this.drumRadius;// 用于检测滚筒半径变化
        this.preDrumSpeed = this.drumSpeed;// 用于检测滚筒转速变化
        this.preCurveRadius = this.curveRadius;// 用于检测转弯半径变化
        this.preAngle = this.angle;// 用于检测转弯角度(度)变化
        this.preconveyorAngle = this.conveyorAngle;// 用于检测输送线在Y轴角度的变化

        this._initStructure();
    }

    // 初始化结构
    _initStructure() {
        // 计算弧形长度
        this.arcLength = this.curveRadius * this.curveAngle;

        //==========  框 架 ==========
        this.parts.frameworks = new THREE.Group();
        const innerFramework = this._createCurvedFramework(
            this.curveRadius - this.conveyorWidth / 2,
            this.conveyorHeight
        );
        const outerFramework = this._createCurvedFramework(
            this.curveRadius + this.conveyorWidth / 2,
            this.conveyorHeight
        );
        this.parts.frameworks.add(innerFramework, outerFramework)

        //==========  护 栏 ==========
        this.parts.guardrails = new THREE.Group();
        const innerGuardrails = this._createCurvedGuardrail(
            this.curveRadius - this.conveyorWidth / 2,
            this.conveyorHeight + this.guardrailHeight * 2 + this.guardInterval,
        );
        const outerGuardrails = this._createCurvedGuardrail(
            this.curveRadius + this.conveyorWidth / 2,
            this.conveyorHeight + this.guardrailHeight * 2 + this.guardInterval,
        );
        this.parts.guardrails.add(innerGuardrails, outerGuardrails);

        //==========  滚 筒 ==========
        this.parts.drums = new THREE.Group();
        const drumCount = Math.floor(this.arcLength / (this.drumRadius * 2 + this.drumInterval));
        const angleStep = this.curveAngle / drumCount;

        for (let i = 1; i < drumCount; i++) {
            const angle = angleStep * i;
            const drum = this._createCurvedDrum(angle);
            this.parts.drums.add(drum);
        }

        //========== 水平横梁 ==========
        this.parts.crossbeams = new THREE.Group();
        const headCrossbeam = this._createCurvedCrossbeam(angleStep * 0.30);
        // const headCrossbeam = this._createCrossbeam(0, this.conveyorHeight / 4, this.conveyorLength / 2 - this.crossbeamWidth);
        // const tailCrossbeam = this._createCrossbeam(0, this.conveyorHeight / 4, -(this.conveyorLength / 2 - this.crossbeamWidth));
        // this.parts.crossbeams.add()

        //========== 垂直支架 ==========
        this.parts.brackets = new THREE.Group();
        const innerLeftBrackets = this._createCurvedLeftBracket(
            this.curveRadius + this.conveyorWidth / 2,
            this.conveyorHeight
        );
        const innerRightBrackets = this._createCurvedLeftBracket(
            this.curveRadius - this.conveyorWidth / 2,
            this.conveyorHeight
        );

        const innerCenterBrackets = this._createCurvedcenterBracket(
            this.curveRadius + this.conveyorWidth / 2,
            this.conveyorHeight
        );
        const outerCenterBrackets = this._createCurvedcenterBracket(
            this.curveRadius - this.conveyorWidth / 2,
            this.conveyorHeight
        );
        const outerLeftBrackets = this._createCurvedRightBracket(
            this.curveRadius + this.conveyorWidth / 2,
            this.conveyorHeight
        );
        const outerRightBrackets = this._createCurvedRightBracket(
            this.curveRadius - this.conveyorWidth / 2,
            this.conveyorHeight
        );
        this.parts.brackets.add(innerLeftBrackets, innerRightBrackets, innerCenterBrackets, outerCenterBrackets, outerLeftBrackets, outerRightBrackets)


        //========== 组 装 ==========
        this.group.add(
            this.parts.frameworks,// 框架
            this.parts.guardrails,// 护栏
            this.parts.drums,// 滚筒
            // this.parts.crossbeams,// 水平横梁
            this.parts.brackets,// 垂直支架
        );

        this.group.rotation.y = Math.PI * (this.conveyorAngle / 180); // 设置旋转角度

        this.group.userData.conveyorLength = this.conveyorLength;
        this.group.userData.conveyorWidth = this.conveyorWidth;
        this.group.userData.conveyorHeight = this.conveyorHeight;
        this.group.userData.drumRadius = this.drumRadius;
        this.group.userData.drumSpeed = this.drumSpeed;
        this.group.userData.curveRadius = this.curveRadius;
        this.group.userData.angle = this.angle;
        this.group.userData.conveyorAngle = this.conveyorAngle;
        this.group.userData.guardrailColor = this.guardrailColor;

        this.group.name = "curvedRollerConveyor";

        this.scene.add(this.group);

    }

    updateParameters(params) {
        // 1. 更新根属性（根据你的 JSON 结构）
        if (params.conveyorLength !== undefined) this.conveyorLength = params.conveyorLength;
        if (params.conveyorWidth !== undefined) {
            this.conveyorWidth = params.conveyorWidth;
            this.drumLength = this.conveyorWidth;
            this.crossbeamLength = this.conveyorWidth;
        }
        if (params.conveyorHeight !== undefined) {
            this.conveyorHeight = params.conveyorHeight;
            this.bracketheight = this.conveyorHeight;
            this.bracketWidth = this.conveyorHeight;
        }
        if (params.drumRadius !== undefined) this.drumRadius = params.drumRadius;
        if (params.drumSpeed !== undefined) this.drumSpeed = params.drumSpeed;
        if (params.curveRadius !== undefined) this.curveRadius = params.curveRadius;
        if (params.angle !== undefined) {
            this.angle = params.angle;
            this.curveAngle = Math.PI * (this.angle / 180);
        }
        if (params.conveyorAngle !== undefined) this.conveyorAngle = params.conveyorAngle;
        if (params.guardrailColor !== undefined){
            this.guardrailColor = params.guardrailColor;
            this.shareMaterials.guardrail.color.set(params.guardrailColor);
        } 

        // 触发结构重建
        this._updateAllStructure();

        // 更新预存值，避免重复更新
        this.preConveyorLength = this.conveyorLength;// 用于检测输送线长度变化
        this.preConveyorWidth = this.conveyorWidth;// 用于检测输送线宽度变化
        this.preConveyorHeight = this.conveyorHeight;// 用于检测输送线高度变化
        this.preDrumRadius = this.drumRadius;// 用于检测滚筒半径变化
        this.preDrumSpeed = this.drumSpeed;// 用于检测滚筒转速变化
        this.preCurveRadius = this.curveRadius;// 用于检测转弯半径变化
        this.preAngle = this.angle;// 用于检测转弯角度(度)变化
        this.preconveyorAngle = this.conveyorAngle;// 用于检测输送线在Y轴角度的变化
        this.preGuardrailColor = this.guardrailColor;// 用于检测护栏颜色变化

    }

    // 在线修改方法
    update() {
        // 检测转弯半径变化
        if (this.curveRadius !== this.preCurveRadius) {
            this._updateAllStructure();
            this.preCurveRadius = this.curveRadius;
        }
        // 检测转弯角度变化
        if (this.angle !== this.preAngle) {
            this.curveAngle = Math.PI * (this.angle / 180);
            this._updateAllStructure();
            this.preAngle = this.angle;
        }
        // 检测输送线宽度变化
        if (this.conveyorWidth !== this.preConveyorWidth) {
            this.drumLength = this.conveyorWidth;
            this.crossbeamLength = this.conveyorWidth;
            this._updateAllStructure();
            // this._updateConveyorWidth();
            this.preConveyorWidth = this.conveyorWidth;
        }
        // 检测输送线高度变化
        if (this.conveyorHeight !== this.preConveyorHeight) {
            this.bracketheight = this.conveyorHeight;
            this.bracketWidth = this.conveyorHeight;// 垂直支架宽度
            this._updateAllStructure();
            this.preConveyorHeight = this.conveyorHeight;
        }
        // 检测输送线在Y轴角度变化
        if (this.conveyorAngle !== this.preconveyorAngle) {
            this.setRotation(this.conveyorAngle);// 更新输送线在Y轴角度
            this.preconveyorAngle = this.conveyorAngle;
        }
        // 检测输送线滚筒半径变化
        if (this.drumRadius !== this.preDrumRadius) {
            this._updateAllStructure();
            this.preDrumRadius = this.drumRadius;
        }
        // 检测输送线滚筒转速变化
        if (this.drumSpeed !== this.preDrumSpeed) {
            this._updateDrumRotation(); // 更新滚筒旋转
            this.preDrumSpeed = this.drumSpeed;
        }
        // 检测护栏颜色的变化
        if (this.guardrailColor !== this.preGuardrailColor) {
            this.shareMaterials.guardrail.color.set(this.guardrailColor);
            this._updateAllStructure();
            this.preGuardrailColor = this.guardrailColor;
        }
    }

    // 创建弧形的框架
    _createCurvedFramework(radius, height) {
        // 1. 定义截面形状（矩形）
        const shape = new THREE.Shape();
        const width = this.frameworkWidth;   // 框架宽度
        const heightCross = this.frameworkHeight || width * 0.5; // 框架高度（厚度）

        // 2. 创建路径（与之前一样，圆弧）
        const curvePoints = [];
        const segmentCount = 32;
        for (let i = 0; i <= segmentCount; i++) {
            const angle = (i / segmentCount) * this.curveAngle;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            curvePoints.push(new THREE.Vector3(x, 0, z));
        }
        const path = new THREE.CatmullRomCurve3(curvePoints);

        shape.moveTo(-width / 2, -heightCross / 2);// 移动到矩形的左下角
        shape.lineTo(width / 2, -heightCross / 2);// 画线到右下角
        shape.lineTo(width / 2, heightCross / 2);// 画线到右上角
        shape.lineTo(-width / 2, heightCross / 2);// 画线到左上角
        shape.lineTo(-width / 2, -heightCross / 2);// 画线到左下角
        shape.closePath();// 闭合路径形成一个完整的矩形

        // 3. 拉伸成几何体
        const geometry = new THREE.ExtrudeGeometry(shape, {
            steps: segmentCount,
            bevelEnabled: false,
            extrudePath: path
        });

        // 4. 创建 Mesh
        const framework = new THREE.Mesh(geometry, this.shareMaterials.framework);
        framework.position.y = height;

        framework.castShadow = true;
        return framework;
    }

    // 创建弧形的护栏
    _createCurvedGuardrail(radius, height) {
        // 1. 定义截面形状（护栏）
        const shape = new THREE.Shape();
        const width = this.guardrailWidth;   // 护栏宽度
        const heightCross = this.frameworkHeight / 2 + this.guardInterval || width * 0.5; // 护栏高度（厚度）

        shape.moveTo(-width / 2, -heightCross / 2);// 移动到矩形的左下角
        shape.lineTo(width / 2, -heightCross / 2);// 画线到右下角
        shape.lineTo(width / 2, heightCross / 2);// 画线到右上角
        shape.lineTo(-width / 2, heightCross / 2);// 画线到左上角
        shape.lineTo(-width / 2, -heightCross / 2);// 画线到左上角
        shape.closePath();// 闭合路径形成一个完整的矩形

        // 2. 创建路径（与之前一样，圆弧）
        const curvePoints = [];
        const segmentCount = 32;
        for (let i = 0; i <= segmentCount; i++) {
            const angle = (i / segmentCount) * this.curveAngle;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            curvePoints.push(new THREE.Vector3(x, 0, z));
        }
        const path = new THREE.CatmullRomCurve3(curvePoints);

        // 3. 拉伸成几何体
        const geometry = new THREE.ExtrudeGeometry(shape, {
            steps: segmentCount,
            bevelEnabled: false,
            extrudePath: path
        });

        // 4. 创建 Mesh
        const guardrail = new THREE.Mesh(geometry, this.shareMaterials.guardrail);
        guardrail.position.y = height;

        guardrail.castShadow = true;
        return guardrail;
    }

    // 创建弧形排列的滚筒
    _createCurvedDrum(angle) {
        const drumGeometry = new THREE.CylinderGeometry(
            this.drumRadius, this.drumRadius, this.conveyorWidth
        );
        const drum = new THREE.Mesh(drumGeometry, this.shareMaterials.drum);

        // 计算滚筒位置
        const x = Math.cos(angle) * this.curveRadius;
        const z = Math.sin(angle) * this.curveRadius;
        drum.position.set(x, this.conveyorHeight, z);

        // 调整滚筒方向使其切向于圆弧
        drum.rotation.y = -angle; // 使滚筒朝向圆心
        drum.rotation.z = Math.PI / 2; // 使滚筒轴与输送方向垂直

        drum.castShadow = true;
        return drum;
    }

    // 创建配合弧形的水平横梁
    _createCurvedCrossbeam(angle) {
        const crossbeamGeometry = new THREE.BoxGeometry(this.crossbeamLength, this.crossbeamHeight, this.crossbeamWidth);
        const crossbeam = new THREE.Mesh(crossbeamGeometry, this.shareMaterials.crossbeam);

        // 计算滚筒位置
        const x = Math.cos(angle) * this.curveRadius;
        const z = Math.sin(angle) * this.curveRadius;
        crossbeam.position.set(x, this.conveyorHeight / 4, z);

        // 调整滚筒方向使其切向于圆弧
        crossbeam.rotation.y = -angle; // 使滚筒朝向圆心
        crossbeam.rotation.z = Math.PI / 2; // 使滚筒轴与输送方向垂直

        crossbeam.castShadow = true;
        return crossbeam;
    }

    // 创建弧形的垂直支架
    _createCurvedLeftBracket(radius, height) {
        // 1. 定义截面形状（垂直支架）
        const shape = new THREE.Shape();
        const width = this.bracketWidth;   // 垂直支架宽度
        const heightCross = this.frameworkHeight / 2 + this.guardInterval || width * 0.5; // 垂直支架高度（厚度）

        shape.moveTo(-width / 2, -heightCross / 2);// 移动到矩形的左下角
        shape.lineTo(width / 2, -heightCross / 2);// 画线到右下角
        shape.lineTo(width / 2, heightCross / 2);// 画线到右上角
        shape.lineTo(-width / 2, heightCross / 2);// 画线到左上角
        shape.closePath();// 闭合路径形成一个完整的矩形

        // 2. 创建路径（与之前一样，圆弧）
        const curvePoints = [];
        const segmentCount = 32;
        for (let i = 0; i <= segmentCount; i++) {
            const angle = (i / segmentCount) * this.curveAngle / 20;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            curvePoints.push(new THREE.Vector3(x, 0, z));
        }
        const path = new THREE.CatmullRomCurve3(curvePoints);

        // 3. 拉伸成几何体
        const geometry = new THREE.ExtrudeGeometry(shape, {
            steps: 120,
            bevelEnabled: false,
            extrudePath: path
        });

        // 4. 创建 Mesh
        const bracket = new THREE.Mesh(geometry, this.shareMaterials.bracket);
        bracket.position.y = height / 2;

        bracket.castShadow = true;
        return bracket;
    }

    _createCurvedcenterBracket(radius, height) {
        // 1. 定义截面形状（垂直支架）
        const shape = new THREE.Shape();
        const width = this.bracketWidth;   // 垂直支架宽度
        const heightCross = this.frameworkHeight / 2 + this.guardInterval || width * 0.5; // 垂直支架高度（厚度）

        shape.moveTo(-width / 2, -heightCross / 2);// 移动到矩形的左下角
        shape.lineTo(width / 2, -heightCross / 2);// 画线到右下角
        shape.lineTo(width / 2, heightCross / 2);// 画线到右上角
        shape.lineTo(-width / 2, heightCross / 2);// 画线到左上角
        shape.closePath();// 闭合路径形成一个完整的矩形

        // 2. 创建路径（与之前一样，圆弧）
        const curvePoints = [];
        const segmentCount = 32;
        for (let i = 0; i <= segmentCount; i++) {
            const angle = (i / segmentCount) * this.curveAngle / 20;
            const x = Math.cos(this.curveAngle / 2 - angle) * radius;
            const z = Math.sin(this.curveAngle / 2 - angle) * radius;
            curvePoints.push(new THREE.Vector3(x, 0, z));
        }
        const path = new THREE.CatmullRomCurve3(curvePoints);

        // 3. 拉伸成几何体
        const geometry = new THREE.ExtrudeGeometry(shape, {
            steps: segmentCount,
            bevelEnabled: false,
            extrudePath: path
        });

        // 4. 创建 Mesh
        const bracket = new THREE.Mesh(geometry, this.shareMaterials.bracket);
        bracket.position.y = height / 2;

        bracket.castShadow = true;
        return bracket;
    }

    // 创建弧形的垂直支架
    _createCurvedRightBracket(radius, height) {
        // 1. 定义截面形状（垂直支架）
        const shape = new THREE.Shape();
        const width = this.bracketWidth;   // 垂直支架宽度
        const heightCross = this.frameworkHeight / 2 + this.guardInterval || width * 0.5; // 垂直支架高度（厚度）

        shape.moveTo(-width / 2, -heightCross / 2);// 移动到矩形的左下角
        shape.lineTo(width / 2, -heightCross / 2);// 画线到右下角
        shape.lineTo(width / 2, heightCross / 2);// 画线到右上角
        shape.lineTo(-width / 2, heightCross / 2);// 画线到左上角
        shape.closePath();// 闭合路径形成一个完整的矩形

        // 2. 创建路径（与之前一样，圆弧）
        const curvePoints = [];
        const segmentCount = 32;
        for (let i = 0; i <= segmentCount; i++) {
            const angle = (i / segmentCount) * this.curveAngle / 20;
            const x = Math.cos(this.curveAngle - angle) * radius;
            const z = Math.sin(this.curveAngle - angle) * radius;
            curvePoints.push(new THREE.Vector3(x, 0, z));
        }
        const path = new THREE.CatmullRomCurve3(curvePoints);

        // 3. 拉伸成几何体
        const geometry = new THREE.ExtrudeGeometry(shape, {
            steps: segmentCount,
            bevelEnabled: false,
            extrudePath: path
        });

        // 4. 创建 Mesh
        const bracket = new THREE.Mesh(geometry, this.shareMaterials.bracket);
        bracket.position.y = height / 2;

        bracket.castShadow = true;
        return bracket;
    }

    // 创建水平横梁
    _createCrossbeam(x, y, z) {
        const crossbeamGeometry = new THREE.BoxGeometry(this.crossbeamLength, this.crossbeamHeight, this.crossbeamWidth);
        const crossbeam = new THREE.Mesh(crossbeamGeometry, this.shareMaterials.crossbeam);
        crossbeam.position.set(x, y, z);
        crossbeam.castShadow = true;
        return crossbeam;
    }

    // 全结构更新方法
    _updateAllStructure() {
        // 移除所有旧组件
        this._removeAllComponents();

        // 重新初始化结构
        this._initStructure();
    }

    // 调整输送线角度的方法
    setRotation(angle) {
        this.group.rotation.y = Math.PI * (angle / 180); // 设置旋转角度
    }

    // 移除全部组件
    _removeAllComponents() {
        this.group.remove(this.parts.frameworks);// 框架
        this.group.remove(this.parts.guardrails);// 护栏
        this.group.remove(this.parts.drums);// 滚筒
        this.group.remove(this.parts.crossbeams);// 水平横梁
        this.group.remove(this.parts.brackets);// 垂直支架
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

    // 获取输送线头部位置（起点）
    getHeadPosition() {
        const startAngle = 0;
        const x = Math.cos(startAngle) * this.curveRadius;
        const z = Math.sin(startAngle) * this.curveRadius;

        const localPos = new THREE.Vector3(x, this.conveyorHeight, z);
        const worldPos = localPos.clone();
        worldPos.applyMatrix4(this.group.matrixWorld);

        const direction = new THREE.Vector3(x, 0, z).normalize();
        direction.applyQuaternion(this.group.quaternion);

        return {
            position: worldPos,
            direction: direction,
            type: 'head'
        };
    }

    // 获取输送线尾部位置（终点）
    getTailPosition() {
        const endAngle = this.curveAngle;
        const x = Math.cos(endAngle) * this.curveRadius;
        const z = Math.sin(endAngle) * this.curveRadius;

        const localPos = new THREE.Vector3(x, this.conveyorHeight, z);
        const worldPos = localPos.clone();
        worldPos.applyMatrix4(this.group.matrixWorld);

        const direction = new THREE.Vector3(-Math.cos(endAngle), 0, -Math.sin(endAngle)).normalize();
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
            angle: this.angle,
            curveRadius: this.curveRadius,
            conveyorLength: this.conveyorLength,
            conveyorWidth: this.conveyorWidth,
            conveyorHeight: this.conveyorHeight,
            conveyorAngle: this.conveyorAngle,
            drumRadius: this.drumRadius,
            drumSpeed: this.drumSpeed,
            guardrailColor: this.guardrailColor
        };
    }
}
