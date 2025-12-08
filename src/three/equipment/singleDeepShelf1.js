// 立库库位代码
import * as THREE from "three";

export default class ShelvesMachine {
    constructor(scene) {
        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.parts = {};               // 部件集合
        this.params = {                // 可调参数
            shelvesDepth: 1,    // 库位深度
            crossbarInterval: 0,    //横梁间距
            rowNum: 1,  //库位排数
            interval: 10, //库位间隔
            partitionSpace: 0.4,// 隔板间隔
        };
        this.shelvesHeight = 60;  // 货架初始高度
        this.shelfInstance = [this.group];// 初始库位
        this.storageLength = 6; // 单个库位长度
        this.storageWidth = 10;// 单个库位宽度
        this.storageHeight = 5; // 单个库位高度
        this.FloorHeight = 3;// 标准层高
        this.storageLevel = this.shelvesHeight / this.storageHeight; // 库位层数

        this.preshelvesHeight = this.shelvesHeight; // 用于检测高度变化
        this.preRowNum = this.params.rowNum;// 用于检测库位排数变化
        this.preInterval = this.params.interval;// 用于检测库位间隔变化
        this.preShelvesDepth = this.params.shelvesDepth;// 用于检测库位深度变化
        this.preStorageLength = this.storageLength; // 用于检测库位长度变化
        this.preStorageWidth = this.storageWidth;// 用于检测库位宽度变化
        this.preStorageHeight = this.storageHeight;// 用于检测库位高度变化
        this.preStorageLevel = this.storageLevel;// 用于检测库位层数变化

        this.shelfPool = [];// 货架对象池
        this.activeShelves = [];// 正在使用的货架
        this.columnPool = [];// 立柱对象池
        this.supportPool = [];// 支撑对象池
        this.shelfPool = [];// 搁板对象池
        this.activeColumns = [];// 当前活跃立柱
        this.activeSupports = [];// 当前活跃支撑
        this.activeShelves = [];// 当前活跃搁板

        // 预定义共享几何体
        this.shareGeometries = {
            column: new THREE.BoxGeometry(0.4, this.shelvesHeight, 0.4),// 立柱
            crossbar: new THREE.BoxGeometry(0.2, 0.4, this.storageLength),// 横梁
            support: new THREE.BoxGeometry(1, 0.4, 0.4),// 立柱支撑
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
        // ========== 立柱 ==========
        this.parts.columns = new THREE.Group();
        const columnHeadLeft = this._createColumn(this.storageWidth / 2, this.storageLength / 2)
        const columnHeadRight = this._createColumn(-this.storageWidth / 2, this.storageLength / 2)
        const columntailLeft = this._createColumn(this.storageWidth / 2, -this.storageLength / 2)
        const columnTailRight = this._createColumn(-this.storageWidth / 2, -this.storageLength / 2)
        this.parts.columns.add(columnHeadLeft, columnHeadRight, columntailLeft, columnTailRight)

        // ========= 立柱支撑 =========
        const H = this.shelvesHeight;
        const h = this.FloorHeight;// 标准层高0.8m
        const layers = Math.floor(H / h);

        this.parts.supportBars = new THREE.Group();
        this.parts.supportBars.name = 'supportBars';

        for (let i = 1; i < layers; i++) {
            const leftSupport = this._createSupportBar(i, this.storageLength / 2);
            const rightSupport = this._createSupportBar(i, -this.storageLength / 2);

            this.parts.supportBars.add(leftSupport, rightSupport);
        }

        // ========== 搁板 ==========
        this.parts.shelf = new THREE.Group();
        this.parts.shelf.name = 'shelf';

        // ========== 搁板--横梁 ==========
        const crossbars = new THREE.Group();
        let crossbarNum = this.shelvesHeight / this.storageHeight;
        for (let i = 1; i <= crossbarNum; i++) {
            crossbars.add(this._createShelfSection(i, 0));
        }
        this.parts.shelf.add(crossbars)
        // ========== 搁板--搁挡 ==========
        const bracketGeometry = new THREE.BoxGeometry(this.storageWidth, 0.2, 0.2);
        const bracketMaterial = new THREE.MeshPhongMaterial({
            color: 0xc58a45,
            specular: 0xffffff
        });
        const brackets = new THREE.Group();
        let bracketNum = (this.storageLength - 0.6) / (0.2 + this.params.partitionSpace);
        console.log(bracketNum)
        for (let j = 1; j <= crossbarNum; j++) {
            for (let i = 0; i <= bracketNum; i++) {
                const bracket = new THREE.Mesh(bracketGeometry, this.shareMaterials.frame);
                bracket.position.set(0, 2 + (j - 1) * this.storageHeight, -0.3 + this.storageLength / 2 - (0.2 + this.params.partitionSpace) * i);
                brackets.add(bracket)
            }
        }
        this.parts.shelf.add(brackets);

        // ========== 组装 ==========
        this.group.add(
            this.parts.columns,// 立柱
            this.parts.supportBars,// 立柱支撑
            this.parts.shelf,// 搁板
        );

        this.scene.add(this.group);
    }

    // 更新库位状态
    update() {
        // 检测库位层数
        if (this.storageLevel !== this.preStorageLevel) {
            this.shelvesHeight = this.storageHeight * this.storageLevel;
            this._updateStructureHeight();
            this.preStorageLevel = this.storageLevel;
            this.preShelvesHeight = this.shelvesHeight;
        }

        // 更新库位列数
        if (this.params.shelvesDepth !== this.preShelvesDepth) {
            this._updateStructureDepth();
            this.preShelvesDepth = this.params.shelvesDepth;
        }

        // 检测库位间隔变化
        if (this.params.interval !== this.preInterval) {
            this._updateShelvesInterval();
            this.preInterval = this.params.interval;
        }

        // 更新库位排数
        if (this.params.rowNum !== this.preRowNum) {
            const diff = this.params.rowNum - this.preRowNum;
            if (diff > 0) {
                // 增加排数
                for (let i = 0; i < diff; i++) {
                    const newGroup = this._createShelfGroup();
                    newGroup.position.x = (this.storageWidth + this.params.interval) * (this.preRowNum + i);
                    this.scene.add(newGroup);
                    this.shelfInstance.push(newGroup);
                }
            } else {
                // 减少排数
                const removeCount = Math.abs(diff);
                for (let i = 0; i < removeCount; i++) {
                    const lastShelf = this.shelfInstance.pop();
                    if (lastShelf) {
                        this._disposeGroup(lastShelf);// 新增资源清理方法
                        this.scene.remove(lastShelf);
                    }
                }
            }
            // this._updateRowNum();
            this.preRowNum = this.params.rowNum;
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
    }

    // 全结构更新方法
    _updateAllStructure() {
        // 移除所有旧组件
        this._removeAllComponents();

        // 重新初始化结构
        this._initStructure();
    }

    // 结构高度更新方法
    _updateStructureHeight() {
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
            const newShelf = this._createshelf();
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
            const newSupportBar = this._createSupportBars();
            this.group.add(newSupportBar);
        }

    }

    // 新增方法：更新所有库位的间隔
    _updateShelvesInterval() {
        this.shelfInstance.forEach((shelf, index) => {
            shelf.position.x = index * (this.params.interval + this.storageWidth);
        });
    }

    // 列数更新方法
    _updateStructureDepth() {
        // 移除旧的深度相关组件
        this._removeDepthComponents();

        // 创建新的立柱
        this._createColumns();

        // 创建新的支撑结构
        this._createSupportBarsForDepth();

        // 创建新的搁板
        this._createShelvesForDepth();
    }

    // 搁板创建方法(重构)
    _createshelf() {
        // ========== 搁板 ==========
        this.parts.shelf = new THREE.Group();
        this.parts.shelf.name = 'shelf';

        // ========== 搁板--横梁 ==========

        const crossbars = new THREE.Group();
        let crossbarNum = this.shelvesHeight / this.storageHeight;
        for (let depth = 0; depth < this.preShelvesDepth; depth++) {
            for (let i = 1; i <= crossbarNum; i++) {
                crossbars.add(this._createShelfSection(i, depth));
            }
        }

        // ========== 搁板--搁挡 ==========
        const bracketGeometry = new THREE.BoxGeometry(this.storageWidth, 0.2, 0.2);
        const bracketMaterial = new THREE.MeshPhongMaterial({
            color: 0xc58a45,
            specular: 0xffffff
        });
        const brackets = new THREE.Group();
        let bracketNum = (this.storageLength - 0.6) / (0.2 + this.params.partitionSpace);
        console.log(bracketNum)
        for (let j = 1; j <= crossbarNum; j++) {
            for (let i = 0; i <= bracketNum; i++) {
                const bracket = new THREE.Mesh(bracketGeometry, this.shareMaterials.frame);
                bracket.position.set(0, 2 + (j - 1) * this.storageHeight, -0.3 + this.storageLength / 2 - (0.2 + this.params.partitionSpace) * i);
                brackets.add(bracket)
            }
        }
        // this.parts.shelf.add(brackets);


        // ========== 搁板--搁挡 ==========
        // const bracketGeometry = new THREE.BoxGeometry(4.6, 0.1, 0.2);
        // const bracketMaterial = new THREE.MeshPhongMaterial({
        //     color: 0xc58a45,
        //     specular: 0xffffff
        // });
        // const brackets = new THREE.Group();
        // let bracketNum = 10 / 1;
        // for (let j = 1; j < crossbarNum; j++) {
        //     for (let i = 0; i < bracketNum; i++) {
        //         const bracket = new THREE.Mesh(bracketGeometry, bracketMaterial);
        //         bracket.position.set(0, 0.25 + j * 3, 4.5 - i * 1);
        //         brackets.add(bracket)
        //     }
        // }
        return this.parts.shelf.add(crossbars,brackets)
    }

    // 立柱支撑创建方法(重构)
    _createSupportBars() {
        const H = this.shelvesHeight;
        const h = this.FloorHeight;// 标准层高0.8m
        const layers = Math.floor(H / h);

        this.parts.supportBars = new THREE.Group();
        this.parts.supportBars.name = 'supportBars';
        for (let depth = 0; depth < this.preShelvesDepth; depth++) {
            for (let i = 1; i < layers; i++) {
                const supportBarLfet = this._createSupportBar(i, this.storageLength / 2);
                const supportBarRight = this._createSupportBar(i, -this.storageLength / 2 - depth * this.storageLength);
                this.parts.supportBars.add(supportBarLfet, supportBarRight)
            }
        }

        return this.parts.supportBars;
    }

    // 创建完整库位组
    _createShelfGroup() {
        const group = new THREE.Group();

        // 复制初始结构
        const columns = this.parts.columns.clone(true);
        const supportBars = this.parts.supportBars.clone(true);
        const shelf = this.parts.shelf.clone(true);

        group.add(columns, supportBars, shelf);
        return group;
    }

    // 创建符合当前深度的立柱
    _createColumns() {
        this.parts.columns = new THREE.Group();

        for (let i = 0; i <= this.params.shelvesDepth; i++) {
            // 后排立柱
            const backLeft = this._createColumn(this.storageWidth / 2, this.storageLength / 2 - i * this.storageLength);
            const backRight = this._createColumn(-this.storageWidth / 2, this.storageLength / 2 - i * this.storageLength);

            this.parts.columns.add(backLeft, backRight);
        }

        this.group.add(this.parts.columns);
    }

    // 创建单个立柱
    _createColumn(x, z) {
        const geometry = new THREE.BoxGeometry(0.4, this.shelvesHeight, 0.4);
        const column = new THREE.Mesh(geometry, this.shareMaterials.frame);
        column.position.set(x, this.shelvesHeight / 2, z);
        return column;

    }

    // 创建深度相关的支撑
    _createSupportBarsForDepth() {

        // 参数计算
        const H = this.shelvesHeight;
        const h = this.FloorHeight;// 标准层高0.8m
        const layers = Math.floor(H / h);

        this.parts.supportBars = new THREE.Group();
        this.parts.supportBars.name = 'supportBars';

        for (let j = 1; j <= this.params.shelvesDepth; j++) {
            for (let i = 1; i < layers; i++) {
                // 前排支撑
                const forntSupport = this._createSupportBar(
                    i, this.storageLength / 2
                );

                // 后排支撑
                const backSupport = this._createSupportBar(
                    i, this.storageLength / 2 - j * this.storageLength
                );
                this.parts.supportBars.add(forntSupport, backSupport);
            }
        }
        this.group.add(this.parts.supportBars);
    }

    // 创建单个支撑
    _createSupportBar(level, zPosition) {
        // 参数计算
        const W = this.storageWidth;
        const H = this.shelvesHeight;
        const h = this.FloorHeight;// 标准层高0.8m

        // 计算单层参数
        const L = Math.sqrt(W ** 2 + h ** 2);
        const θ = Math.atan2(h, W);
        const geometry = new THREE.BoxGeometry(L, 0.4, 0.4);
        const support = new THREE.Mesh(geometry, this.shareMaterials.frame);
        support.rotation.z = (level % 2 === 0 ? -1 : 1) * θ;
        support.position.set(0, h * level, zPosition);
        return support;
    }

    // 创建深度相关的搁板
    _createShelvesForDepth() {
        this.parts.shelf = new THREE.Group();
        this.parts.shelf.name = 'shelf';

        for (let level = 1; level <= this.shelvesHeight / this.storageHeight; level++) {
            for (let depth = 0; depth < this.params.shelvesDepth; depth++) {
                const shelf = this._createShelfSection(level, depth);
                this.parts.shelf.add(shelf);
            }
        }
        this.group.add(this.parts.shelf);
    }

    // 创建单个搁板段
    _createShelfSection(level, depth) {
        const crossbar = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.4, this.storageLength),
            this.shareMaterials.frame
        );

        const zOffset = depth * this.storageLength;
        crossbar.position.set(-this.storageWidth / 2, 2 + (level - 1) * this.storageHeight, -zOffset);

        const crossbarPair = crossbar.clone();
        crossbarPair.position.x = this.storageWidth / 2;

        const shelfGroup = new THREE.Group();
        shelfGroup.add(crossbar, crossbarPair);
        return shelfGroup;
    }

    // 移除全部组件
    _removeAllComponents() {
        this.group.remove(this.parts.columns);// 立柱
        this.group.remove(this.parts.supportBars);// 立柱支撑
        this.group.remove(this.parts.shelf);// 搁板
        this._disposeGroup(this.group);
    }

    // 移除旧的深度组件
    _removeDepthComponents() {
        // 移除旧立柱
        if (this.parts.columns) {
            this.group.remove(this.parts.columns);
            this._disposeGroup(this.parts.columns)
        }

        // 移除旧支撑
        if (this.parts.supportBars) {
            this.group.remove(this.parts.supportBars);
            this._disposeGroup(this.parts.supportBars);
        }

        // 移除旧搁板
        if (this.parts.shelf) {
            this.group.remove(this.parts.shelf);
            this._disposeGroup(this.parts.shelf);
        }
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


    // 根据W和H自动计算支撑参数
    calculateSupport(W, H) {
        const h = Math.min(1.2, H / Math.ceil(H / 1.2));// 动态层高
        const L = Math.sqrt(W ** 2 + H ** 2);
        const θ = Math.atan2(h, W) * (180 / Math.PI);// 转为角度制

        return {
            Layers: Math.floor(H / h),
            length: L,
            angle: θ
        };
    }

}