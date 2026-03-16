import * as THREE from 'three';
import rollerConveyor from './rollerConveyor';
import curvedRollerConveyor from './curvedRollerConveyor';

//  输送线连接器类 - 用于管理输送线的创建、连接和延伸
export class ConveyorLinker {
    // 构造函数
    constructor(scene, onConveyorCreated, onConveyorDeleted) {
        this.scene = scene;
        this.onConveyorCreated = onConveyorCreated;
        this.onConveyorDeleted = onConveyorDeleted;
        this.conveyors = [];
        this.isActive = false;
        this.defaultLength = 16;
        this.defaultWidth = 4;
        this.defaultHeight = 4;
        this.defaultCurveRadius = 8;
        this.defaultCurveAngle = 90;
        this.connectionThreshold = 2.0;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        this.enabled = false;
    }

    // 启用连接器
    enable() {
        this.isActive = true;
        this.enabled = true;
    }

    // 禁用连接器
    disable() {
        this.isActive = false;
        this.enabled = false;
    }

    // 切换连接器状态
    toggle() {
        if (this.isActive) {
            this.disable();
        } else {
            this.enable();
        }
        return this.isActive;
    }

    // 添加输送线到管理列表
    addConveyor(conveyor) {
        if (!this.conveyors.includes(conveyor)) {
            this.conveyors.push(conveyor);
        }
    }

    // 更新主输送线的所有关联透明段参数
    updateExtensions(mainConveyor) {
        if (!mainConveyor) return;
                
        // 遍历所有透明段，找出与该主输送线关联的透明段
        this.conveyors.forEach(conveyor => {
            if (conveyor._isTransparent && conveyor !== mainConveyor) {
                
                // 检查透明段是否属于当前主输送线
                const isAssociated = 
                    conveyor._parentConveyor.equipmentId === mainConveyor.equipmentId || 
                    this._isExtensionAssociated(mainConveyor, conveyor);
                
                if (isAssociated) {                    
                    // 先更新内部变量
                    conveyor.conveyorLength = mainConveyor.conveyorLength;
                    conveyor.conveyorWidth = mainConveyor.conveyorWidth;
                    conveyor.conveyorHeight = mainConveyor.conveyorHeight;
                    conveyor.conveyorAngle = mainConveyor.conveyorAngle;
                    conveyor.curveRadius = mainConveyor.curveRadius || this.defaultCurveRadius;
                    conveyor.angle = mainConveyor.angle || this.defaultCurveAngle;
                    
                    // 更新内部辅助变量
                    conveyor.drumLength = conveyor.conveyorWidth;
                    conveyor.crossbeamLength = conveyor.conveyorWidth;
                    conveyor.liftTransferWidth = conveyor.conveyorWidth - 0.1;
                    conveyor.frameworkLength = conveyor.conveyorLength;
                    conveyor.guardrailLength = conveyor.conveyorLength - 0.2;
                    conveyor.bracketheight = conveyor.conveyorHeight;
                    
                    // 直接调用输送线的 update 方法，确保所有参数都被正确更新
                    if (conveyor.update) {
                        conveyor.update();
                    } else if (conveyor._updateAllStructure) {
                        conveyor._updateAllStructure();
                    }
                    
                    // 重新计算透明延伸段的位置，确保其与源输送线保持正确的连接关系
                    const mainEndpoints = mainConveyor.getEndpoints();
                    const conveyorEndpoints = conveyor.getEndpoints();
                    
                    // 确定透明延伸段连接到源输送线的哪个端点
                    const headDistance = mainEndpoints.head.position.distanceTo(conveyorEndpoints.tail.position);
                    const tailDistance = mainEndpoints.tail.position.distanceTo(conveyorEndpoints.head.position);
                    
                    if (headDistance < tailDistance) {
                        // 透明延伸段连接到源输送线的头部（延伸段的尾部连接到源头部）
                        this._calculatePositionAndRotation(mainEndpoints.head, conveyor, 'head');
                    } else {
                        // 透明延伸段连接到源输送线的尾部（延伸段的头部连接到源尾部）
                        this._calculatePositionAndRotation(mainEndpoints.tail, conveyor, 'tail');
                    }
                }
            }
        });
    }

    // 检查透明段是否与主输送线关联（基于位置和方向）
    _isExtensionAssociated(mainConveyor, extension) {
        if (!mainConveyor.group || !extension.group) return false;
        
        const mainPos = mainConveyor.group.position;
        const extPos = extension.group.position;
        const distance = mainPos.distanceTo(extPos);
        
        // 如果距离在合理范围内（小于60），认为可能是关联的
        if (distance > 60) return false;
        
        // 检查方向是否匹配
        const mainEndpoints = mainConveyor.getEndpoints();
        const extEndpoints = extension.getEndpoints();
        
        // 检查透明段是否连接到主输送线的任何一端
        const headDistance = mainEndpoints.head.position.distanceTo(extEndpoints.tail.position);
        const tailDistance = mainEndpoints.tail.position.distanceTo(extEndpoints.head.position);
        
        return headDistance < this.connectionThreshold || tailDistance < this.connectionThreshold;
    }

    // 从管理列表中移除输送线
    removeConveyor(conveyor) {
        const index = this.conveyors.indexOf(conveyor);
        if (index > -1) {
            this.conveyors.splice(index, 1);
            if (this.onConveyorDeleted) {
                this.onConveyorDeleted(conveyor);
            }
        }
    }

    // 获取所有输送线，包括主输送线和透明段
    getConveyors() {
        return this.conveyors;
    }

    // 清空所有输送线，包括主输送线和透明段
    clearAll() {
        this.conveyors = [];
    }

    // 计算两个方向向量之间的夹角（度）
    calculateTurnAngle(direction1, direction2) {
        const angle1 = Math.atan2(direction1.x, direction1.z);
        const angle2 = Math.atan2(direction2.x, direction2.z);

        let diff = angle2 - angle1;
        while (diff > Math.PI) diff -= 2 * Math.PI;
        while (diff < -Math.PI) diff += 2 * Math.PI;

        return THREE.MathUtils.radToDeg(Math.abs(diff));
    }

    // 判断是否应该创建曲线输送线
    shouldCreateCurved(sourceEndpoint, targetPos) {
        const sourceDir = sourceEndpoint.direction.clone();
        const targetDir = targetPos.clone().sub(sourceEndpoint.position).normalize();

        const turnAngle = this.calculateTurnAngle(sourceDir, targetDir);

        return turnAngle > 15 && turnAngle < 165;
    }

    // 为输送线应用透明材质
    applyTransparentMaterial(conveyor) {
        if (!conveyor || !conveyor.shareMaterials) return;

        const transparentOpacity = 0.3;

        Object.keys(conveyor.shareMaterials).forEach(key => {
            const material = conveyor.shareMaterials[key];
            if (material && material.opacity !== undefined) {
                material.transparent = true;
                material.opacity = transparentOpacity;
                material.needsUpdate = true;
            }
        });

        if (conveyor.parts) {
            Object.values(conveyor.parts).forEach(partGroup => {
                if (partGroup && partGroup.children) {
                    partGroup.children.forEach(child => {
                        if (child.material) {
                            child.material.transparent = true;
                            child.material.opacity = transparentOpacity;
                            child.material.needsUpdate = true;
                        }
                    });
                }
            });
        }

        conveyor._isTransparent = true;
    }

    // 使输送线变为不透明
    makeConveyorSolid(conveyor) {
        if (!conveyor || !conveyor.shareMaterials) return;

        const defaultOpacity = 1.0;

        Object.keys(conveyor.shareMaterials).forEach(key => {
            const material = conveyor.shareMaterials[key];
            if (material && material.opacity !== undefined) {
                material.transparent = false;
                material.opacity = defaultOpacity;
                material.needsUpdate = true;
            }
        });

        if (conveyor.parts) {
            Object.values(conveyor.parts).forEach(partGroup => {
                if (partGroup && partGroup.children) {
                    partGroup.children.forEach(child => {
                        if (child.material) {
                            child.material.transparent = false;
                            child.material.opacity = defaultOpacity;
                            child.material.needsUpdate = true;
                        }
                    });
                }
            });
        }

        conveyor._isTransparent = false;
    }

    // 找到最近的端点，排除指定的输送线
    findNearestEndpoint(targetPos, excludeConveyor = null) {
        let nearest = null;
        let minDist = Infinity;

        this.conveyors.forEach(conveyor => {
            if (conveyor === excludeConveyor || !conveyor.getEndpoints) return;

            const endpoints = conveyor.getEndpoints();

            [endpoints.head, endpoints.tail].forEach(endpoint => {
                const dist = endpoint.position.distanceTo(targetPos);
                if (dist < minDist && dist < this.connectionThreshold) {
                    minDist = dist;
                    nearest = {
                        conveyor: conveyor,
                        endpoint: endpoint,
                        distance: dist
                    };
                }
            });
        });

        return nearest;
    }

    // 处理鼠标点击事件，创建或删除输送线
    handleMouseClick(mouseX, mouseY, camera) {
        try {
            if (!this.isActive) return null;

            this.mouse.x = mouseX;
            this.mouse.y = mouseY;
            this.raycaster.setFromCamera(this.mouse, camera);

            const allConveyorMeshes = [];
            this.conveyors.forEach(conveyor => {
                if (conveyor.group) {
                    conveyor.group.traverse(child => {
                        if (child.isMesh) {
                            child.userData._parentConveyor = conveyor;
                            allConveyorMeshes.push(child);
                        }
                    });
                }
            });

            const intersects = this.raycaster.intersectObjects(allConveyorMeshes, true);

            if (intersects.length > 0) {
                let hitConveyor = null;
                let hitObject = intersects[0].object;

                while (hitObject && !hitConveyor) {
                    if (hitObject.userData && hitObject.userData._parentConveyor) {
                        hitConveyor = hitObject.userData._parentConveyor;
                    }
                    hitObject = hitObject.parent;
                }

                if (hitConveyor && hitConveyor._isTransparent) {
                    // 获取端点信息（必须在删除前获取）
                    const endpoints = hitConveyor.getEndpoints();
                    const headEndpoint = { position: endpoints.head.position.clone(), direction: endpoints.head.direction.clone() };
                    const tailEndpoint = { position: endpoints.tail.position.clone(), direction: endpoints.tail.direction.clone() };

                    // 从场景中删除透明段
                    if (hitConveyor.group && hitConveyor.group.parent) {
                        hitConveyor.group.parent.remove(hitConveyor.group);
                    }
                    this.removeConveyor(hitConveyor);

                    // 创建不透明输送线
                    const config = hitConveyor.cloneConfig ? hitConveyor.cloneConfig() : {};
                    
                    // 计算新输送线的位置：使用透明延伸段的位置
                    // 计算新输送线的旋转：使用透明延伸段的旋转
                    const newConveyor = this._createConveyor(config, hitConveyor.group.position, hitConveyor.group.rotation);
                    
                    if (!newConveyor) return null;
                    
                    this.scene.add(newConveyor.group);
                    this.addConveyor(newConveyor);

                    // 记录新输送线关联的透明段
                    newConveyor._extensions = [];

                    // 调用回调添加拖拽
                    if (this.onConveyorCreated) {
                        this.onConveyorCreated(newConveyor, hitConveyor, 'confirmed');
                    }

                    // 在新输送线的两端创建透明延伸段
                    const newEndpoints = newConveyor.getEndpoints();
                    
                    // 从尾部创建延伸段 - 透明段的尾部连接到新输送线的尾部
                    const tailExt = this.createManualExtension(newConveyor, newEndpoints.tail, 'tail', true);
                    if (tailExt) {
                        newConveyor._extensions.push(tailExt);
                    }
                    
                    // 从头部创建延伸段 - 透明段的头部连接到新输送线的头部
                    const headExt = this.createManualExtension(newConveyor, newEndpoints.head, 'head', true);
                    if (headExt) {
                        newConveyor._extensions.push(headExt);
                    }

                    return newConveyor;
                }
            }
        } catch (e) {
            console.error('Error in handleMouseClick:', e);
        }

        return null;
    }

    // 创建输送线，根据是否为曲线选择不同的实现
    _createConveyor(config, position, rotation) {
        const isCurved = config.angle !== undefined && config.angle > 0;

        let newConveyor;
        if (isCurved) {
            newConveyor = new curvedRollerConveyor(this.scene, {
                conveyorWidth: config.conveyorWidth || this.defaultWidth,
                conveyorHeight: config.conveyorHeight || this.defaultHeight,
                curveRadius: config.curveRadius || this.defaultCurveRadius,
                angle: config.angle || this.defaultCurveAngle,
                conveyorAngle: config.conveyorAngle || 0
            });
        } else {
            newConveyor = new rollerConveyor(this.scene, {
                conveyorLength: config.conveyorLength || this.defaultLength,
                conveyorWidth: config.conveyorWidth || this.defaultWidth,
                conveyorHeight: config.conveyorHeight || this.defaultHeight,
                conveyorAngle: config.conveyorAngle || 0
            });
        }
        
        if (!newConveyor || !newConveyor.group) {
            console.error('Failed to create conveyor:', { isCurved, config });
            return null;
        }
        
        // 手动应用配置参数
        this._applyConfig(newConveyor, config);
        
        // 调用 _updateAllStructure 更新结构
        if (newConveyor._updateAllStructure) {
            newConveyor._updateAllStructure();
        }
        
        newConveyor.group.position.copy(position);
        newConveyor.group.rotation.copy(rotation);
        newConveyor.group.updateMatrixWorld(true);
        
        return newConveyor;
    }

    // 应用配置参数到输送线
    _applyConfig(conveyor, config) {
        conveyor.conveyorLength = config.conveyorLength || this.defaultLength;
        conveyor.conveyorWidth = config.conveyorWidth || this.defaultWidth;
        conveyor.conveyorHeight = config.conveyorHeight || this.defaultHeight;
        conveyor.conveyorAngle = config.conveyorAngle || 0;
        conveyor.drumRadius = config.drumRadius || 0.4;
        conveyor.frameworkLength = conveyor.conveyorLength;
        conveyor.guardrailLength = conveyor.conveyorLength - 0.2;
        conveyor.drumLength = conveyor.conveyorWidth;
        conveyor.crossbeamLength = conveyor.conveyorWidth;
        conveyor.bracketheight = conveyor.conveyorHeight;
    }

    // 计算延伸段的位置和旋转
    _calculatePositionAndRotation(sourceEndpoint, newConveyor, oppositeType) {
        // 重置延伸段的位置和旋转
        newConveyor.group.position.set(0, 0, 0);
        newConveyor.group.rotation.set(0, 0, 0);
        newConveyor.group.updateMatrixWorld(true);

        // 计算延伸段的长度
        const extensionLength = newConveyor.conveyorLength;
        
        // 计算延伸段的位置：
        // - 从源端点位置开始
        // - 沿着源端点的方向移动延伸段长度的一半
        // 这样可以确保延伸段与源输送线正确连接，而不是重合
        const extensionPosition = sourceEndpoint.position.clone();
        const direction = sourceEndpoint.direction.clone().normalize();
        
        // 计算延伸段的位置，使其与源输送线端点对齐
        // 对于直线输送线，我们需要确保延伸段的端点与源输送线的端点重合
        extensionPosition.add(direction.multiplyScalar(extensionLength / 2));
        
        console.log("源点位置:", sourceEndpoint.position);
        console.log("源点方向:", direction);
        console.log("延伸段长度:", extensionLength);
        console.log("延伸段位置:", extensionPosition);
        
        // 设置延伸段的位置
        newConveyor.group.position.copy(extensionPosition);
        newConveyor.group.updateMatrixWorld(true);

        // 计算延伸段的旋转：使其方向与源端点方向一致
        const sourceAngle = Math.atan2(sourceEndpoint.direction.x, sourceEndpoint.direction.z);
        
        // 设置延伸段的旋转
        newConveyor.group.rotation.y = sourceAngle;
        newConveyor.group.updateMatrixWorld(true);
        
        // 验证延伸段的端点位置
        const extensionEndpoints = newConveyor.getEndpoints();
        console.log("延伸段头部位置:", extensionEndpoints.head.position);
        console.log("延伸段尾部位置:", extensionEndpoints.tail.position);
        
        // 计算延伸段端点与源端点的距离
        const headDistance = extensionEndpoints.head.position.distanceTo(sourceEndpoint.position);
        const tailDistance = extensionEndpoints.tail.position.distanceTo(sourceEndpoint.position);
        console.log("延伸段头部与源端点距离:", headDistance);
        console.log("延伸段尾部与源端点距离:", tailDistance);
    }

    // 创建延伸输送线，根据是否为曲线选择不同的实现
    createExtensionConveyor(sourceConveyor, sourceEndpoint, oppositeType, isTransparent = true) {
        const config = sourceConveyor.cloneConfig ? sourceConveyor.cloneConfig() : {};

        const isCurved = this.shouldCreateCurved(sourceEndpoint, sourceEndpoint.position.clone().add(sourceEndpoint.direction.clone().multiplyScalar(10)));
        let newConveyor;

        if (isCurved) {
            newConveyor = new curvedRollerConveyor(this.scene, {
                conveyorWidth: config.conveyorWidth || this.defaultWidth,
                conveyorHeight: config.conveyorHeight || this.defaultHeight,
                curveRadius: config.curveRadius || this.defaultCurveRadius,
                angle: config.angle || this.defaultCurveAngle,
                conveyorAngle: 0
            });
        } else {
            newConveyor = new rollerConveyor(this.scene, {
                conveyorLength: config.conveyorLength || this.defaultLength,
                conveyorWidth: config.conveyorWidth || this.defaultWidth,
                conveyorHeight: config.conveyorHeight || this.defaultHeight,
                conveyorAngle: 0
            });
        }

        this._calculatePositionAndRotation(sourceEndpoint, newConveyor, oppositeType);
        console.log("新延伸段位置:", newConveyor.group.position);

        this.scene.add(newConveyor.group);

        if (isTransparent) {
            this.applyTransparentMaterial(newConveyor);
            newConveyor._parentConveyor = sourceConveyor;
        }

        this.addConveyor(newConveyor);

        if (this.onConveyorCreated) {
            this.onConveyorCreated(newConveyor, sourceConveyor, oppositeType);
        }

        return newConveyor;
    }

    // 在指定位置创建输送线，根据是否为曲线选择不同的实现
    createConveyorAtPosition(position, type = 'straight', config = {}) {
        const finalConfig = {
            conveyorLength: config.conveyorLength || this.defaultLength,
            conveyorWidth: config.conveyorWidth || this.defaultWidth,
            conveyorHeight: config.conveyorHeight || this.defaultHeight,
            conveyorAngle: config.conveyorAngle || 0,
            ...config
        };

        let newConveyor;
        if (type === 'curved') {
            newConveyor = new curvedRollerConveyor(this.scene, {
                ...finalConfig,
                curveRadius: config.curveRadius || this.defaultCurveRadius,
                angle: config.angle || this.defaultCurveAngle
            });
        } else {
            newConveyor = new rollerConveyor(this.scene, finalConfig);
        }

        newConveyor.group.position.copy(position);
        newConveyor.group.updateMatrixWorld(true);

        this.addConveyor(newConveyor);

        if (this.onConveyorCreated) {
            this.onConveyorCreated(newConveyor, null, null);
        }

        return newConveyor;
    }

    // 自动创建延伸段，根据是否为曲线选择不同的实现
    createAutoExtension(sourceConveyor) {
        if (!sourceConveyor || !sourceConveyor.getEndpoints) return [];

        const createdConveyors = [];
        const endpoints = sourceConveyor.getEndpoints();

        // 从尾部延伸 - 新输送线的头部连接到源尾部
        const tailConveyor = this.createExtensionConveyor(
            sourceConveyor, 
            endpoints.tail, 
            'head', 
            true
        );
        if (tailConveyor) createdConveyors.push(tailConveyor);

        // 从头部延伸 - 新输送线的尾部连接到源头部
        const headConveyor = this.createExtensionConveyor(
            sourceConveyor, 
            endpoints.head, 
            'tail', 
            true
        );
        if (headConveyor) createdConveyors.push(headConveyor);

        return createdConveyors;
    }

    // 手动创建延伸段，根据是否为曲线选择不同的实现
    createManualExtension(sourceConveyor, sourceEndpoint, oppositeType, needsDragUpdate = false) {
        try {
            const config = sourceConveyor.cloneConfig ? sourceConveyor.cloneConfig() : {};
            const isCurved = config.angle !== undefined && config.angle > 0;

            let newConveyor;
            if (isCurved) {
                newConveyor = new curvedRollerConveyor(this.scene, {
                    conveyorWidth: config.conveyorWidth || this.defaultWidth,
                    conveyorHeight: config.conveyorHeight || this.defaultHeight,
                    curveRadius: config.curveRadius || this.defaultCurveRadius,
                    angle: config.angle || this.defaultCurveAngle,
                    conveyorAngle: config.conveyorAngle || 0
                });
            } else {
                newConveyor = new rollerConveyor(this.scene, {
                    conveyorLength: config.conveyorLength || this.defaultLength,
                    conveyorWidth: config.conveyorWidth || this.defaultWidth,
                    conveyorHeight: config.conveyorHeight || this.defaultHeight,
                    conveyorAngle: config.conveyorAngle || 0
                });
            }

            if (!newConveyor || !newConveyor.group) {
                console.error('Failed to create conveyor:', { isCurved, config });
                return null;
            }

            // 手动应用配置参数
            this._applyConfig(newConveyor, config);

            // 调用 _updateAllStructure 更新结构
            if (newConveyor._updateAllStructure) {
                newConveyor._updateAllStructure();
            }

            // 计算位置和旋转
            this._calculatePositionAndRotation(sourceEndpoint, newConveyor, oppositeType);

            // 添加到场景
            console.log("添加手动创建的延伸段到场景", newConveyor);
            this.scene.add(newConveyor.group);
            
            // 应用透明材质
            this.applyTransparentMaterial(newConveyor);
            
            // 关联到源输送线
            newConveyor._parentConveyor = sourceConveyor;
            this.addConveyor(newConveyor);

            if (needsDragUpdate && this.onConveyorCreated) {
                this.onConveyorCreated(newConveyor, sourceConveyor, oppositeType);
            }

            return newConveyor;
        } catch (e) {
            console.error('Error in createManualExtension:', e);
            return null;
        }
    }

    // 更新方法（空实现）
    update(mouseX, mouseY, camera) {
    }

    // 释放资源
    dispose() {
        this.disable();
        this.conveyors = [];
    }

    // 设置默认配置
    setDefaultConfig(config) {
        if (config.length) this.defaultLength = config.length;
        if (config.width) this.defaultWidth = config.width;
        if (config.height) this.defaultHeight = config.height;
        if (config.curveRadius) this.defaultCurveRadius = config.curveRadius;
        if (config.curveAngle) this.defaultCurveAngle = config.curveAngle;
    }

    // 获取输送线数量
    getConveyorCount() {
        return this.conveyors.length;
    }

    // 获取最后创建的输送线
    getLastCreatedConveyor() {
        return this.conveyors.length > 0 ? this.conveyors[this.conveyors.length - 1] : null;
    }
}
