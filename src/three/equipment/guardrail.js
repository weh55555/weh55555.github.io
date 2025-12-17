import * as THREE from 'three';

export default class Guardrail {
    constructor(scene) {
        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.parts = {};// 部件集合        

        // 预定义共享材质
        this.shareMaterials = {
            frame: new THREE.MeshPhongMaterial({
                color: 0xE6E8FA,
                specular: 0xffffff,
                shininess: 100, // 增加光泽度，值越大光泽越强
                reflectivity: 0.8 // 增加反射率，模拟金属反射效果
            })
        };
        
        this.baselength = 1;// 基座长度
        this.lowerColumnHeight = 2; // 下立柱高度
        this.upperColumnHeight = 11; // 上立柱高度
        this.guardrailWidth = 15; // 护栏宽度
        this.guardrailRadius = 0.05; // 护栏长度
        this.guardrailAngle = 0;// 护栏角度
        this.guardrailColor = this.shareMaterials.frame.color.getHex();// 周转箱颜色

        this.prelowerColumnHeight = this.lowerColumnHeight; // 用于检测下立柱高度变化
        this.preUpperColumnHeight = this.upperColumnHeight; // 用于检测上立柱高度变化
        this.preGuardrailWidth = this.guardrailWidth; // 用于检测护栏宽度变化
        this.preGuardrailAngle = this.guardrailAngle; // 用于检测护栏角度变化
        this.preGuardrailColor = this.guardrailColor;// 用于检测护栏颜色变化

        this._initStructure();
    }

    // 初始化结构
    _initStructure() {
        // 创建基座
        const baseY = this.baselength / 8;
        const baseX = this.guardrailWidth / 2;
        this.parts.bases = new THREE.Group();
        const leftBase = this._createBase(-baseX, baseY);
        const rightBase = this._createBase(baseX, baseY);
        this.parts.bases.add(leftBase, rightBase);

        // 创建下立柱
        const lowerColumnY = baseY + this.lowerColumnHeight / 2;
        this.parts.lowerColumns = new THREE.Group();
        const leftLowerColumn = this._createLowerColumn(-baseX, lowerColumnY);
        const rightLowerColumn = this._createLowerColumn(baseX, lowerColumnY); 
        this.parts.lowerColumns.add(leftLowerColumn, rightLowerColumn);

        // 创建上立柱
        const upperColumnY = lowerColumnY + this.lowerColumnHeight / 2 + this.upperColumnHeight / 2;
        this.parts.upperColumns = new THREE.Group();
        const leftUpperColumn = this._createUpperColumn(-baseX, upperColumnY);
        const rightUpperColumn = this._createUpperColumn(baseX, upperColumnY);
        this.parts.upperColumns.add(leftUpperColumn, rightUpperColumn);

        // 创建框架
        const frameY = lowerColumnY + this.lowerColumnHeight / 2 ;
        this.parts.frame = new THREE.Group();
        const lowerFrame = this._createFrame(0, frameY + baseY);
        const upperFrame = this._createFrame(0, frameY + this.upperColumnHeight - baseY);
        this.parts.frame.add(lowerFrame, upperFrame);

        // 创建护栏
        this.parts.guardrails = new THREE.Group();
        const interval = 0.5;
        const widthStep = this.guardrailWidth / interval;
        for (let i = 0; i <= widthStep; i++) {
            const Guardrail = this._createGuardrail01(-this.guardrailWidth / 2 + i * interval, upperColumnY);
            this.parts.guardrails.add(Guardrail);
        }
        const lengthStep = this.upperColumnHeight / interval;
        for (let i= 1; i < lengthStep; i++){
            const Guardrail = this._createGuardrail02(0, upperColumnY - this.upperColumnHeight / 2 + i * interval);
            Guardrail.rotation.z = Math.PI / 2;
            this.parts.guardrails.add(Guardrail);
        }

        this.group.rotation.y = Math.PI * (this.guardrailAngle / 180); // 设置旋转角度

        // ========== 组装 ==========
        this.group.add(
            this.parts.bases,// 基座
            this.parts.lowerColumns,// 下立柱
            this.parts.upperColumns,// 上立柱
            this.parts.frame,// 框架
            this.parts.guardrails,// 护栏
        );

        this.group.userData = {
            lowerColumnHeight: this.lowerColumnHeight,
            upperColumnHeight: this.upperColumnHeight,
            guardrailWidth: this.guardrailWidth,
            guardrailAngle: this.guardrailAngle,
            guardrailColor: this.guardrailColor,
        }

        this.group.name = "guardrail";

        this.scene.add(this.group);
    }

    // 修改结构方法
    update() {
        if (this.lowerColumnHeight !== this.prelowerColumnHeight) {
            this._updateAllStructure();
            this.prelowerColumnHeight = this.lowerColumnHeight;
        }

        if (this.upperColumnHeight !== this.preUpperColumnHeight) {
            this._updateAllStructure();
            this.preUpperColumnHeight = this.upperColumnHeight;
        }

        if (this.guardrailWidth !== this.preGuardrailWidth) {
            this._updateAllStructure();
            this.preGuardrailWidth = this.guardrailWidth;
        }

        if (this.guardrailAngle !== this.preGuardrailAngle) {
            this._updateAllStructure();
            this.preGuardrailAngle = this.guardrailAngle;
        }

        if (this.guardrailAngle !== this.preGuardrailAngle) {
            this.setRotation(this.guardrailAngle);
            this.preGuardrailAngle = this.guardrailAngle;
        }

        if (this.guardrailColor !== this.preGuardrailColor) {
            this.shareMaterials.frame.color.set(this.guardrailColor);
            this._updateAllStructure();
            this.preGuardrailColor = this.guardrailColor;
        }
    }

    // 调整输送线角度的方法
    setRotation(angle) {
        this.group.rotation.y = Math.PI * (angle / 180); // 设置旋转角度
    }

    // 新增基座
    _createBase(x, y) {
        const geometry = new THREE.BoxGeometry(this.baselength, this.baselength / 4, this.baselength);
        const base = new THREE.Mesh(geometry, this.shareMaterials.frame);
        base.position.set(x, y, 0);
        return base;
    }

    // 新增下立柱
    _createLowerColumn(x, y) {
        const geometry = new THREE.BoxGeometry(this.baselength / 4, this.lowerColumnHeight, this.baselength / 4);
        const lowerColumn = new THREE.Mesh(geometry, this.shareMaterials.frame);
        lowerColumn.position.set(x, y, 0);
        return lowerColumn;
    }

    // 新增上立柱
    _createUpperColumn(x, y) {
        const geometry = new THREE.BoxGeometry(this.baselength / 4, this.upperColumnHeight, this.baselength / 4);
        const upperColumn = new THREE.Mesh(geometry, this.shareMaterials.frame);
        upperColumn.position.set(x, y, 0);
        return upperColumn;
    }

    // 新增框架
    _createFrame(x, y) {
        const geometry = new THREE.BoxGeometry(this.guardrailWidth, this.baselength / 4, this.baselength / 4);
        const frame = new THREE.Mesh(geometry, this.shareMaterials.frame);
        frame.position.set(x, y, 0);
        return frame;
    }

    // 新增护栏
    _createGuardrail01(x, y) {
        const geometry = new THREE.CylinderGeometry(this.guardrailRadius, this.guardrailRadius, this.upperColumnHeight);
        const guardrail = new THREE.Mesh(geometry, this.shareMaterials.frame);
        guardrail.position.set(x, y, 0);
        return guardrail;
    }

    // 新增护栏
    _createGuardrail02(x, y) {
        const geometry = new THREE.CylinderGeometry(this.guardrailRadius, this.guardrailRadius, this.guardrailWidth);
        const guardrail = new THREE.Mesh(geometry, this.shareMaterials.frame);
        guardrail.position.set(x, y, 0);
        return guardrail;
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
        this.group.remove(this.parts.bases);// 基座
        this.group.remove(this.parts.lowerColumns);// 下立柱
        this.group.remove(this.parts.upperColumns);// 上立柱
        this.group.remove(this.parts.frame);// 框架
        this.group.remove(this.parts.guardrails);// 护栏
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

    // 导入方法的重构护栏属性
    updateParameters(params) {
        if (params.lowerColumnHeight) this.lowerColumnHeight = params.lowerColumnHeight;
        if (params.upperColumnHeight) this.upperColumnHeight = params.upperColumnHeight;
        if (params.guardrailWidth) this.guardrailWidth = params.guardrailWidth;
        if (params.guardrailAngle) this.guardrailAngle = params.guardrailAngle;
        if (params.guardrailColor) {
            this.shareMaterials.frame.color.set(params.guardrailColor);
            this.guardrailColor = params.guardrailColor;
        }   
        
        // 触发结构重建
        this._updateAllStructure();

        this.prelowerColumnHeight = this.lowerColumnHeight; // 用于检测下立柱高度变化
        this.preUpperColumnHeight = this.upperColumnHeight; // 用于检测上立柱高度变化
        this.preGuardrailWidth = this.guardrailWidth; // 用于检测护栏宽度变化
        this.preGuardrailAngle = this.guardrailAngle; // 用于检测护栏角度变化
        this.preGuardrailColor = this.guardrailColor;// 用于检测护栏颜色变化
    }
}