// 隔板式货架
import * as THREE from "three";
import { BaseEquipment } from './baseEquipment'

export default class PartitionShelf extends BaseEquipment {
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
            shelvesColumn: 3,    // 库位列数
            crossbarInterval: 0,    //横梁间距
            rowNum: 1,  //库位排数
            interval: 10, //库位间隔
            partitionSpace: 0.4,// 隔板间隔
            aisleInterval: 15,//巷道间隔
        };
        this.rowType = config.rowType || 'double'; // 排数类型：single或double
        this.pickUpPosition = null;// 取料位地址
        this.disChargePosition = null;// 放料位地址
        this.bindedEquipmentId = null;// 绑定的设备编号
        this.shelvesHeight = 30;  // 货架初始高度
        this.storageLength = 15; // 单个库位长度
        this.storageWidth = 5;// 单个库位宽度
        this.storageHeight = 5; // 单个库位高度
        this.FloorHeight = 3;// 标准层高
        this.storageLevel = this.shelvesHeight / this.storageHeight; // 库位层数
        this.singleDeepShelfAngle = 0;// 单深位库位在Y轴的坐标
        this.containerLength = '';
        this.containerWidth = '';
        this.containerHeight = '';

        this._isAlarming = false;// 是否报警
        this._isSelected = false;// 是否被选中
        this._blinkIntervalId = null;
        this.aisleNo = null;// 巷道编号
        this.containerCountPerColumn = 1;// 立柱间存放容器数量

        this.colomnLength = 0.8;// 立库长度
        this.colomnWidth = 0.8;// 立库宽度
        this.crossbarWidth = this.storageWidth;// 横梁宽度
        this.crossbarHeight = 0.6;//横梁高度
        this.supportLength = 0.8;// 立柱支撑长度
        this.supportWidth = 0.8;// 立柱支撑宽度

        this.rotationAngle = 0;// 旋转角度
        this.preRowType = this.rowType;// 用于检测排数变化
        this.preStorageLength = this.storageLength; // 用于检测库位长度变化
        this.preStorageWidth = this.storageWidth;// 用于检测库位宽度变化
        this.preStorageHeight = this.storageHeight;// 用于检测库位高度变化
        this.preStorageLevel = this.storageLevel;// 用于检测库位层数变化
        this.preRowNum = this.params.rowNum;// 用于检测库位排数变化
        this.preShelvesColumn = this.params.shelvesColumn;// 用于检测库位列数变化
        this.preShelvesDepth = this.params.shelvesDepth;// 用于检测库位深度变化
        this.preAisleInterval = this.params.aisleInterval;// 用于检测巷道间距变化
        this.preSingleDeepShelfAngle = this.singleDeepShelfAngle;// 用于检测单深位库位在Y轴的坐标变化
        this.preRotationAngle = this.rotationAngle;// 用于检测旋转角度变化

        this._locationIdMap = null; // 保存locationId映射

        // 初始化共享材质
        this.shareMaterials = {
            frame: new THREE.MeshPhongMaterial({
                // color: 0xE6E8FA,
                color: 0x4f6796,
                specular: 0xffffff
            }),
            crossbar: new THREE.MeshPhongMaterial({
                color: 0xd05558,
                specular: 0xffffff
            })
        };

        // 初始化共享几何体对象
        this.shareGeometries = {};

        this._initStructure();
    }

    _initStructure() {
        // 重新初始化共享几何体对象
        this.shareGeometries = {
            column: null,
            crossbar: null,
            support: null
        };
        
        // ========== 左列立柱 ==========
        this.parts.columns = new THREE.Group();
        
        // 计算需要的立柱数量
        let columnCount = 0;
        for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
            columnCount += 2; // 每一层的两个立柱
            columnCount += 2 * (this.params.shelvesColumn + 1); // 根据库位列数的立柱
        }
        // 只有在double模式下才计算右侧立柱
        if (this.rowType === 'double') {
            for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
                columnCount += 2; // 右列每一层的两个立柱
                columnCount += 2 * (this.params.shelvesColumn + 1); // 右列根据库位列数的立柱
            }
        }
        
        // 初始化立柱几何体
        const columnGeometry = new THREE.BoxGeometry(this.colomnWidth, this.shelvesHeight, this.colomnLength);
        
        // 使用实例化网格渲染立柱，减少绘制调用
        const instancedColumnMesh = new THREE.InstancedMesh(
            columnGeometry,
            this.shareMaterials.frame,
            columnCount
        );
        
        let instanceId = 0;
        const matrix = new THREE.Matrix4();
        
        // 左列立柱
        for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
            // 每层的两个立柱
            this._setInstanceMatrix(instancedColumnMesh, instanceId++, -this.params.aisleInterval / 2 - this.storageWidth * depth, this.shelvesHeight / 2, this.storageLength / 2, matrix);
            this._setInstanceMatrix(instancedColumnMesh, instanceId++, -this.params.aisleInterval / 2 - this.storageWidth - this.storageWidth * depth, this.shelvesHeight / 2, this.storageLength / 2, matrix);
            
            // 根据库位列数更新
            for (let i = 0; i <= this.params.shelvesColumn; i++) {
                this._setInstanceMatrix(instancedColumnMesh, instanceId++, -this.params.aisleInterval / 2 - this.storageWidth * depth, this.shelvesHeight / 2, -this.storageLength / 2 + this.storageLength * i, matrix);
                this._setInstanceMatrix(instancedColumnMesh, instanceId++, -this.params.aisleInterval / 2 - this.storageWidth - this.storageWidth * depth, this.shelvesHeight / 2, -this.storageLength / 2 + this.storageLength * i, matrix);
            }
        }

        // 只有在double模式下才生成右侧立柱
        if (this.rowType === 'double') {
            // 右列立柱
            for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
                // 每层的两个立柱
                this._setInstanceMatrix(instancedColumnMesh, instanceId++, this.params.aisleInterval / 2 + this.storageWidth * depth, this.shelvesHeight / 2, this.storageLength / 2, matrix);
                this._setInstanceMatrix(instancedColumnMesh, instanceId++, this.params.aisleInterval / 2 + this.storageWidth + this.storageWidth * depth, this.shelvesHeight / 2, this.storageLength / 2, matrix);
                
                // 根据库位列数更新
                for (let i = 0; i <= this.params.shelvesColumn; i++) {
                    this._setInstanceMatrix(instancedColumnMesh, instanceId++, this.params.aisleInterval / 2 + this.storageWidth * depth, this.shelvesHeight / 2, -this.storageLength / 2 + this.storageLength * i, matrix);
                    this._setInstanceMatrix(instancedColumnMesh, instanceId++, this.params.aisleInterval / 2 + this.storageWidth + this.storageWidth * depth, this.shelvesHeight / 2, -this.storageLength / 2 + this.storageLength * i, matrix);
                }
            }
        }
        
        // 标记实例矩阵需要更新
        instancedColumnMesh.instanceMatrix.needsUpdate = true;
        
        this.parts.columns.add(instancedColumnMesh);

        // ========= 立柱支撑 =========
        const H = this.shelvesHeight;
        const h = this.FloorHeight;// 标准层高0.8m
        const layers = Math.floor(H / h);

        this.parts.supportBars = new THREE.Group();
        
        // 计算需要的支撑数量
        let supportCount = 0;
        for (let j = 1; j < layers; j++) {
            for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
                supportCount += 1; // 左列每个深度的一个支撑
                supportCount += this.params.shelvesColumn + 1; // 左列根据库位列数的支撑
                if (this.rowType === 'double') {
                    supportCount += 1; // 右列每个深度的一个支撑
                    supportCount += this.params.shelvesColumn + 1; // 右列根据库位列数的支撑
                }
            }
        }
        
        // 初始化支撑几何体
        const W = this.storageWidth;
        const L = Math.sqrt(W ** 2 + h ** 2);
        const supportGeometry = new THREE.BoxGeometry(L, this.supportLength, this.supportWidth);
        
        // 使用实例化网格渲染支撑，减少绘制调用
        const instancedSupportMesh = new THREE.InstancedMesh(
            supportGeometry,
            this.shareMaterials.frame,
            supportCount
        );
        
        instanceId = 0;
        const θ = Math.atan2(h, W);
        
        for (let j = 1; j < layers; j++) {
            for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
                // 左列立柱支撑
                this._setInstanceMatrixWithRotation(instancedSupportMesh, instanceId++, -(this.params.aisleInterval + this.storageWidth) / 2 - this.storageWidth * depth, h * j, this.storageLength / 2, (j % 2 === 0 ? -1 : 1) * θ, matrix);
                
                // 根据库位列数更新左列支撑
                for (let i = 0; i <= this.params.shelvesColumn; i++) {
                    this._setInstanceMatrixWithRotation(instancedSupportMesh, instanceId++, -(this.params.aisleInterval + this.storageWidth) / 2 - this.storageWidth * depth, h * j, -this.storageLength / 2 + this.storageLength * i, (j % 2 === 0 ? -1 : 1) * θ, matrix);
                }

                // 只有在double模式下才生成右侧支撑
                if (this.rowType === 'double') {
                    // 右列立柱支撑
                    this._setInstanceMatrixWithRotation(instancedSupportMesh, instanceId++, (this.params.aisleInterval + this.storageWidth) / 2 + this.storageWidth * depth, h * j, this.storageLength / 2, (j % 2 === 0 ? -1 : 1) * θ, matrix);
                    
                    // 根据库位列数更新右列支撑
                    for (let i = 0; i <= this.params.shelvesColumn; i++) {
                        this._setInstanceMatrixWithRotation(instancedSupportMesh, instanceId++, (this.params.aisleInterval + this.storageWidth) / 2 + this.storageWidth * depth, h * j, -this.storageLength / 2 + this.storageLength * i, (j % 2 === 0 ? -1 : 1) * θ, matrix);
                    }
                }
            }
        }
        
        // 标记实例矩阵需要更新
        instancedSupportMesh.instanceMatrix.needsUpdate = true;
        
        this.parts.supportBars.add(instancedSupportMesh);

        // ========== 搁板 ==========
        this.parts.shelf = new THREE.Group();
        
        // ========== 搁板--横梁 ==========
        let crossbarNum = this.shelvesHeight / this.storageHeight;
        
        // 计算需要的横梁数量
        const crossbarSectionCount = this.params.shelvesDepth * this.params.shelvesColumn * crossbarNum * (this.rowType === 'double' ? 2 : 1); // 每个列号、每个层号、左右各一个横梁（仅double模式）
        const crossbarPerSection = 1; // 每个section有2个横梁
        const totalCrossbarCount = crossbarSectionCount * crossbarPerSection;
        
        // 初始化横梁几何体
        const crossbarGeometry = new THREE.BoxGeometry(this.crossbarWidth, this.crossbarHeight, this.storageLength - this.supportWidth);
        
        // 使用实例化网格渲染横梁，减少绘制调用
        const instancedCrossbarMesh = new THREE.InstancedMesh(
            crossbarGeometry,
            this.shareMaterials.crossbar,
            totalCrossbarCount
        );
        
        instanceId = 0;
        
        // 根据库位深度更新
        for (let depth = 1; depth <= this.params.shelvesDepth; depth++ ){
            // 根据库位列数更新
            for (let j = 0; j < this.params.shelvesColumn; j++) {
                for (let i = 1; i <= crossbarNum; i++) {
                    // 左侧横梁
                    this._setInstanceMatrix(instancedCrossbarMesh, instanceId++, -(this.params.aisleInterval / 2 + this.storageWidth * (2 * depth - 1) / 2), 2 + (i - 1) * this.storageHeight, this.storageLength * j, matrix);
                    // this._setInstanceMatrix(instancedCrossbarMesh, instanceId++, -this.params.aisleInterval / 2, 2 + (i - 1) * this.storageHeight, this.storageLength * j, matrix);
                    
                    // 只有在double模式下才生成右侧横梁
                    if (this.rowType === 'double') {
                        // 右侧横梁
                        this._setInstanceMatrix(instancedCrossbarMesh, instanceId++, this.params.aisleInterval / 2 + this.storageWidth * (2 * depth - 1) / 2, 2 + (i - 1) * this.storageHeight, this.storageLength * j, matrix);
                        // this._setInstanceMatrix(instancedCrossbarMesh, instanceId++, this.params.aisleInterval / 2, 2 + (i - 1) * this.storageHeight, this.storageLength * j, matrix);
                    }
                }
            }
        }

        // 标记实例矩阵需要更新
        instancedCrossbarMesh.instanceMatrix.needsUpdate = true;
        
        this.parts.shelf.add(instancedCrossbarMesh);

        // ========== 组装 ==========
        this.group.add(
            this.parts.columns,// 立柱
            this.parts.supportBars,// 立柱支撑
            this.parts.shelf,// 搁板
        );

        this.group.rotation.y = Math.PI * (this.rotationAngle / 180); // 设置旋转角度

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
        this.group.userData.containerCountPerColumn = this.containerCountPerColumn;// 立柱间存放容器数量
        this.group.userData.rotationAngle = this.rotationAngle;// 旋转角度

        this.group.name = "partitionShelf"

        this.scene.add(this.group);

        // 初始化库位坐标
        this._initStoragePositions();
    }

    // 创建单个立柱
    _createColumn(x, z) {
        // 复用共享几何体，避免重复创建
        let columnGeometry = this.shareGeometries.column;
        // 如果共享几何体不存在或高度变化，重新创建
        if (!columnGeometry || columnGeometry.parameters.height !== this.shelvesHeight) {
            columnGeometry = new THREE.BoxGeometry(this.colomnWidth, this.shelvesHeight, this.colomnLength);
            this.shareGeometries.column = columnGeometry;
        }
        
        const column = new THREE.Mesh(columnGeometry, this.shareMaterials.frame);
        column.position.set(x, this.shelvesHeight / 2, z);
        return column;
    }

    // 创建单个支撑
    _createSupportBar(x, level, zPosition) {
        // 参数计算
        const W = this.storageWidth;
        const h = this.FloorHeight;// 标准层高0.8m

        // 计算单层参数
        const L = Math.sqrt(W ** 2 + h ** 2);
        const θ = Math.atan2(h, W);
        
        // 复用共享几何体，避免重复创建
        let supportGeometry = this.shareGeometries.support;
        // 如果共享几何体不存在或长度变化，重新创建
        if (!supportGeometry || supportGeometry.parameters.width !== L) {
            supportGeometry = new THREE.BoxGeometry(L, this.supportLength, this.supportWidth);
            this.shareGeometries.support = supportGeometry;
        }
        
        const support = new THREE.Mesh(supportGeometry, this.shareMaterials.frame);
        support.rotation.z = (level % 2 === 0 ? -1 : 1) * θ;
        support.position.set(x, h * level, zPosition);
        return support;
    }

    // 创建单个搁板段
    _createShelfSection(x1, x2, level, z) {
        // 复用共享几何体，避免重复创建
        let crossbarGeometry = this.shareGeometries.crossbar;
        // 如果共享几何体不存在或长度变化，重新创建
        if (!crossbarGeometry || crossbarGeometry.parameters.depth !== this.storageLength) {
            crossbarGeometry = new THREE.BoxGeometry(this.crossbarWidth, this.crossbarHeight, this.storageLength);
            this.shareGeometries.crossbar = crossbarGeometry;
        }
        
        const crossbar = new THREE.Mesh(crossbarGeometry, this.shareMaterials.frame);
        crossbar.position.set(x1, 2 + (level - 1) * this.storageHeight, z);

        const crossbarPair = crossbar.clone();
        crossbarPair.position.x = x2;

        const shelfGroup = new THREE.Group();
        shelfGroup.add(crossbar, crossbarPair);
        return shelfGroup;
    }

    updateParameters(params) {
        // 1. 更新根属性（根据你的 JSON 结构）
        if (params.storageLength !== undefined) {
            this.storageLength = params.storageLength;
            this.containerLength = params.storageLength;
        }
        if (params.storageWidth !== undefined) {
            this.storageWidth = params.storageWidth;
            this.containerWidth = params.storageWidth;
        }
        if (params.storageHeight !== undefined) {
            this.storageHeight = params.storageHeight;
            this.containerHeight = params.storageHeight;
        }
        if (params.storageLevel !== undefined) this.storageLevel = params.storageLevel;
        if (params.rowNum !== undefined) this.params.rowNum = params.rowNum;
        if (params.shelvesColumn !== undefined) this.params.shelvesColumn = params.shelvesColumn;
        if (params.shelvesDepth !== undefined) this.params.shelvesDepth = params.shelvesDepth;
        if (params.aisleInterval !== undefined) this.params.aisleInterval = params.aisleInterval;
        if (params.singleDeepShelfAngle !== undefined) this.singleDeepShelfAngle = params.singleDeepShelfAngle;
        if (params.rowType !== undefined) this.rowType = params.rowType;
        if (params.containerCountPerColumn !== undefined) this.containerCountPerColumn = params.containerCountPerColumn;
        if (params.rotationAngle !== undefined) this.rotationAngle = params.rotationAngle;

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
        this.preRotationAngle = this.rotationAngle;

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
            this.containerLength = this.storageLength;
            this.containerWidth = this.storageWidth;
            this.containerHeight = this.storageHeight;
            this.shelvesHeight = this.storageHeight * this.storageLevel;
            this.crossbarWidth = this.storageWidth;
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

        // 检查库位列数变化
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

        // 检查旋转角度变化
        if (this.rotationAngle !== this.preRotationAngle) {
            this._updateAllStructure();
            this.preRotationAngle = this.rotationAngle;
        }

        // 检测库位排数变化
        if(this.rowType !== this.preRowType) {
            this._updateAllStructure();
            this.preRowType = this.rowType;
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
        // 释放旧组件的资源
        if (this.parts.columns) {
            this._disposeGroup(this.parts.columns);
            this.group.remove(this.parts.columns);
            this.parts.columns = null;
        }
        
        if (this.parts.supportBars) {
            this._disposeGroup(this.parts.supportBars);
            this.group.remove(this.parts.supportBars);
            this.parts.supportBars = null;
        }
        
        if (this.parts.shelf) {
            this._disposeGroup(this.parts.shelf);
            this.group.remove(this.parts.shelf);
            this.parts.shelf = null;
        }
        
        // 清空共享几何体，避免内存泄漏
        if (this.shareGeometries) {
            for (const key in this.shareGeometries) {
                if (this.shareGeometries[key]) {
                    this.shareGeometries[key].dispose();
                }
            }
            this.shareGeometries = {};
        }
        
        // 移除主group从场景
        if (this.scene && this.group && this.scene.children.includes(this.group)) {
            this.scene.remove(this.group);
        }
    }

    // 初始化库位坐标
    _initStoragePositions(locationIdOrMap = null) {
        // 存储库位坐标的数组
        this.storagePositions = [];

        // 处理传入的参数 - 支持两种格式：
        // 1. 旧格式: { id, level, column, depth, row }
        // 2. 新格式: { map: { "level-column-depth-row": locationId } }
        let locationIdMap = null;
        if (locationIdOrMap && locationIdOrMap.map) {
            locationIdMap = locationIdOrMap.map;
            this._locationIdMap = locationIdMap;
        } else if (this._locationIdMap) {
            locationIdMap = this._locationIdMap;
        }

        // 计算每个库位的坐标
        for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
            for (let level = 0; level < this.storageLevel; level++) {
                // 左排库位
                for (let column = 0; column < this.params.shelvesColumn * this.containerCountPerColumn; column++) {
                    const containerWidth = this.storageLength / this.containerCountPerColumn;
                    const key = `${level + 1}-${column + 1}-${depth + 1}-2`;
                    const position = {
                        x: -(this.params.aisleInterval / 2 + this.storageWidth / 2 + this.storageWidth * depth) ,
                        y: 2 + level * this.storageHeight,
                        z: (column + 0.5) * containerWidth - this.storageLength / 2,
                        level: level + 1, // 层号（从1开始）
                        column: column + 1, // 列号（从1开始）
                        depth: depth + 1, // 深度号（从1开始）
                        row: 2,
                        side: 'right',     // 右侧货架
                        status: 'empty',   // 初始状态为空
                        containerId: null,  // 初始容器编号为空
                        locationId: locationIdMap ? locationIdMap[key] : (locationIdOrMap && locationIdOrMap.level === level + 1 && locationIdOrMap.column === column + 1 && locationIdOrMap.depth === depth + 1 && locationIdOrMap.row === 2 ? locationIdOrMap.id : null)
                    };
                    this.storagePositions.push(position);
                }
            

                // 只有在double模式下才生成右侧库位
                if (this.rowType === 'double') {
                    // 右排库位
                    for (let column = 0; column < this.params.shelvesColumn * this.containerCountPerColumn; column++) {
                        const containerWidth = this.storageLength / this.containerCountPerColumn;
                        const key = `${level + 1}-${column + 1}-${depth + 1}-1`;
                        const position = {
                            x: (this.params.aisleInterval / 2 + this.storageWidth / 2 + this.storageWidth * depth),
                            y: 2 + level * this.storageHeight,
                            z: (column + 0.5) * containerWidth - this.storageLength / 2,
                            level: level + 1, // 层号（从1开始）
                            column: column + 1, // 列号（从1开始）
                            depth: depth + 1, // 深度号（从1开始）
                            row: 1 ,
                            side: 'left',    // 左侧货架
                            status: 'empty',   // 初始状态为空
                            containerId: null,  // 初始容器编号为空
                            locationId: locationIdMap ? locationIdMap[key] : (locationIdOrMap && locationIdOrMap.level === level + 1 && locationIdOrMap.column === column + 1 && locationIdOrMap.depth === depth + 1 && locationIdOrMap.row === 1 ? locationIdOrMap.id : null)
                        };
                        this.storagePositions.push(position);
                    }
                }
            }
        }

        // 保存库位坐标到group的userData中，便于外部访问
        this.group.userData.storagePositions = this.storagePositions;

        // 计算并保存世界坐标系的中心坐标
        this.calculateWorldPositions();
    }

    // 获取指定库位的坐标
    getStoragePosition(level, column, row, depth) {
        // 确保参数有效性
        if (level < 1 || level > this.storageLevel ||
            column < 1 || column > this.params.shelvesColumn * this.containerCountPerColumn ||
            (row < 1 && row > this.params.rowNum)) {
            console.warn('无效的库位参数');
            return null;
        }

        // 如果提供了深度参数，确保深度有效
        if (depth !== undefined && depth !== null) {
            if (depth < 1 || depth > this.params.shelvesDepth) {
                console.warn('无效的深度参数');
                return null;
            }
        }

        // 查找匹配的库位坐标
        return this.storagePositions.find(pos => {
            let match = pos.level === level &&
                        pos.column === column &&
                        pos.row === row;
            
            // 如果提供了深度参数，则匹配深度
            if (depth !== undefined && depth !== null) {
                match = match && pos.depth === depth;
            }
            
            return match;
        }) || null;
    }

    // 更新库位状态
    updateStorageStatus(level, column, row, status, containerId, depth) {
        const position = this.getStoragePosition(level, column, row, depth);
        if (position) {
            position.status = status;
            position.containerId = containerId;
            return true;
        }
        return false;
    }

    // 计算并更新所有库位的世界坐标
    calculateWorldPositions() {
        // 获取货架组在世界坐标系中的位置和旋转，包括父组的变换
        this.group.updateMatrixWorld(true);
        const worldMatrix = new THREE.Matrix4().copy(this.group.matrixWorld);

        // 更新每个库位的世界坐标
        this.storagePositions.forEach(position => {
            // 创建库位的局部坐标向量
            const localPosition = new THREE.Vector3(position.x, position.y, position.z);

            // 使用矩阵变换计算世界坐标，正确处理旋转（包括父组的旋转）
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

    // 根据层列排深获取库位世界坐标
    getStorageWorldPosition(level, column, row, depth) {
        // 确保库位坐标已初始化
        if (!this.storagePositions || this.storagePositions.length === 0) {
            this._initStoragePositions();
            this.calculateWorldPositions();
        }

        // 根据层、列、排、深查找对应的库位位置
        const position = this.storagePositions.find(pos => {
            let match = pos.level === level &&
                        pos.column === column &&
                        pos.row === row;
            
            // 如果提供了深度参数，则匹配深度
            if (depth !== undefined && depth !== null) {
                match = match && pos.depth === depth;
            }
            
            return match;
        });

        if (!position) {
            if (depth !== undefined && depth !== null) {
                console.warn(`未找到对应的库位: 层${level}, 列${column}, 排${row}, 深${depth}`);
            } else {
                console.warn(`未找到对应的库位: 层${level}, 列${column}, 排${row}`);
            }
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
            depth: position.depth,
            side: position.side,
            status: position.status,
            containerId: position.containerId,
            locationId: position.locationId
        };
    }

    // 在货架移动后重新计算所有坐标
    updateStoragePositions() {
        // 先重新初始化库位坐标
        this._initStoragePositions();
        // 可以在这里添加其他需要更新的逻辑
        return this.storagePositions;
    }

    // 设置实例化网格的矩阵
    _setInstanceMatrix(instancedMesh, instanceId, x, y, z, matrix) {
        matrix.makeTranslation(x, y, z);
        instancedMesh.setMatrixAt(instanceId, matrix);
    }

    // 设置带旋转的实例化网格矩阵
    _setInstanceMatrixWithRotation(instancedMesh, instanceId, x, y, z, rotationZ, matrix) {
        // 先创建平移矩阵
        matrix.makeTranslation(x, y, z);
        // 创建旋转矩阵并与平移矩阵相乘
        const rotationMatrix = new THREE.Matrix4().makeRotationZ(rotationZ);
        matrix.multiply(rotationMatrix);
        instancedMesh.setMatrixAt(instanceId, matrix);
    }

    // 安全释放组资源
    _disposeGroup(group) {
        group.traverse(child => {
            if (child.isMesh) {
                if (child.geometry) {
                    child.geometry.dispose();
                }
                // 不释放共享材质，只释放非共享材质
                if (child.material && child.material !== this.shareMaterials.frame) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(mat => {
                            if (mat !== this.shareMaterials.frame) {
                                mat.dispose();
                            }
                        });
                    } else {
                        child.material.dispose();
                    }
                }
            }
        });
    }

}