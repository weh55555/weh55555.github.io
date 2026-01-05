// 单深位立库库位
import * as THREE from "three";
import { BaseEquipment } from './baseEquipment'

export default class ASRSShelf extends BaseEquipment {
    constructor(scene, config = {}) {
        const fullConfig = {
            equipmentType: "shelf",
            ...config
        }

        super(fullConfig);
        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.parts = {};               // 部件集合
        this.params = {                // 可调参数
            shelvesDepth: 1,    // 库位深度
            shelvesColumn: 1,    // 库位列数
            crossbarInterval: 0,    //横梁间距
            rowNum: 1,  //库位排数
            interval: 10, //库位间隔
            partitionSpace: 0.4,// 隔板间隔
            aisleInterval: 15,//巷道间隔
        };
        this.pickUpPosition = null;// 取料位地址
        this.disChargePosition = null;// 放料位地址
        this.bindedEquipmentId = null;// 绑定的设备编号
        this.shelvesHeight = 60;  // 货架初始高度
        this.storageLength = 6; // 单个库位长度
        this.storageWidth = 10;// 单个库位宽度
        this.storageHeight = 5; // 单个库位高度
        this.FloorHeight = 3;// 标准层高
        this.storageLevel = this.shelvesHeight / this.storageHeight; // 库位层数
        this.singleDeepShelfAngle = 0;// 单深位库位在Y轴的坐标

        this._isAlarming = false;// 是否报警
        this._isSelected = false;// 是否被选中
        this._blinkIntervalId = null;
        this.aisleNo = null;// 巷道编号

        this.colomnLength = 0.4;// 立库长度
        this.colomnWidth = 0.4;// 立库宽度
        this.crossbarWidth = 0.2;// 横梁宽度
        this.crossbarHeight = 0.4;//横梁高度
        this.supportLength = 0.4;// 立柱支撑长度
        this.supportWidth = 0.4;// 立柱支撑宽度

        // this.preshelvesHeight = this.shelvesHeight; // 用于检测高度变化
        this.preStorageLength = this.storageLength; // 用于检测库位长度变化
        this.preStorageWidth = this.storageWidth;// 用于检测库位宽度变化
        this.preStorageHeight = this.storageHeight;// 用于检测库位高度变化
        this.preStorageLevel = this.storageLevel;// 用于检测库位层数变化
        this.preRowNum = this.params.rowNum;// 用于检测库位排数变化
        // this.preInterval = this.params.interval;// 用于检测库位间隔变化
        this.preShelvesColumn = this.params.shelvesColumn;// 用于检测库位列数变化
        this.preShelvesDepth = this.params.shelvesDepth;// 用于检测库位深度变化
        this.preAisleInterval = this.params.aisleInterval;// 用于检测巷道间距变化
        this.preSingleDeepShelfAngle = this.singleDeepShelfAngle;// 用于检测单深位库位在Y轴的坐标变化

        // 预定义共享几何体
        this.shareGeometries = {
            column: new THREE.BoxGeometry(this.colomnWidth, this.shelvesHeight, this.colomnLength),// 立柱
            crossbar: new THREE.BoxGeometry(this.crossbarWidth, this.crossbarHeight, this.storageLength),// 横梁
            support: new THREE.BoxGeometry(this.supportWidth, this.supportLength, this.supportWidth),// 立柱支撑
        };

        // 预定义共享材质
        this.shareMaterials = {
            frame: new THREE.MeshPhongMaterial({
                color: 0xE6E8FA,
                specular: 0xffffff
            })
        };

        this._initStructure();
    }

    _initStructure() {
        // ========== 左列立柱 ==========
        this.parts.columns = new THREE.Group();
        for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
            const leftColumn01 = this._createColumn(-this.params.aisleInterval / 2 - this.storageWidth * depth, this.storageLength / 2)
            const leftColumn02 = this._createColumn(-this.params.aisleInterval / 2 - this.storageWidth - this.storageWidth * depth, this.storageLength / 2)
            this.parts.columns.add(leftColumn01, leftColumn02)
            // 根据库位列数更新
            for (let i = 0; i <= this.params.shelvesColumn; i++) {
                const leftColumn03 = this._createColumn(-this.params.aisleInterval / 2 - this.storageWidth * depth, -this.storageLength / 2 + this.storageLength * i)
                const leftColumn04 = this._createColumn(-this.params.aisleInterval / 2 - this.storageWidth - this.storageWidth * depth, -this.storageLength / 2 + this.storageLength * i)
                this.parts.columns.add(leftColumn03, leftColumn04)
            }
        }

        // ========== 右列立柱 ==========
        for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
            const rightColumn01 = this._createColumn(this.params.aisleInterval / 2 + this.storageWidth * depth, this.storageLength / 2)
            const rightColumn02 = this._createColumn(this.params.aisleInterval / 2 + this.storageWidth + this.storageWidth * depth, this.storageLength / 2)
            this.parts.columns.add(rightColumn01, rightColumn02)

            // 根据库位列数更新
            for (let i = 0; i <= this.params.shelvesColumn; i++) {
                const rightColumn03 = this._createColumn(this.params.aisleInterval / 2 + this.storageWidth * depth, -this.storageLength / 2 + this.storageLength * i)
                const rightColumn04 = this._createColumn(this.params.aisleInterval / 2 + this.storageWidth + this.storageWidth * depth, -this.storageLength / 2 + this.storageLength * i)
                this.parts.columns.add(rightColumn03, rightColumn04)
            }
        }

        // ========= 立柱支撑 =========
        const H = this.shelvesHeight;
        const h = this.FloorHeight;// 标准层高0.8m
        const layers = Math.floor(H / h);

        this.parts.supportBars = new THREE.Group();
        // this.parts.supportBars.name = 'supportBars';

        for (let j = 1; j < layers; j++) {
            for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
                // 左列立柱支撑
                const leftSupport01 = this._createSupportBar(-(this.params.aisleInterval + this.storageWidth) / 2 - this.storageWidth * depth, j, this.storageLength / 2);
                this.parts.supportBars.add(leftSupport01);
                // 根据库位列数更新
                for (let i = 0; i <= this.params.shelvesColumn; i++) {
                    const leftSupport02 = this._createSupportBar(-(this.params.aisleInterval + this.storageWidth) / 2 - this.storageWidth * depth, j, -this.storageLength / 2 + this.storageLength * i);
                    this.parts.supportBars.add(leftSupport02);
                }

                // 右列立柱支撑
                const rightSupport01 = this._createSupportBar((this.params.aisleInterval + this.storageWidth) / 2 + this.storageWidth * depth, j, this.storageLength / 2);
                this.parts.supportBars.add(rightSupport01);
                // 根据库位列数更新
                for (let i = 0; i <= this.params.shelvesColumn; i++) {
                    const rightSupport02 = this._createSupportBar((this.params.aisleInterval + this.storageWidth) / 2 + this.storageWidth * depth, j, -this.storageLength / 2 + this.storageLength * i);
                    this.parts.supportBars.add(rightSupport02);
                }
            }
        }

        // ========== 搁板 ==========
        this.parts.shelf = new THREE.Group();
        // this.parts.shelf.name = 'shelf';

        // ========== 搁板--横梁 ==========
        const crossbars = new THREE.Group();
        let crossbarNum = this.shelvesHeight / this.storageHeight;
        // 根据库位列数更新
        for (let j = 0; j < this.params.shelvesColumn; j++) {
            for (let i = 1; i <= crossbarNum; i++) {
                crossbars.add(this._createShelfSection(-(this.params.aisleInterval / 2 + this.storageWidth), -this.params.aisleInterval / 2, i, this.storageLength * j));
                crossbars.add(this._createShelfSection(this.params.aisleInterval / 2 + this.storageWidth, this.params.aisleInterval / 2, i, this.storageLength * j));
            }
        }
        this.parts.shelf.add(crossbars)
        // ========== 搁板--搁挡 ==========
        const bracketGeometry = new THREE.BoxGeometry(this.storageWidth, this.crossbarWidth, this.crossbarWidth);
        const bracketMaterial = new THREE.MeshPhongMaterial({
            color: 0xc58a45,
            specular: 0xffffff
        });
        const brackets = new THREE.Group();
        for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
        // 根据库位深度更新
            let bracketNum = (this.storageLength - 0.6) / (this.crossbarWidth + this.params.partitionSpace);
            // 根据库位列数更新
            for (let k = 0; k < this.params.shelvesColumn; k++) {
                for (let j = 1; j <= crossbarNum; j++) {
                    const bracketRight = new THREE.Group();
                    const bracketLeft = new THREE.Group();
                    for (let i = 0; i <= bracketNum; i++) {
                        // 右排搁挡
                        const bracket01 = new THREE.Mesh(bracketGeometry, this.shareMaterials.frame);
                        const x = (this.params.aisleInterval + this.storageWidth) / 2 + this.storageWidth * depth;
                        const y = 2 + (j - 1) * this.storageHeight;
                        const z = -0.3 + this.storageLength / 2 - (this.crossbarWidth + this.params.partitionSpace) * i + this.storageLength * k;
                        bracket01.position.set(x, y, z);

                        // 左排搁挡
                        const bracket02 = bracket01.clone();
                        bracket02.position.x = -(this.params.aisleInterval + this.storageWidth) / 2 - this.storageWidth * depth;

                        bracketLeft.add(bracket02);
                        bracketRight.add(bracket01);
                    }
                    // 添加层列排信息到userData
                    bracketRight.userData = {
                        level: j,
                        column: k + 1,
                        row: 1,
                        worldX: 0, // 初始化为0，后续会通过calculateWorldPositions更新
                        worldY: 0,
                        worldZ: 0
                    };
                    bracketLeft.userData = {
                        level: j,
                        column: k + 1,
                        row: 2,
                        worldX: 0, // 初始化为0，后续会通过calculateWorldPositions更新
                        worldY: 0,
                        worldZ: 0
                    };
                    brackets.add(bracketLeft, bracketRight);
                }
            }
        }
        this.parts.shelf.add(brackets);

        // ========== 组装 ==========
        this.group.add(
            this.parts.columns,// 立柱
            this.parts.supportBars,// 立柱支撑
            this.parts.shelf,// 搁板
        );

        this.group.rotation.y = Math.PI * (this.singleDeepShelfAngle / 180); // 设置旋转角度

        // 收集数据
        this.group.userData.storageLength = this.storageLength;// 单个库位长度
        this.group.userData.storageWidth = this.storageWidth;// 单个库位宽度
        this.group.userData.storageHeight = this.storageHeight;// 单个库位高度
        this.group.userData.storageLevel = this.storageLevel;// 库位层数
        this.group.userData.shelvesColumn = this.params.shelvesColumn;// 库位深度
        this.group.userData.rowNum = this.params.rowNum;//库位排数
        this.group.userData.shelvesDepth = this.params.shelvesDepth;// 库位深度
        this.group.userData.aisleInterval = this.params.aisleInterval;//巷道间隔
        this.group.userData.singleDeepShelfAngle = this.singleDeepShelfAngle;// 单深位库位在Y轴的坐标
        this.group.name = "singleDeepShelf"

        this.scene.add(this.group);

        // 初始化库位坐标
        this._initStoragePositions();
    }

    // 创建单个立柱
    _createColumn(x, z) {
        const geometry = new THREE.BoxGeometry(this.colomnWidth, this.shelvesHeight, this.colomnLength);
        const column = new THREE.Mesh(geometry, this.shareMaterials.frame);
        column.position.set(x, this.shelvesHeight / 2, z);
        return column;
    }

    // 创建单个支撑
    _createSupportBar(x, level, zPosition) {
        // 参数计算
        const W = this.storageWidth;
        const H = this.shelvesHeight;
        const h = this.FloorHeight;// 标准层高0.8m

        // 计算单层参数
        const L = Math.sqrt(W ** 2 + h ** 2);
        const θ = Math.atan2(h, W);
        const geometry = new THREE.BoxGeometry(L, this.supportLength, this.supportWidth);
        const support = new THREE.Mesh(geometry, this.shareMaterials.frame);
        support.rotation.z = (level % 2 === 0 ? -1 : 1) * θ;
        support.position.set(x, h * level, zPosition);
        return support;
    }

    // 创建单个搁板段
    _createShelfSection(x1, x2, level, z) {
        const crossbar = new THREE.Mesh(
            new THREE.BoxGeometry(this.crossbarWidth, this.crossbarHeight, this.storageLength),
            this.shareMaterials.frame
        );

        // const zOffset = depth * this.storageLength;
        crossbar.position.set(x1, 2 + (level - 1) * this.storageHeight, z);

        const crossbarPair = crossbar.clone();
        crossbarPair.position.x = x2;

        const shelfGroup = new THREE.Group();
        shelfGroup.add(crossbar, crossbarPair);
        return shelfGroup;
    }

    updateParameters(params) {
        // 1. 更新根属性（根据你的 JSON 结构）
        if (params.storageLength !== undefined) this.storageLength = params.storageLength;
        if (params.storageWidth !== undefined) this.storageWidth = params.storageWidth;
        if (params.storageHeight !== undefined) this.storageHeight = params.storageHeight;
        if (params.storageLevel !== undefined) this.storageLevel = params.storageLevel;
        if (params.rowNum !== undefined) this.params.rowNum = params.rowNum;
        if (params.shelvesColumn !== undefined) this.params.shelvesColumn = params.shelvesColumn;
        if (params.shelvesDepth !== undefined) this.params.shelvesDepth = params.shelvesDepth;
        if (params.aisleInterval !== undefined) this.params.aisleInterval = params.aisleInterval;
        if (params.singleDeepShelfAngle !== undefined) this.singleDeepShelfAngle = params.singleDeepShelfAngle;

        // 更新依赖的计算属性
        this.shelvesHeight = this.storageHeight * this.storageLevel;

        // 触发结构重建
        this._updateAllStructure();

        // 更新预存值，避免重复更新
        this.preshelvesHeight = this.shelvesHeight;
        this.preStorageLength = this.storageLength;
        this.preStorageWidth = this.storageWidth;
        this.preStorageHeight = this.storageHeight;
        this.preStorageLevel = this.storageLevel;
        this.preRowNum = this.params.rowNum;
        this.preInterval = this.params.interval;
        this.preShelvesColumn = this.params.shelvesColumn;
        this.preShelvesDepth = this.params.shelvesDepth;
        this.preAisleInterval = this.params.aisleInterval;
        this.preSingleDeepShelfAngle = this.singleDeepShelfAngle;

    }

    // 更新库位状态
    update() {
        // 检测库位层数
        if (this.storageLevel !== this.preStorageLevel) {
            this.shelvesHeight = this.storageHeight * this.storageLevel;
            // this._updateStructreHeight();
            this._updateAllStructure();
            this.preStorageLevel = this.storageLevel;
            this.preshelvesHeight = this.shelvesHeight;
        }
        // 尺寸变化检测--库位长宽高
        const sizeChanged = this.storageWidth !== this.preStorageWidth ||
            this.storageHeight !== this.preStorageHeight ||
            this.storageLength !== this.preStorageLength;

        if (sizeChanged) {
            this.shelvesHeight = this.storageHeight * this.storageLevel;
            this._updateAllStructure();
            this.preStorageWidth = this.storageWidth;
            this.preStorageHeight = this.storageHeight;
            this.preStorageLength = this.storageLength;;
        }

        // 检测库位间距变化
        if (this.params.aisleInterval !== this.preAisleInterval) {
            this._updateAllStructure();
            this.preAisleInterval = this.params.aisleInterval;
        }

        // 检查库位深度变化
        if (this.params.shelvesColumn !== this.preShelvesColumn) {
            this._updateAllStructure();
            this.preShelvesColumn = this.params.shelvesColumn;
        }

        // 检测单深位库位在Y轴的坐标变化
        if (this.singleDeepShelfAngle !== this.preSingleDeepShelfAngle) {
            this._updateAllStructure();
            this.preSingleDeepShelfAngle = this.singleDeepShelfAngle;
        }
        // 检查库位深度变化
        if (this.params.shelvesDepth !== this.preShelvesDepth) {
            this._updateAllStructure();
            this.preShelvesDepth = this.params.shelvesDepth;
        }

    }

    _updateStructreHeight() {
        this.parts.columns.children.forEach(column => {
            column.geometry.dispose(); //释放旧几何体
            column.geometry = new THREE.BoxGeometry(0.4, this.shelvesHeight, 0.4);
            column.position.y = this.shelvesHeight / 2;
        })

        // 更新搁板
        const shelf = this.parts.shelf.getObjectByName('shelf');
        // 移除旧搁板
        if (shelf) {
            shelf.traverse(child => {
                if (child.isMesh) {
                    child.geometry.dispose();
                    child.material.dispose();
                }
            })
            this.group.remove(shelf);
            // 生成新搁板
            const newShelf = this._createNewShelf();
            this.group.add(newShelf);
        }

        // 更新立柱支撑
        const supportBars = this.parts.supportBars.getObjectByName('supportBars');
        // 移除旧立柱支撑
        if (supportBars) {
            supportBars.traverse(child => {
                if (child.isMesh) {
                    child.geometry.dispose();
                    child.material.dispose();
                }
            })
            this.group.remove(supportBars);
            // 生成新立柱支撑
            const newSupportBar = this._createNewSupportBars();
            this.group.add(newSupportBar);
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
        this.group.remove(this.parts.columns);// 立柱
        this.group.remove(this.parts.supportBars);// 立柱支撑
        this.group.remove(this.parts.shelf);// 搁板
        this._disposeGroup(this.group);
    }

    // 初始化库位坐标
    _initStoragePositions() {
        // 存储库位坐标的数组
        this.storagePositions = [];

        // 计算每个库位的坐标
        for (let level = 0; level < this.storageLevel; level++) {
            // 左排库位
            for (let depth = 0; depth < this.params.shelvesColumn; depth++) {
                const position = {
                    x: -(this.params.aisleInterval / 2 + this.storageWidth / 2),
                    y: 2 + level * this.storageHeight,
                    z: this.storageLength * depth,
                    level: level + 1, // 层号（从1开始）
                    column: depth + 1, // 列号（从1开始）
                    row: 2,
                    side: 'right',     // 右侧货架
                    status: 'empty',   // 初始状态为空
                    containerId: null  // 初始容器编号为空
                };
                this.storagePositions.push(position);
            }

            // 右排库位
            for (let depth = 0; depth < this.params.shelvesColumn; depth++) {
                const position = {
                    x: (this.params.aisleInterval / 2 + this.storageWidth / 2),
                    y: 2 + level * this.storageHeight,
                    z: this.storageLength * depth,
                    level: level + 1, // 层号（从1开始）
                    column: depth + 1, // 列号（从1开始）
                    row: 1,
                    side: 'left',    // 左侧货架
                    status: 'empty',   // 初始状态为空
                    containerId: null  // 初始容器编号为空
                };
                this.storagePositions.push(position);
            }
        }

        // 保存库位坐标到group的userData中，便于外部访问
        this.group.userData.storagePositions = this.storagePositions;

        // 计算并保存世界坐标系的中心坐标
        this.calculateWorldPositions();
    }

    // 获取指定库位的坐标
    getStoragePosition(level, column, side) {
        // 确保参数有效性
        if (level < 1 || level > this.storageLevel ||
            column < 1 || column > this.params.shelvesColumn ||
            (side !== 'left' && side !== 'right')) {
            console.warn('无效的库位参数');
            return null;
        }

        // 查找匹配的库位坐标
        return this.storagePositions.find(pos =>
            pos.level === level &&
            pos.column === column &&
            pos.side === side
        ) || null;
    }

    // 更新库位状态
    updateStorageStatus(level, column, side, status, containerId) {
        const position = this.getStoragePosition(level, column, side);
        if (position) {
            position.status = status;
            position.containerId = containerId;
            return true;
        }
        return false;
    }

    // 计算并更新所有库位的世界坐标
    calculateWorldPositions() {
        // 获取货架组在世界坐标系中的位置和旋转
        this.group.updateMatrixWorld(true);
        const worldMatrix = new THREE.Matrix4().copy(this.group.matrixWorld);

        // 更新每个库位的世界坐标
        this.storagePositions.forEach(position => {
            // 创建库位的局部坐标向量
            const localPosition = new THREE.Vector3(position.x, position.y, position.z);

            // 使用矩阵变换计算世界坐标，正确处理旋转
            const worldPosition = localPosition.applyMatrix4(worldMatrix);

            // 存储世界坐标
            position.worldX = worldPosition.x;
            position.worldY = worldPosition.y;
            position.worldZ = worldPosition.z;
        });

        // 更新bracket组的世界坐标
        this.updateBracketWorldPositions();
    }

    // 更新搁挡组的世界坐标
    updateBracketWorldPositions() {
        // 获取货架组在世界坐标系中的位置
        const worldPosition = new THREE.Vector3();
        this.group.updateMatrixWorld(true);
        worldPosition.setFromMatrixPosition(this.group.matrixWorld);

        // 遍历所有搁挡组
        this.group.traverse(child => {
            if (child.isGroup && child.userData && child.userData.level) {
                // 获取组在世界坐标系中的中心位置
                const groupWorldPosition = new THREE.Vector3();
                child.updateMatrixWorld(true);
                groupWorldPosition.setFromMatrixPosition(child.matrixWorld);

                // 存储组的世界中心坐标
                child.userData.worldX = groupWorldPosition.x;
                child.userData.worldY = groupWorldPosition.y;
                child.userData.worldZ = groupWorldPosition.z;

                // 也可以计算组内所有网格的平均中心位置作为组的中心
                // 这里直接使用组对象的世界位置
            }
        });
    }

    // 根据层列排获取库位世界坐标
    getStorageWorldPosition(level, column, row) {
        // 确保库位坐标已初始化
        if (!this.storagePositions || this.storagePositions.length === 0) {
            this._initStoragePositions();
            this.calculateWorldPositions();
        }

        // 根据层、列、排查找对应的库位位置
        const position = this.storagePositions.find(pos =>
            pos.level === level &&
            pos.column === column &&
            pos.row === row
        );

        if (!position) {
            console.warn(`未找到对应的库位: 层${level}, 列${column}, 排${row}`);
            return null;
        }

        // 返回包含世界坐标的对象
        return {
            worldX: position.worldX,
            worldY: position.worldY,
            worldZ: position.worldZ,
            level: position.level,
            column: position.column,
            row: position.row,
            side: position.side,
            status: position.status,
            containerId: position.containerId
        };
    }

    // 在货架移动后重新计算所有坐标
    updateStoragePositions() {
        // 先重新初始化库位坐标
        this._initStoragePositions();
        // 可以在这里添加其他需要更新的逻辑
        return this.storagePositions;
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