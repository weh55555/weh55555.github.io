import * as THREE from 'three';

/**
 * 模拟交通信号灯（红、黄、绿）或状态指示灯
 * 支持闪烁、序列播放、手动控制
 */
export class TrafficSignalLight {
    /**
     * @param {THREE.Scene} scene - Three.js 场景
     * @param {THREE.Vector3} position - 灯的中心位置
     * @param {Object} options - 配置选项
     */
    constructor(scene, position, options = {}) {
        this.scene = scene;
        this.position = position.clone();
        this.options = {
            size: 0.3,           // 灯泡大小
            spacing: 0.8,        // 灯与灯之间的垂直间距
            useLight: true,      // 是否使用真实 PointLight 照亮场景
            blinkMode: 'traffic', // 'blink' 交替闪烁, 'traffic' 交通灯序列, 'manual' 手动控制
            autoStart: true,     // 是否自动开始动画
            ...options
        };

        this.lights = {}; // 存储红黄绿灯对象
        this.isRunning = false;
        this.timeoutId = null;

        this.init();
        if (this.options.autoStart) {
            this.start();
        }
    }

    init() {
        const { size, spacing, useLight } = this.options;

        // 定义灯的配置：名称、颜色、位置偏移、是否默认激活
        const lightConfigs = [
            { name: 'red',    color: 0xff0000, offset: spacing, active: true  },
            { name: 'yellow', color: 0xffff00, offset: 0,      active: false },
            { name: 'green',  color: 0x00ff00, offset: -spacing, active: false }
        ];

        lightConfigs.forEach(config => {
            // 创建灯罩（视觉部分）
            const geometry = new THREE.SphereGeometry(size, 32, 32);
            const material = new THREE.MeshBasicMaterial({
                color: config.color,
                transparent: true,
                opacity: config.active ? 1.0 : 0.3, // 激活时亮，否则暗
                emissive: config.color,
                emissiveIntensity: config.active ? 1 : 0.2
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.copy(this.position).add(new THREE.Vector3(0, config.offset, 0));
            this.scene.add(mesh);

            // 创建真实光源（可选）
            let light = null;
            if (useLight) {
                light = new THREE.PointLight(config.color, config.active ? 1 : 0.1, size * 6);
                light.position.copy(mesh.position);
                this.scene.add(light);
            }

            this.lights[config.name] = {
                mesh,
                material,
                light,
                color: config.color,
                isActive: config.active
            };
        });
    }

    /**
     * 激活指定灯，其他灯变暗
     * @param {string} lightName - 'red', 'yellow', 'green', 或 'red+yellow'
     */
    activate(lightName) {
        // 先全部变暗
        Object.values(this.lights).forEach(l => {
            l.material.opacity = 0.3;
            l.material.emissiveIntensity = 0.2;
            if (l.light) l.light.intensity = 0.1;
            l.isActive = false;
        });

        if (lightName.includes('+')) {
            // 同时激活多个灯（如红+黄）
            const names = lightName.split('+');
            names.forEach(name => {
                const l = this.lights[name];
                if (l) {
                    l.material.opacity = 1.0;
                    l.material.emissiveIntensity = 1;
                    if (l.light) l.light.intensity = 1;
                    l.isActive = true;
                }
            });
        } else {
            // 激活单个灯
            const l = this.lights[lightName];
            if (l) {
                l.material.opacity = 1.0;
                l.material.emissiveIntensity = 1;
                if (l.light) l.light.intensity = 1;
                l.isActive = true;
            }
        }
    }

    /**
     * 开始闪烁/序列动画
     */
    start() {
        if (this.isRunning) return;
        this.isRunning = true;

        if (this.options.blinkMode === 'blink') {
            this.blinkSequence();
        } else if (this.options.blinkMode === 'traffic') {
            this.trafficSequence();
        }
    }

    /**
     * 红绿交替闪烁
     */
    blinkSequence() {
        if (!this.isRunning) return;

        this.activate(this.lights.red.isActive ? 'green' : 'red');

        this.timeoutId = setTimeout(() => {
            this.blinkSequence();
        }, 1000);
    }

    /**
     * 交通灯标准序列：红 → 红+黄 → 绿 → 黄 → 循环
     */
    trafficSequence() {
        if (!this.isRunning) return;

        const sequence = ['red', 'red+yellow', 'green', 'yellow'];
        let index = 0;

        const next = () => {
            if (!this.isRunning) return;

            const current = sequence[index];
            this.activate(current);

            // 设置不同状态的持续时间
            let delay = 3000; // 默认3秒
            if (current === 'yellow' || current === 'red+yellow') delay = 1000;

            index = (index + 1) % sequence.length;
            this.timeoutId = setTimeout(next, delay);
        };

        next();
    }

    /**
     * 停止动画
     */
    stop() {
        this.isRunning = false;
        if (this.timeoutId) {
            clearTimeout(this.timeoutId);
            this.timeoutId = null;
        }
    }

    /**
     * 销毁，从场景中移除
     */
    dispose() {
        this.stop();
        Object.values(this.lights).forEach(l => {
            this.scene.remove(l.mesh);
            if (l.light) this.scene.remove(l.light);
        });
        this.lights = {};
    }
}