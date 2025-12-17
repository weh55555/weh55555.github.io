import * as THREE from 'three';

export default class Carton {
    constructor(scene) {
        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.parts = {};// 部件集合

        // 预定义共享材质 - 纸箱材质
        this.shareMaterials = {
            frame: new THREE.MeshPhongMaterial({
                color: 0xedcba4, // 纸箱常用的棕色
                specular: 0x333333, // 低高光，接近纸张质感
                shininess: 5, // 低光泽度，模拟纸质表面
                reflectivity: 0.1 // 低反射率，减少金属感
            }),
            gap: new THREE.MeshPhongMaterial({
                color: 0x9e7d54, // 缝隙颜色
                // color: 0x000000,
                specular: 0x333333, // 低高光，接近纸张质感
                shininess: 5, // 低光泽度，模拟纸质表面
                reflectivity: 0.1 // 低反射率，减少金属感
            })
        };
        
        this.cartonLength = 4;// 周转箱长度
        this.cartonWidth = 3;// 周转箱宽度
        this.cartonHeight = 2;// 周转箱高度
        this.cartonColor = this.shareMaterials.frame.color.getHex();// 周转箱颜色

        this.preCartonLength = this.cartonLength;// 用于检测纸箱长度变化
        this.preCartonWidth = this.cartonWidth;// 用于检测纸箱宽度变化
        this.preCartonHeight = this.cartonHeight;// 用于检测纸箱高度变化

        this._initStructure();
    }

    // 初始化结构
    _initStructure(){
        // 创建纸箱
        this.parts.frame = new THREE.Group();
        const frame = this._createFrame();
        this.parts.frame.add(frame);

        // 创建纸缝
        this.parts.gap = new THREE.Group();
        const gap1 = this._createGap01();
        const gap2 = this._createGap02(this.cartonLength / 2);
        const gap3 = this._createGap02(-this.cartonLength / 2);
        this.parts.gap.add(gap1, gap2, gap3);

        this.group.add(
            this.parts.frame,
            this.parts.gap
        );

        this.group.userData = {
            length: this.cartonLength,
            width: this.cartonWidth,
            height: this.cartonHeight,
            color: this.cartonColor
        };

        this.group.name = "carton";

        this.scene.add(this.group);
    }

    // 创建纸箱框架
    _createFrame() {
        const geometry = new THREE.BoxGeometry(this.cartonLength, this.cartonHeight, this.cartonWidth);
        const frame = new THREE.Mesh(geometry, this.shareMaterials.frame);
        frame.position.set(0, this.cartonHeight / 2, 0);
        return frame;
    }

    // 创建纸缝
    _createGap01() {
        const geometry = new THREE.BoxGeometry(this.cartonLength, 0.01, 0.02);
        const gap = new THREE.Mesh(geometry, this.shareMaterials.gap);
        gap.position.set(0, this.cartonHeight, 0);
        return gap;
    }

    // 创建纸缝
    _createGap02(x) {
        const geometry = new THREE.BoxGeometry(this.cartonWidth, 0.01, 0.02);
        const gap = new THREE.Mesh(geometry, this.shareMaterials.gap);
        gap.rotation.set(0, Math.PI / 2, 0, );
        gap.position.set(x, this.cartonHeight, 0);
        return gap;
    }

    // 修改结构方法
    update() {
        // 检测纸箱长度变化
        if (this.cartonLength !== this.preCartonLength) {
            this.preCartonLength = this.cartonLength;
            this._updateAllStructure();
        }

        // 检测纸箱宽度变化
        if (this.cartonWidth !== this.preCartonWidth) {
            this.preCartonWidth = this.cartonWidth;
            this._updateAllStructure();
        }

        // 检测纸箱高度变化
        if (this.cartonHeight !== this.preCartonHeight) {
            this.preCartonHeight = this.cartonHeight;
            this._updateAllStructure();
        }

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
        this.group.remove(this.parts.frame);
        this.group.remove(this.parts.gap);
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




}