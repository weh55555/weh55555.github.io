// 周转箱代码
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import gsap from 'gsap';

export default class TurnoverBox {
    constructor(scene) {
        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.parts = {};// 部件集合

        this.containerId = null;
        this.taskId = null;

        this.turnoverBoxAngle = 0;// 周转箱角度
        this.boxHeight = 2.48;// 周转箱高度
        this.boxLength = 6.00;// 周转箱长度
        this.boxWidth = 4.00;// 周转箱宽度
        this.boxThickness = 0.05;// 周转箱厚度

        // 缓存临时变量，避免频繁new
        this._tempVector = new THREE.Vector3();

        // 预定义共享材质
        this.shareMaterials = {
            turnoverBox: new THREE.MeshStandardMaterial({
                color: 0x023b80,        // 保持灰色
                roughness: 0.3,         // 塑料通常有一定光滑度
                metalness: 0.05,        // 轻微金属感，增加塑料质感
                emissive: 0x050505,     // 轻微自发光，模拟塑料的光泽
                side: THREE.DoubleSide, // 双面渲染
            }),
        }
        this.turnoverBoxColor = this.shareMaterials.turnoverBox.color.getHex();// 周转箱颜色

        this.preBoxHeight = this.boxHeight;// 用于检测周转箱高度变化
        this.preBoxLength = this.boxLength;// 用于检测周转箱长度变化
        this.preBoxWidth = this.boxWidth;// 用于检测周转箱宽度变化
        this.preturnoverBoxAngle = this.turnoverBoxAngle;// 用于检测周转箱角度变化
        this.preTurnoverBoxColor = this.turnoverBoxColor;// 用于检测周转箱颜色变化

        // 物理相关属性
        this.physics = null;
        this.physicsBodies = new Map(); // 存储物理体，key为Three.js对象
        this.physicsEnabled = true; // 是否启用物理
        
        // 缓存每个表面的上一次世界位置和旋转
        this.surfacePositions = new Map();
        this.surfaceQuaternions = new Map();

        this._initStructure();
    }

    // 初始化结构
    _initStructure() {
        // 底面
        this.parts.bottomSurface = new THREE.Group();
        const bottomSurface = this._createBottomSurface(0, this.boxThickness / 2, 0);
        const side1 = this.createSide1((this.boxWidth + this.boxThickness) / 2, this.boxHeight / 2, 0);
        const side2 = this.createSide1(-(this.boxWidth + this.boxThickness) / 2, this.boxHeight / 2, 0);
        const side3 = this.createSide2(0, this.boxHeight / 2, (this.boxLength - this.boxThickness) / 2);
        const side4 = this.createSide2(0, this.boxHeight / 2, -(this.boxLength - this.boxThickness) / 2);
        this.parts.bottomSurface.add(bottomSurface, side1, side2, side3, side4);

        // 组装
        this.group.add(
            this.parts.bottomSurface // 底面
        );

        this.group.rotation.y = Math.PI * (this.turnoverBoxAngle / 180); // 设置旋转角度
        this.group.name = "turnoverBox";

        // 不要自动添加到场景，让用户自己决定何时添加
        // this.scene.add(this.group);
    }

    _createBottomSurface(x, y, z) {
        const bottomSurfaceGeometry = new THREE.BoxGeometry(this.boxWidth, this.boxThickness, this.boxLength);
        const bottomSurface = new THREE.InstancedMesh(bottomSurfaceGeometry, this.shareMaterials.turnoverBox);
        bottomSurface.position.set(x, y, z);
        return bottomSurface;
    }

    createSide1(x, y, z) {
        const SideGeometry = new THREE.BoxGeometry(this.boxThickness, this.boxHeight, this.boxLength);
        const Side = new THREE.Mesh(SideGeometry, this.shareMaterials.turnoverBox);
        Side.position.set(x, y, z)
        return Side;
    }

    createSide2(x, y, z) {
        const SideGeometry = new THREE.BoxGeometry(this.boxWidth, this.boxHeight, this.boxThickness);
        const Side = new THREE.Mesh(SideGeometry, this.shareMaterials.turnoverBox);
        Side.position.set(x, y, z)
        return Side;
    }

    // 在线修改办法
    update() {
        // 检测是否需要更新
        if (this.boxHeight !== this.preBoxHeight ||
            this.boxLength !== this.preBoxLength ||
            this.boxWidth !== this.preBoxWidth ||
            this.turnoverBoxAngle !== this.preturnoverBoxAngle) {
            this._updateAllStructure();

            // 更新缓存值
            this.preBoxHeight = this.boxHeight;
            this.preBoxLength = this.boxLength;
            this.preBoxWidth = this.boxWidth;
            this.preturnoverBoxAngle = this.turnoverBoxAngle;
        }

        if (this.turnoverBoxColor !== this.preTurnoverBoxColor) {
            this.shareMaterials.turnoverBox.color.set(this.turnoverBoxColor);
            this._updateAllStructure();
            this.preTurnoverBoxColor = this.turnoverBoxColor;
        }
        
        // 更新物理体的位置和旋转
        this.updatePhysicsBodies();
    }
    
    // 更新物理体的位置和旋转
    updatePhysicsBodies() {
        if (!this.physics || this.physicsBodies.size === 0) return;
        
        // 确保更新所有对象的矩阵世界
        this.group.updateMatrixWorld(true);
        
        this.parts.bottomSurface.children.forEach(surface => {
            // 获取3D模型的世界坐标和旋转
            const worldPosition = new THREE.Vector3();
            const worldQuaternion = new THREE.Quaternion();
            surface.getWorldPosition(worldPosition);
            surface.getWorldQuaternion(worldQuaternion);
            
            // 检查位置或旋转是否发生变化
            let positionChanged = false;
            let quaternionChanged = false;
            
            const prevPosition = this.surfacePositions.get(surface);
            const prevQuaternion = this.surfaceQuaternions.get(surface);
            
            if (!prevPosition) {
                positionChanged = true;
                this.surfacePositions.set(surface, worldPosition.clone());
            } else if (!prevPosition.equals(worldPosition)) {
                positionChanged = true;
                prevPosition.copy(worldPosition);
            }
            
            if (!prevQuaternion) {
                quaternionChanged = true;
                this.surfaceQuaternions.set(surface, worldQuaternion.clone());
            } else if (!prevQuaternion.equals(worldQuaternion)) {
                quaternionChanged = true;
                prevQuaternion.copy(worldQuaternion);
            }
            
            // 只有当位置或旋转发生变化时，才更新物理体
            if (positionChanged || quaternionChanged) {
                // 获取对应的物理体
                const body = this.physicsBodies.get(surface);
                if (body) {
                    // 更新物理体的位置和旋转
                    if (positionChanged) {
                        body.position.copy(new CANNON.Vec3(worldPosition.x, worldPosition.y, worldPosition.z));
                    }
                    if (quaternionChanged) {
                        body.quaternion.copy(new CANNON.Quaternion(worldQuaternion.x, worldQuaternion.y, worldQuaternion.z, worldQuaternion.w));
                    }
                }
            }
        });
    }

    // 设置物理引擎
    setPhysics(physics) {
        this.physics = physics;
    }

    // 初始化物理体
    initPhysics() {
        if (!this.physics) return;
        
        // 清除旧的物理体
        this.clearPhysicsBodies();
        
        // 创建物理体
        this._createPhysics();
    }

    // 创建物理体
    _createPhysics() {
        if (!this.parts.bottomSurface || !this.physics) return;

        // 确保更新所有对象的矩阵世界，这样才能正确获取世界坐标
        this.group.updateMatrixWorld(true);
        
        this.parts.bottomSurface.children.forEach(surface => {
            // 获取几何体的边界盒以计算尺寸
            const geometry = surface.geometry;
            const box3 = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position);
            const size = new THREE.Vector3();
            box3.getSize(size);
            
            // 计算半尺寸
            const halfSize = new THREE.Vector3(
                size.x / 2, 
                size.y / 2, 
                size.z / 2
            );

            // 获取3D模型的世界坐标和旋转
            const worldPosition = new THREE.Vector3();
            const worldQuaternion = new THREE.Quaternion();
            surface.getWorldPosition(worldPosition);
            surface.getWorldQuaternion(worldQuaternion);

            // 创建物理体
            const surfaceBody = this.physics.createBoxBody(
                { x: halfSize.x, y: halfSize.y, z: halfSize.z },
                { 
                    mass: 0,
                }
            );
            
            // 不传递Three.js对象给addBody，避免物理引擎自动同步位置
            // 这样可以保持我们的模型结构不变
            this.physics.addBody(surfaceBody);
            this.physicsBodies.set(surface, surfaceBody);
            
            // 直接设置物理体的世界位置和旋转，确保与3D模型一致
            surfaceBody.position.copy(new CANNON.Vec3(worldPosition.x, worldPosition.y, worldPosition.z));
            surfaceBody.quaternion.copy(new CANNON.Quaternion(worldQuaternion.x, worldQuaternion.y, worldQuaternion.z, worldQuaternion.w));
        });
    }
    

    // 清除所有物理体
    clearPhysicsBodies() {
        if (!this.physics) return;

        this.physicsBodies.forEach(body => {
            this.physics.removeBody(body);
        });
        this.physicsBodies.clear();
    }

    // 更新物理体位置和旋转
    _syncPhysicsBody() {
        if (!this.physics || this.physicsBodies.size === 0) return;

        const boxBody = this.physicsBodies.get(this.group);
        if (boxBody) {
            // 获取世界坐标
            const worldPosition = this.group.getWorldPosition(new THREE.Vector3());
            const worldQuaternion = this.group.getWorldQuaternion(new THREE.Quaternion());

            // 更新物理体位置和旋转
            boxBody.position.set(worldPosition.x, worldPosition.y, worldPosition.z);
            boxBody.quaternion.set(worldQuaternion.x, worldQuaternion.y, worldQuaternion.z, worldQuaternion.w);
        }
    }

    // 全结构更新方法
    _updateAllStructure() {
        // 移除所有旧组件
        this._removeAllComponents();

        // 重新初始化结构
        this._initStructure();
        
        // 如果启用了物理，重新创建物理体
        if (this.physicsEnabled && this.physics) {
            this.initPhysics();
        }
    }

    // 移除全部组件
    _removeAllComponents() {
        this.group.remove(this.parts.bottomSurface);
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

    // 计算容器的世界坐标
    calculateWorldPosition() {
        // 获取容器在世界坐标系中的位置和旋转角度
        this.group.updateMatrixWorld(true);
        const worldMatrix = new THREE.Matrix4().copy(this.group.matrixWorld);

        // 创建容器的局部坐标向量
        const localPosition = new THREE.Vector3(this.group.x, this.group.y, this.group.z);

        // 使用矩阵变换计算世界坐标，正确处理旋转
        const worldPosition = localPosition.applyMatrix4(worldMatrix);

        return worldPosition;
    }

    // 设置料箱的输送线管理器
    setConveyorManager(manager) {
        this.conveyorManager = manager;
    }

    // 获取料箱当前所在的输送线
    getCurrentConveyor() {
        if (this.conveyorManager) {
            return this.conveyorManager.findCurrentConveyor(this);
        }
        return null;
    }

    // 获取料箱前方的下一条输送线
    getNextConveyor() {
        if (this.conveyorManager) {
            const currentConveyor = this.conveyorManager.findCurrentConveyor(this);
            return this.conveyorManager.findNextConveyor(this, currentConveyor);
        }
        return null;
    }
    // ========== GSAP 动画接口 ==========

    // 获取当前世界位置（复用缓存向量）
    _getWorldPosition() {
        return this.group.getWorldPosition(this._tempVector);
    }

    set positionX(value) {
        // 复用 _tempVector 获取当前世界位置
        this.group.getWorldPosition(this._tempVector);
        this._tempVector.x = value;

        // 转换为局部坐标
        if (this.group.parent) {
            this.group.parent.worldToLocal(this._tempVector);
        }

        // 设置局部位置
        this.group.position.copy(this._tempVector);
    }

    set positionZ(value) {
        // 复用 _tempVector 获取当前世界位置
        this.group.getWorldPosition(this._tempVector);
        this._tempVector.z = value;

        // 转换为局部坐标
        if (this.group.parent) {
            this.group.parent.worldToLocal(this._tempVector);
        }

        // 设置局部位置
        this.group.position.copy(this._tempVector);
    }

    get positionX() {
        return this.group.getWorldPosition(this._tempVector).x;
    }

    get positionZ() {
        return this.group.getWorldPosition(this._tempVector).z;
    }

    // 使用 GSAP 移动周转箱
    gsapXMoveTo(targetX, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            positionX: targetX,
            duration: duration,
            ease: ease,
            onUpdate: () => {
                // 同步物理体位置和旋转
                this._syncPhysicsBody();
            }
        })
    }

    // 使用 GSAP 移动周转箱
    gsapZMoveTo(targetZ, duration = 1, ease = "power1.inOut") {
        return gsap.to(this, {
            positionZ: targetZ,
            duration: duration,
            ease: ease,
            onUpdate: () => {
                // 同步物理体位置和旋转
                this._syncPhysicsBody();
            }
        })
    }

    gaspMoveTo(x, z, baseDuration = 1) {
        const tl = gsap.timeline();

        tl.add(this.gsapXMoveTo(x, baseDuration), "+=0.2");
        tl.add(this.gsapZMoveTo(z, baseDuration), "+=0.2");

        return tl;
    }
}

