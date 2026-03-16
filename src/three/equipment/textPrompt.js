import * as THREE from "three";

export default class TextPrompt {
    constructor(text, scene, options = {}) {
        this.text = text;
        this.scene = scene;
        this.group = new THREE.Group(); // 主容器
        this.parts = {};// 部件集合
        
        // 添加可配置选项，包括字体大小
        this.options = Object.assign({
            fontSize: 500,          // 默认字体大小
            canvasScale: 5,         // Canvas缩放因子
            planeWidth: 10,         // 平面宽度
            planeHeight: 2.5,       // 平面高度
            useSprite: false,       // 是否使用Sprite模式
            fontFamily: 'Arial',
            fontColor: '#000000'     // 默认字体颜色（黑色）
        }, options);
        this.xAngle = 0; // 默认X轴角度
        this.yAngle = 0; // 默认Y轴角度
        this.zAngle = 0; // 默认Z轴角度

        // 预存尺寸用于更新检测 
        this.preText = this.text;
        this.preXAngle = this.xAngle;
        this.preYAngle = this.yAngle;
        this.preZAngle = this.zAngle;
        this.preFontSize = this.options.fontSize;
        this.preFontColor = this.options.fontColor;
        this.preUseSprite = this.options.useSprite;
        this.preFontFamily = this.options.fontFamily;
        this.prePlaneWidth = this.options.planeWidth;
        this.prePlaneHeight = this.options.planeHeight;

        this._initStructure();
    }

    // 初始化结构
    _initStructure(){
        // 创建文本提示
        this.parts.textPrompt = new THREE.Group();
        const textPrompt = this._createTextPrompt();
        this.parts.textPrompt.add(textPrompt);

        this.group.add(
            this.parts.textPrompt
        );

        this.group.position.y = 10;
        this.group.rotation.x = Math.PI * (this.xAngle / 180); // 设置旋转角度
        this.group.rotation.y = Math.PI * (this.yAngle / 180); // 设置旋转角度
        this.group.rotation.z = Math.PI * (this.zAngle / 180); // 设置旋转角度

        this.group.userData.text = this.text;
        this.group.userData.fontSize = this.options.fontSize;
        this.group.userData.fontColor = this.options.fontColor;
        this.group.userData.fontFamily = this.options.fontFamily;
        this.group.userData.xAngle = this.xAngle;
        this.group.userData.yAngle = this.yAngle;
        this.group.userData.zAngle = this.zAngle;
        this.group.userData.useSprite = this.options.useSprite;
        this.group.userData.planeWidth = this.options.planeWidth;
        this.group.userData.planeHeight = this.options.planeHeight;
        this.group.name = 'textPrompt';

        this.scene.add(this.group);
    }

    // 创建文本提示
    _createTextPrompt(){
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        // 使用配置的字体大小
        const fontSize = this.options.fontSize;
        const fontFamily = this.options.fontFamily;
        
        // 设置字体并测量文字尺寸
        context.font = `bold ${fontSize}px ${fontFamily}`;
        
        // 测量文字的实际宽度
        const textWidth = context.measureText(this.text).width;
        // 文字高度近似为字体大小
        const textHeight = fontSize;
        
        // 添加一些边距（20%）
        const padding = 0.2;
        const canvasWidth = Math.ceil(textWidth * (1 + padding * 2));
        const canvasHeight = Math.ceil(textHeight * (1 + padding * 2));
        
        // 设置Canvas尺寸
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        
        // 重新设置字体（因为canvas尺寸改变后可能需要重新设置）
        context.font = `bold ${fontSize}px ${fontFamily}`;
        context.fillStyle = this.options.fontColor;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        
        // 绘制文字
        context.fillText(this.text, canvas.width / 2, canvas.height / 2);

        // 创建纹理
        const texture = new THREE.CanvasTexture(canvas);
        
        if (this.options.useSprite) {
            // 创建Sprite
            const material = new THREE.SpriteMaterial({ 
                map: texture, 
                transparent: true // 支持透明背景
            });
            
            const sprite = new THREE.Sprite(material);
            
            // 根据fontSize调整Sprite大小
            const scaleFactor = fontSize / 500;
            sprite.scale.set(this.options.planeWidth * scaleFactor, this.options.planeHeight * scaleFactor, 1);
            
            return sprite;
        } else {
            // 创建平面
            const material = new THREE.MeshBasicMaterial({ 
                map: texture, 
                transparent: true, // 支持透明背景
                side: THREE.DoubleSide 
            });
            
            // 根据canvas尺寸动态计算平面尺寸
            // 保持原始比例，但根据fontSize调整大小
            const originalRatio = this.options.planeWidth / this.options.planeHeight;
            const textRatio = canvasWidth / canvasHeight;
            
            let planeWidth, planeHeight;
            if (textRatio > originalRatio) {
                // 文字更宽，以宽度为基准
                planeWidth = this.options.planeWidth * (fontSize / 500);
                planeHeight = planeWidth / textRatio;
            } else {
                // 文字更高，以高度为基准
                planeHeight = this.options.planeHeight * (fontSize / 500);
                planeWidth = planeHeight * textRatio;
            }
            
            const geometry = new THREE.PlaneGeometry(planeWidth, planeHeight);
            const mesh = new THREE.Mesh(geometry, material);

            return mesh;
        }
    }

    // 更新文字属性
    update(camera = null) {
        // 检测文本内容变化
        if (this.text !== this.preText) {
            this._updateAllStructure();
            this.preText = this.text;
        }
        // 检测字体大小变化
        if (this.options.fontSize !== this.preFontSize) {
            this._updateAllStructure();
            this.preFontSize = this.options.fontSize;
        }
        // 检测字体颜色变化
        if (this.options.fontColor !== this.preFontColor) {
            console.log(this.options.fontColor);
            this._updateAllStructure();
            this.preFontColor = this.options.fontColor;
        }
        // 检测字体x轴角度变化 - 直接修改旋转，不重建结构
        if (this.xAngle !== this.preXAngle) {
            this.group.rotation.x = Math.PI * (this.xAngle / 180);
            this.preXAngle = this.xAngle;
        }
        // 检测字体y轴角度变化 - 直接修改旋转，不重建结构
        if (this.yAngle !== this.preYAngle) {
            this.group.rotation.y = Math.PI * (this.yAngle / 180);
            this.preYAngle = this.yAngle;
        }
        // 检测字体z轴角度变化 - 直接修改旋转，不重建结构
        if (this.zAngle !== this.preZAngle) {
            this.group.rotation.z = Math.PI * (this.zAngle / 180);
            this.preZAngle = this.zAngle;
        }
        // 检测useSprite变化
        if (this.options.useSprite !== this.preUseSprite) {
            this._updateAllStructure();
            this.preUseSprite = this.options.useSprite;
        }
        // 检测fontFamily变化
        if (this.options.fontFamily !== this.preFontFamily) {
            this._updateAllStructure();
            this.preFontFamily = this.options.fontFamily;
        }
        // 检测planeWidth变化
        if (this.options.planeWidth !== this.prePlaneWidth) {
            this._updateAllStructure();
            this.prePlaneWidth = this.options.planeWidth;
        }
        // 检测planeHeight变化
        if (this.options.planeHeight !== this.prePlaneHeight) {
            this._updateAllStructure();
            this.prePlaneHeight = this.options.planeHeight;
        }
    }

    // 导入方法的重构文字提示属性
    updateParameters(params) {
        if (params.fontSize) this.options.fontSize = params.fontSize;
        if (params.fontColor) this.options.fontColor = params.fontColor;
        if (params.fontFamily) this.options.fontFamily = params.fontFamily;
        if (params.xAngle) this.xAngle = params.xAngle;
        if (params.yAngle) this.yAngle = params.yAngle;
        if (params.zAngle) this.zAngle = params.zAngle;
        if (params.useSprite !== undefined) this.options.useSprite = params.useSprite;
        if (params.planeWidth) this.options.planeWidth = params.planeWidth;
        if (params.planeHeight) this.options.planeHeight = params.planeHeight;

        // 触发结构重建
        this._updateAllStructure();

        this.preText = this.text;
        this.preFontSize = this.options.fontSize;
        this.preFontColor = this.options.fontColor;
        this.preFontFamily = this.options.fontFamily;
        this.preXAngle = this.xAngle;
        this.preYAngle = this.yAngle;
        this.preZAngle = this.zAngle;
        this.preUseSprite = this.options.useSprite;
        this.prePlaneWidth = this.options.planeWidth;
        this.prePlaneHeight = this.options.planeHeight;
    }

    // 全结构更新方法
    _updateAllStructure() {
        // 保存当前位置
        const savedPosition = this.group.position.clone();

        // 移除所有旧组件
        this._removeAllComponents();

        // 重新初始化结构
        this._initStructure();

        // 恢复位置
        this.group.position.copy(savedPosition);
    }

    // 移除全部组件
    _removeAllComponents() {
        this.group.remove(this.parts.textPrompt);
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