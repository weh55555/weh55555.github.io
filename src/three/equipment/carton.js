import * as THREE from 'three';
import gsap from 'gsap';

// 直接实现几何体合并功能，避免导入依赖
class BufferGeometryUtils {
    static mergeGeometries(geometries) {
        const isIndexed = geometries[0].index !== null;
        const attributesUsed = new Set(Object.keys(geometries[0].attributes));
        const morphAttributesUsed = new Set(Object.keys(geometries[0].morphAttributes));
        const morphTargetsRelative = geometries[0].morphTargetsRelative;
        const attributes = {};
        const morphAttributes = {};
        const morphTargets = [];
        let offset = 0;

        for (let i = 0; i < geometries.length; ++i) {
            const geometry = geometries[i];
            let attributesCount = geometry.attributes.position.count;

            // 处理索引
            if (isIndexed) {
                const index = geometry.getIndex();
                for (let j = 0; j < index.count; ++j) {
                    morphTargets.push(index.getX(j) + offset);
                }
            } else {
                for (let j = 0; j < attributesCount; ++j) {
                    morphTargets.push(offset + j);
                }
            }

            // 处理属性
            for (const name of attributesUsed) {
                const attribute = geometry.attributes[name];
                if (!attributes[name]) attributes[name] = [];
                attributes[name].push(attribute.array);
            }

            // 处理变形属性
            for (const name of morphAttributesUsed) {
                const morphAttribute = geometry.morphAttributes[name];
                if (morphAttribute) {
                    if (!morphAttributes[name]) morphAttributes[name] = [];
                    for (let j = 0; j < morphAttribute.length; ++j) {
                        morphAttributes[name].push(morphAttribute[j].array);
                    }
                }
            }

            offset += attributesCount;
        }

        // 创建合并后的几何体
        const mergedGeometry = new THREE.BufferGeometry();

        // 设置索引
        if (isIndexed) {
            mergedGeometry.setIndex(new THREE.Uint32BufferAttribute(morphTargets, 1));
        }

        // 设置属性
        for (const name of attributesUsed) {
            const mergedArray = new Float32Array(offset * geometries[0].attributes[name].itemSize);
            let offset2 = 0;
            for (let i = 0; i < attributes[name].length; ++i) {
                const array = attributes[name][i];
                mergedArray.set(array, offset2);
                offset2 += array.length;
            }
            mergedGeometry.setAttribute(name, new THREE.BufferAttribute(mergedArray, geometries[0].attributes[name].itemSize));
        }

        // 设置变形属性
        for (const name of morphAttributesUsed) {
            if (morphAttributes[name]) {
                mergedGeometry.morphAttributes[name] = [];
                for (let i = 0; i < morphAttributes[name].length / geometries.length; ++i) {
                    const mergedArray = new Float32Array(offset * geometries[0].morphAttributes[name][0].itemSize);
                    let offset2 = 0;
                    for (let j = 0; j < geometries.length; ++j) {
                        const array = morphAttributes[name][j * (morphAttributes[name].length / geometries.length) + i];
                        mergedArray.set(array, offset2);
                        offset2 += array.length;
                    }
                    mergedGeometry.morphAttributes[name].push(new THREE.BufferAttribute(mergedArray, geometries[0].morphAttributes[name][0].itemSize));
                }
            }
        }

        mergedGeometry.morphTargetsRelative = morphTargetsRelative;
        return mergedGeometry;
    }
}

// 静态共享资源
const sharedResources = {
    textTexture: null,
    textMaterial: null,
    textGeometry: null,
    
    init() {
        if (!this.textTexture) {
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
            this.textTexture = new THREE.CanvasTexture(canvas);
            this.textTexture.needsUpdate = true;
            
            // 创建共享材质
            this.textMaterial = new THREE.MeshBasicMaterial({
                map: this.textTexture,
                transparent: true, // 启用透明度
                side: THREE.DoubleSide, // 双面可见
                depthTest: true, // 启用深度测试，允许被其他物体阻挡
                depthWrite: true // 写入深度缓冲区，影响其他物体的渲染
            });
            
            // 创建共享几何体
            this.textGeometry = new THREE.PlaneGeometry(3, 1.5);
        }
    }
};

export default class Carton {
    constructor(scene) {
        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.parts = {};// 部件集合
        this.shareGeometries = {}; // 共享几何体对象
        this._tempVector = new THREE.Vector3(); // 用于复用的临时向量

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
        
        // 文字相关属性 - 使用平面Mesh实现
        this.textMesh = null;
        this.textCanvas = null;
        this.textContext = null;
        
        this.cartonLength = 4;// 周转箱长度
        this.cartonWidth = 3;// 周转箱宽度
        this.cartonHeight = 2;// 周转箱高度
        this.cartonAngle = 0;// 周转箱角度
        this.cartonColor = this.shareMaterials.frame.color.getHex();// 周转箱颜色

        this.length = this.cartonLength;// 周转箱长度
        this.width = this.cartonWidth;// 周转箱宽度
        this.height = this.cartonHeight;// 周转箱高度

        this.preCartonLength = this.cartonLength;// 用于检测纸箱长度变化
        this.preCartonWidth = this.cartonWidth;// 用于检测纸箱宽度变化
        this.preCartonHeight = this.cartonHeight;// 用于检测纸箱高度变化
        this.preCartonAngle = this.cartonAngle;// 用于检测纸箱角度变化

        this._initStructure();
    }

    // 初始化结构
    _initStructure(){
        // 初始化共享几何体对象
        this.shareGeometries = {};
        
        // 创建纸箱主体几何体
        this.parts.frame = this._createFrame();

        // 创建纸缝几何体
        this.parts.gap1 = this._createGap01();
        this.parts.gap2 = this._createGap02(this.cartonLength / 2);
        this.parts.gap3 = this._createGap02(-this.cartonLength / 2);

        // 创建2D平面文字
        // this._createTextMesh();
        
        this.group.add(
            this.parts.frame,
            this.parts.gap1,
            this.parts.gap2,
            this.parts.gap3
        );

        this.group.userData = {
            length: this.cartonLength,
            width: this.cartonWidth,
            height: this.cartonHeight,
            color: this.cartonColor
        };

        this.group.rotation.y = Math.PI * (this.cartonAngle / 180); // 设置旋转角度
        this.group.name = "carton";

        this.scene.add(this.group);
    }

    // 创建纸箱框架几何体
    _createFrame() {
        // 复用共享几何体，避免重复创建
        let frameGeometry = this.shareGeometries.frame;
        // 如果共享几何体不存在或尺寸变化，重新创建
        if (!frameGeometry || 
            frameGeometry.parameters.width !== this.cartonLength ||
            frameGeometry.parameters.height !== this.cartonHeight ||
            frameGeometry.parameters.depth !== this.cartonWidth) {
            frameGeometry = new THREE.BoxGeometry(this.cartonLength, this.cartonHeight, this.cartonWidth);
            // 设置位置偏移
            frameGeometry.translate(0, this.cartonHeight / 2, 0);
            this.shareGeometries.frame = frameGeometry;
        }
        
        const frame = new THREE.Mesh(frameGeometry, this.shareMaterials.frame);
        return frame;
    }

    // 创建纸缝几何体
    _createGap01() {
        // 复用共享几何体，避免重复创建
        let gapGeometry = this.shareGeometries.gap1;
        // 如果共享几何体不存在或长度变化，重新创建
        if (!gapGeometry || gapGeometry.parameters.width !== this.cartonLength) {
            gapGeometry = new THREE.BoxGeometry(this.cartonLength, 0.01, 0.02);
            // 设置位置偏移
            gapGeometry.translate(0, this.cartonHeight, 0);
            this.shareGeometries.gap1 = gapGeometry;
        }
        
        const gap = new THREE.Mesh(gapGeometry, this.shareMaterials.gap);
        return gap;
    }

    // 创建纸缝几何体
    _createGap02(x) {
        // 复用共享几何体，避免重复创建
        let gapGeometry = this.shareGeometries.gap2;
        // 如果共享几何体不存在或宽度变化，重新创建
        if (!gapGeometry || gapGeometry.parameters.width !== this.cartonWidth) {
            gapGeometry = new THREE.BoxGeometry(this.cartonWidth, 0.01, 0.02);
            // 设置旋转
            gapGeometry.rotateY(Math.PI / 2);
            this.shareGeometries.gap2 = gapGeometry;
        }
        
        const gap = new THREE.Mesh(gapGeometry, this.shareMaterials.gap);
        // 设置位置偏移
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

        // 检测纸箱角度变化
        if (this.cartonAngle !== this.preCartonAngle) {
            this.preCartonAngle = this.cartonAngle;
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
        // 移除所有部件
        if (this.parts.frame) {
            this.group.remove(this.parts.frame);
            this.parts.frame = null;
        }
        
        if (this.parts.gap1) {
            this.group.remove(this.parts.gap1);
            this.parts.gap1 = null;
        }
        
        if (this.parts.gap2) {
            this.group.remove(this.parts.gap2);
            this.parts.gap2 = null;
        }
        
        if (this.parts.gap3) {
            this.group.remove(this.parts.gap3);
            this.parts.gap3 = null;
        }
        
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
        
        // 清空共享几何体，避免内存泄漏
        if (this.shareGeometries) {
            for (const key in this.shareGeometries) {
                if (this.shareGeometries[key]) {
                    this.shareGeometries[key].dispose();
                }
            }
            this.shareGeometries = {};
        }
        
        this._disposeGroup(this.group);
    }

    // 安全释放组资源
    _disposeGroup(group) {
        group.traverse(child => {
            if (child.isMesh) {
                if (child.geometry) {
                    child.geometry.dispose();
                }
                // 不释放共享材质，只释放非共享材质
                if (child.material) {
                    // 检查是否是共享材质
                    let isSharedMaterial = false;
                    for (const key in this.shareMaterials) {
                        if (this.shareMaterials[key] === child.material) {
                            isSharedMaterial = true;
                            break;
                        }
                    }
                    // 检查是否是文字材质
                    if (sharedResources.textMaterial && sharedResources.textMaterial === child.material) {
                        isSharedMaterial = true;
                    }
                    // 只释放非共享材质
                    if (!isSharedMaterial) {
                        if (Array.isArray(child.material)) {
                            child.material.forEach(mat => {
                                mat.dispose();
                            });
                        } else {
                            child.material.dispose();
                        }
                    }
                }
            }
        });
    }

    // 计算容器的世界坐标
    calculateWorldPosition() {
        // 获取容器在世界坐标系中的位置和旋转角度
        this.group.updateMatrixWorld(true);
        
        // 正确获取物体的世界位置
        const worldPosition = new THREE.Vector3();
        this.group.getWorldPosition(worldPosition);
        
        // y轴加上cartonHeight的一半
        // worldPosition.y += this.cartonHeight / 2;

        return worldPosition;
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
            // 注意：不要释放共享资源
            this.textMesh = null;
        }
        
        // 初始化共享资源
        sharedResources.init();
        
        // 使用共享资源创建文字平面
        const textMesh = new THREE.Mesh(sharedResources.textGeometry, sharedResources.textMaterial);
        
        // 设置文字平面在纸箱组中的相对位置，位于纸箱顶部上方，避免被遮挡
        textMesh.position.set(
            0, // 水平居中（相对于纸箱）
            this.cartonHeight + 0.01, // 位于纸箱上表面上方，增大距离避免被遮挡
            0 // 垂直居中（相对于纸箱）
        );
        
        // 旋转平面，使其平放在纸箱顶部（默认平面是垂直的，需要绕X轴旋转90度）
        textMesh.rotation.x = -Math.PI / 2;
        
        // 确保文字平面朝向正确，文字朝上
        textMesh.rotation.y = 0;
        textMesh.rotation.z = 0;
        
        // 保存引用
        this.textMesh = textMesh;
        
        // 将文字平面添加到纸箱组中，这样它会自动跟随纸箱移动
        this.group.add(textMesh);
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
                // this._syncPhysicsBody();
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
                // this._syncPhysicsBody();
            }
        })
    }

    gaspMoveTo(x, z, baseDuration = 1) {
        const tl = gsap.timeline();

        tl.add(this.gsapXMoveTo(x, baseDuration), "+=0.2");
        tl.add(this.gsapZMoveTo(z, baseDuration), "+=0.2");

        return tl;
    }

    // 静态方法：创建实例化纸箱
    static createInstancedCartons(scene, positions, options = {}, containerInfos = []) {
        const {
            length = 4,
            width = 3,
            height = 2,
            color = 0xedcba4
        } = options;

        // 创建纸箱几何体
        const geometry = new THREE.BoxGeometry(length, height, width);
        // 设置位置偏移
        geometry.translate(0, height / 2, 0);

        // 添加颜色属性，用于实例化高亮显示
        const colors = new Float32Array(positions.length * 3);
        let opacity = 1;
        for (let i = 0; i < positions.length; i++) {
            // 优先使用containerInfos中的颜色，如果没有则使用默认颜色
            const info = containerInfos[i];
            const colorObj = new THREE.Color(info?.color || color);
            opacity = info?.opacity;
            colorObj.toArray(colors, i * 3);
        }
        geometry.setAttribute('color', new THREE.InstancedBufferAttribute(colors, 3));

        // 创建材质
        const material = new THREE.MeshPhongMaterial({
            color: color,
            specular: 0x333333,
            transparent: true, // 启用透明度
            opacity: opacity, // 默认不透明，后续可根据每个实例的opacity调整
            shininess: 5,
            reflectivity: 0.1,
            vertexColors: true // 启用顶点颜色，以便支持实例化颜色
        });

        // 创建实例化网格
        const instancedMesh = new THREE.InstancedMesh(
            geometry,
            material,
            positions.length
        );

        const matrix = new THREE.Matrix4();
        
        for (let i = 0; i < positions.length; i++) {
            const position = positions[i];
            const info = containerInfos[i];
            const rotation = info?.rotation || 0;
            console.log('旋转角度:', rotation);
            
            try {
                matrix.identity();
                matrix.makeRotationY(rotation);
                matrix.setPosition(position);
                instancedMesh.setMatrixAt(i, matrix);
            } catch (error) {
                matrix.identity();
                matrix.makeTranslation(position.x, position.y, position.z);
                instancedMesh.setMatrixAt(i, matrix);
            }
        }

        instancedMesh.instanceMatrix.needsUpdate = true;

        instancedMesh.userData = {
            length: length,
            width: width,
            height: height,
            color: color,
            containerInfos: containerInfos
        };

        scene.add(instancedMesh);

        return instancedMesh;
    }

}