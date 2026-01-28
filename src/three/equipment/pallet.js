// 托盘代码
import * as THREE from 'three';

export default class Pallet {
    /**
     * 创建托盘对象
     * @param {THREE.Scene} scene - Three.js场景
     * @param {Object} options - 配置选项
     * @param {string} options.materialType - 材质类型: 'wood'(木材) 或 'plastic'(塑料)
     * @param {string} options.woodTextureUrl - 木材纹理URL路径
     * @param {string} options.plasticTextureUrl - 塑料纹理URL路径
     * @param {number} options.plasticColor - 塑料颜色（十六进制）
     */
    constructor(scene, options = {}) {
        this.scene = scene;
        this.group = new THREE.Group();// 主容器
        this.parts = {};// 部件集合

        // 材质配置选项
        this.materialType = options.materialType || 'wood'; // wood-木托盘  plastic-塑料托盘
        // 考虑Vite配置中的base路径，使用import.meta.env.BASE_URL获取正确的基础路径
        this.woodTextureUrl = options.woodTextureUrl || import.meta.env.BASE_URL + 'wood_texture.jpg';
        this.plasticTextureUrl = options.plasticTextureUrl || import.meta.env.BASE_URL + 'plastic_texture.jpg';
        this.plasticColor = options.plasticColor || 0x809fff; // 默认蓝色塑料

        // 尺寸参数
        this.palletLength = 11;
        this.palletWidth = 11;
        this.palletHeight = 1.5;
        this.palletAngle = 0;

        // 预存尺寸用于更新检测
        this.prePalletLength = this.palletLength;
        this.prePalletWidth = this.palletWidth;
        this.prePalletHeight = this.palletHeight;
        this.prePalletAngle = this.palletAngle;

        // 纹理存储
        this.textures = {
            wood: null,
            plastic: null
        };
        
        // 文字相关属性 - 使用平面Mesh实现
        this.textMesh = null;
        this.textCanvas = null;
        this.textContext = null;

        // 加载对应材质的纹理
        this._loadTextures().then(() => {
            this._initStructure();
        }).catch(() => {
            console.warn('纹理加载失败，使用默认材质');
            this._initStructure();
        });
    }

    // 加载纹理
    async _loadTextures() {
        const loader = new THREE.TextureLoader();
        const promises = [];

        // 加载木材纹理
        if (this.materialType === 'wood') {
            promises.push(new Promise((resolve, reject) => {
                loader.load(
                    this.woodTextureUrl,
                    (texture) => {
                        this._setupTexture(texture, 2, 1);
                        this.textures.wood = texture;
                        resolve();
                    },
                    undefined,
                    () => reject(new Error('加载木材纹理失败'))
                );
            }));
        }
        // 加载塑料纹理
        else if (this.materialType === 'plastic') {
            promises.push(new Promise((resolve, reject) => {
                loader.load(
                    this.plasticTextureUrl,
                    (texture) => {
                        this._setupTexture(texture, 3, 3); // 塑料纹理可以重复更多次
                        this.textures.plastic = texture;
                        resolve();
                    },
                    undefined,
                    () => reject(new Error('加载塑料纹理失败'))
                );
            }));
        }

        return Promise.all(promises);
    }

    // 设置纹理参数
    _setupTexture(texture, repeatX, repeatY) {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(repeatX, repeatY);
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
    }

    // 创建材质
    _createMaterial() {
        if (this.materialType === 'wood') {
            return this._createWoodMaterial();
        } else if (this.materialType === 'plastic') {
            return this._createPlasticMaterial();
        }

        // 默认材质
        return new THREE.MeshStandardMaterial({
            color: 0x8B4513,
            roughness: 0.7,
            metalness: 0.1
        });
    }

    // 创建木材材质
    _createWoodMaterial() {
        if (this.textures.wood) {
            return new THREE.MeshStandardMaterial({
                map: this.textures.wood,
                roughness: 0.8,      // 木材比较粗糙
                metalness: 0.1,      // 木材几乎没有金属特性
                color: 0xffffff
            });
        } else {
            // 备用木纹材质
            return new THREE.MeshStandardMaterial({
                color: 0x8B4513,     // 木纹棕色
                roughness: 0.7,
                metalness: 0.1,
                // 可以添加一些木纹细节的模拟
                normalScale: new THREE.Vector2(0.1, 0.1)
            });
        }
    }

    // 创建塑料材质
    _createPlasticMaterial() {
        if (this.textures.plastic) {
            return new THREE.MeshStandardMaterial({
                map: this.textures.plastic,
                roughness: 0.4,      // 塑料比木材更光滑
                metalness: 0.2,      // 某些塑料有轻微金属感
                color: this.plasticColor
            });
        } else {
            // 备用塑料材质
            return new THREE.MeshStandardMaterial({
                color: this.plasticColor,
                roughness: 0.5,
                metalness: 0.2,
                // clearcoat: 0.2,      // 添加清漆效果，使塑料看起来更光亮
                // clearcoatRoughness: 0.1
            });
        }
    }

    // 初始化结构
    _initStructure() {
        // 创建材质
        const material = this._createMaterial();

        // 底板
        this.parts.bottomPlate = new THREE.Group();
        for (let i = 0; i <= 5; i++) {
            if (i % 2 != 0) {
                const bottomPlate = this._createBottomPlate(this.palletLength, this.palletWidth, this.palletHeight, i, material);
                this.parts.bottomPlate.add(bottomPlate);
            }
        }

        // 木墩/支柱
        this.parts.woodenPair = new THREE.Group();
        for (let i = 0; i < 5; i++) {
            if (i % 2 == 0) {
                for (let j = 0; j < 5; j++) {
                    if (j % 2 == 0) {
                        const support = this._createSupport(this.palletLength, this.palletWidth, this.palletHeight, i, j, material);
                        this.parts.woodenPair.add(support);
                    }
                }
            }
        }

        // 面板
        this.parts.panel = new THREE.Group();
        const panel = this._createPanel(this.palletLength, this.palletWidth, this.palletHeight, material);
        this.parts.panel.add(panel);

        this.group.add(
            this.parts.bottomPlate,
            this.parts.woodenPair,
            this.parts.panel
        );

        // 创建文字效果
        this._createTextMesh();

        this.group.rotation.y = Math.PI * (this.palletAngle / 180); // 设置旋转角度

        // 收集数据
        this.group.userData.palletWidth = this.palletWidth;
        this.group.userData.palletLength = this.palletLength;
        this.group.userData.palletHeight = this.palletHeight;
        this.group.userData.palletAngle = this.palletAngle;
        this.group.userData.materialType = this.materialType;
        this.group.name = "pallet"

        this.scene.add(this.group);
    }

    // 更新托盘属性
    update() {
        // 检测托盘长度变化
        if (this.palletLength !== this.prePalletLength) {
            this._updateAllStructure();
            this.prePalletLength = this.palletLength;
        }
        // 检测托盘宽度变化
        if (this.palletWidth !== this.prePalletWidth) {
            this._updateAllStructure();
            this.prePalletWidth = this.palletWidth;
        }
        // 检测托盘高度变化
        if (this.palletHeight !== this.prePalletHeight) {
            this._updateAllStructure();
            this.prePalletHeight = this.palletHeight;
        }
        // 检测托盘角度变化
        if (this.palletAngle !== this.prePalletAngle) {
            this._updateAllStructure();
            this.prePalletAngle = this.palletAngle;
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
        this.group.remove(this.parts.bottomPlate, this.parts.woodenPair, this.parts.panel);
        
        // 移除文字平面
        if (this.textMesh) {
            if (this.textMesh.parent === this.group) {
                this.group.remove(this.textMesh);
            }
            // 释放资源
            this.textMesh.geometry.dispose();
            this.textMesh.material.dispose();
            this.textMesh = null;
        }
        
        this._disposeGroup(this.group);
    }
    
    // 创建2D平面文字Mesh
    _createTextMesh() {
        // 清除之前的文字Mesh
        if (this.textMesh) {
            if (this.textMesh.parent === this.scene) {
                this.scene.remove(this.textMesh);
            } else if (this.textMesh.parent === this.group) {
                this.group.remove(this.textMesh);
            }
            // 释放资源
            this.textMesh.geometry.dispose();
            this.textMesh.material.dispose();
            this.textMesh = null;
        }
        
        // 创建Canvas用于绘制文字
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        // 设置Canvas尺寸
        canvas.width = 512;
        canvas.height = 256;
        
        // 清空Canvas，使用半透明背景
        context.fillStyle = 'rgba(255, 255, 255, 0.3)'; // 半透明白色背景
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        // 设置文字样式 - 使用用户要求的文字颜色
        context.fillStyle = '#a91f24'; // 文字颜色
        context.font = 'bold 100px Arial'; // 文字大小，确保可见
        context.textAlign = 'center'; // 文字居中对齐
        context.textBaseline = 'middle'; // 文字垂直居中
        
        // 绘制第一行文字 "FLUX"
        context.fillText('FLUX', canvas.width / 2, canvas.height / 2 - 40);
        
        // 绘制第二行文字 "WCS"
        context.fillText('WCS', canvas.width / 2, canvas.height / 2 + 40);
        
        // 创建Canvas纹理
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        
        // 创建平面材质 - 启用深度测试，允许被其他物体阻挡
        const material = new THREE.MeshBasicMaterial({
            map: texture,
            transparent: true, // 启用透明度
            side: THREE.DoubleSide, // 双面可见
            depthTest: true, // 启用深度测试，允许被其他物体阻挡
            depthWrite: true // 写入深度缓冲区，影响其他物体的渲染
        });
        
        // 创建平面几何体，大小与纸箱一致
        const geometry = new THREE.PlaneGeometry(3, 1.5); // 与纸箱相同的平面尺寸
        
        // 创建平面Mesh
        const textMesh = new THREE.Mesh(geometry, material);

        textMesh.scale.set(2,2,2)
        
        // 设置文字平面在托盘组中的相对位置，位于托盘面板之上
        // 托盘面板位置在this.palletHeight（从_createPanel方法可以看出）
        textMesh.position.set(
            0, // 水平居中（相对于托盘）
            this.palletHeight + 0.5, // 位于托盘面板之上，增大距离确保可见
            0 // 垂直居中（相对于托盘）
        );
        
        // 旋转平面，使其平放在托盘顶部（默认平面是垂直的，需要绕X轴旋转90度）
        textMesh.rotation.x = -Math.PI / 2;
        
        // 确保文字平面朝向正确，文字朝上
        textMesh.rotation.y = 0;
        textMesh.rotation.z = 0;
        
        // 保存Canvas和上下文引用
        this.textCanvas = canvas;
        this.textContext = context;
        this.textMesh = textMesh;
        
        // 将文字平面添加到托盘组中，这样它会自动跟随托盘移动
        this.group.add(textMesh);
        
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

    // 导入方法的重构托盘属性
    updateParameters(params) {
        if (params.palletWidth) this.palletWidth = params.palletWidth;
        if (params.palletLength) this.palletLength = params.palletLength;
        if (params.palletHeight) this.palletHeight = params.palletHeight;
        if (params.palletAngle) this.palletAngle = params.palletAngle;
        if (params.materialType) this.materialType = params.materialType;

        // 触发结构重建
        this._updateAllStructure();

        this.prePalletLength = this.palletLength;
        this.prePalletWidth = this.palletWidth;
        this.prePalletHeight = this.palletHeight;
        this.prePalletAngle = this.palletAngle;
    }

    // 创建面板
    _createPanel(length, width, height, material) {
        const geometry = new THREE.BoxGeometry(length, height / 5, width);
        const panel = new THREE.Mesh(geometry, material);
        panel.position.set(0, height, 0);

        // 为塑料材质添加边缘平滑处理
        if (this.materialType === 'plastic' && material.roughness < 0.5) {
            geometry.computeVertexNormals();
        }

        return panel;
    }

    // 创建底板
    _createBottomPlate(length, width, height, i, material) {
        const geometry = new THREE.BoxGeometry(length, height / 5, width / 5);
        const bottomPlate = new THREE.Mesh(geometry, material);
        bottomPlate.position.set(0, height / 10, width / 5 * ( i - 3 ));

        // 为塑料材质添加边缘平滑处理
        if (this.materialType === 'plastic' && material.roughness < 0.5) {
            geometry.computeVertexNormals();
        }

        return bottomPlate;
    }

    // 创建支柱（兼容木材和塑料）
    _createSupport(length, width, height, i, j, material) {
        const geometry = new THREE.BoxGeometry(length / 5, height, width / 5);

        // 如果是塑料材质，可以考虑添加一些细节，使其看起来更像塑料支柱
        if (this.materialType === 'plastic') {
            geometry.computeVertexNormals();
        }

        const support = new THREE.Mesh(geometry, material);
        support.position.set(-length / 2 + length / 5 * ( i - 3 ), height, -width / 2 + width / 5 * ( j - 3 ));
        support.position.set(length / 5 * ( i - 2 ), height / 2, width / 5 * ( j - 2 ));
        return support;
    }

    // 更新托盘材质 'wood' 或 'plastic'
    updateMaterial(materialType, options = {}) {
        // 更新配置
        this.materialType = materialType;
        if (options.plasticColor) this.plasticColor = options.plasticColor;
        if (options.woodTextureUrl) this.woodTextureUrl = options.woodTextureUrl;
        if (options.plasticTextureUrl) this.plasticTextureUrl = options.plasticTextureUrl;

        // 清除现有模型
        this.scene.remove(this.group);
        this._disposeGroup(this.group); // 释放资源
        this.group.clear();
        this.parts = {};
        this.textures = { wood: null, plastic: null };
        // 清除文字Mesh相关资源
        this.textMesh = null;
        this.textCanvas = null;
        this.textContext = null;
        // 重置预存值
        this.prePalletLength = this.palletLength;
        this.prePalletWidth = this.palletWidth;
        this.prePalletHeight = this.palletHeight;
        this.prePalletAngle = this.palletAngle;

        // 重新加载纹理并创建模型
        this._loadTextures().then(() => {
            this._initStructure();
        }).catch(() => {
            console.warn('更新材质时纹理加载失败，使用默认材质');
            this._initStructure();
        });
    }
}