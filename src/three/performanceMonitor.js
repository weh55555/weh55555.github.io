// 性能监控类
import * as THREE from 'three';

export class PerformanceMonitor {
    constructor(renderer) {
        this.renderer = renderer;
        this.stats = {
            fps: 0,
            frameTime: 0,
            memory: 0,
            drawCalls: 0,
            triangles: 0,
            vertices: 0,
            textures: 0,
            materials: 0,
            geoms: 0
        };
        
        // 历史数据
        this.history = {
            fps: [],
            frameTime: [],
            memory: [],
            drawCalls: []
        };
        
        // 历史报警记录
        this.alerts = [];
        
        // 性能阈值
        this.thresholds = {
            fps: 30, // FPS低于此值报警
            frameTime: 50, // 帧时间高于此值报警（毫秒）
            memory: 500 // 内存使用高于此值报警（MB）
        };
        
        // 采样相关
        this.sampleCount = 0;
        this.fpsSum = 0;
        this.frameTimeSum = 0;
        this.sampleInterval = 60; // 每60帧计算一次平均值
        
        // 时钟
        this.clock = new THREE.Clock();
        this.lastTime = 0;
        
        // WebGL上下文 - 添加安全检查
        this.gl = null;
        try {
            if (renderer && renderer.getContext) {
                this.gl = renderer.getContext();
            }
        } catch (error) {
            console.warn('Failed to get WebGL context:', error);
            this.gl = null;
        }
        
        // 初始化
        this.init();
    }
    
    init() {
        // 初始化历史数据数组
        for (let i = 0; i < 100; i++) {
            this.history.fps.push(0);
            this.history.frameTime.push(0);
            this.history.memory.push(0);
            this.history.drawCalls.push(0);
        }
    }
    
    // 更新性能数据
    update() {
        // 计算帧时间
        const currentTime = performance.now();
        if (this.lastTime > 0) {
            const frameTime = currentTime - this.lastTime;
            this.frameTimeSum += frameTime;
            
            // 计算FPS
            this.fpsSum += 1000 / frameTime;
            this.sampleCount++;
            
            // 每sampleInterval帧更新一次统计数据
            if (this.sampleCount >= this.sampleInterval) {
                const avgFps = Math.round(this.fpsSum / this.sampleCount);
                const avgFrameTime = Math.round(this.frameTimeSum / this.sampleCount);
                
                // 更新统计数据
                this.stats.fps = avgFps;
                this.stats.frameTime = avgFrameTime;
                
                // 更新WebGL统计数据 - 添加安全检查
                this.updateWebGLStats();
                
                // 更新内存使用 - 添加安全检查
                this.updateMemoryUsage();
                
                // 添加到历史数据
                this.updateHistory(avgFps, avgFrameTime, this.stats.memory, this.stats.drawCalls);
                
                // 检查性能阈值，生成报警
                this.checkThresholds(avgFps, avgFrameTime, this.stats.memory);
                
                // 重置采样计数器
                this.sampleCount = 0;
                this.fpsSum = 0;
                this.frameTimeSum = 0;
            }
        }
        
        this.lastTime = currentTime;
    }
    
    // 更新WebGL统计数据 - 添加安全检查
    updateWebGLStats() {
        try {
            const renderer = this.renderer;
            
            if (renderer && renderer.info) {
                // 获取绘制调用次数
                if (renderer.info.render) {
                    this.stats.drawCalls = renderer.info.render.calls || 0;
                    this.stats.triangles = renderer.info.render.triangles || 0;
                    this.stats.vertices = renderer.info.render.vertices || 0;
                }
                
                // 获取纹理和材质数量
                if (renderer.info.memory) {
                    this.stats.textures = renderer.info.memory.textures || 0;
                    this.stats.materials = renderer.info.memory.materials || 0;
                    this.stats.geoms = renderer.info.memory.geometries || 0;
                }
            }
        } catch (error) {
            console.warn('Failed to update WebGL stats:', error);
        }
    }
    
    // 更新内存使用 - 添加安全检查
    updateMemoryUsage() {
        try {
            if (typeof performance !== 'undefined' && performance.memory) {
                // 转换为MB
                this.stats.memory = Math.round(performance.memory.usedJSHeapSize / 1024 / 1024);
            }
        } catch (error) {
            console.warn('Failed to update memory usage:', error);
        }
    }
    
    // 更新历史数据
    updateHistory(fps, frameTime, memory, drawCalls) {
        // 移除最旧的数据
        this.history.fps.shift();
        this.history.frameTime.shift();
        this.history.memory.shift();
        this.history.drawCalls.shift();
        
        // 添加新数据
        this.history.fps.push(fps);
        this.history.frameTime.push(frameTime);
        this.history.memory.push(memory);
        this.history.drawCalls.push(drawCalls);
    }
    
    // 检查性能阈值
    checkThresholds(fps, frameTime, memory) {
        const alerts = [];
        
        if (fps < this.thresholds.fps) {
            alerts.push({
                type: 'fps',
                message: `FPS过低: ${fps} < ${this.thresholds.fps}`,
                level: 'warning',
                timestamp: new Date().toLocaleString()
            });
        }
        
        if (frameTime > this.thresholds.frameTime) {
            alerts.push({
                type: 'frameTime',
                message: `帧时间过高: ${frameTime}ms > ${this.thresholds.frameTime}ms`,
                level: 'warning',
                timestamp: new Date().toLocaleString()
            });
        }
        
        if (memory > this.thresholds.memory) {
            alerts.push({
                type: 'memory',
                message: `内存使用过高: ${memory}MB > ${this.thresholds.memory}MB`,
                level: 'warning',
                timestamp: new Date().toLocaleString()
            });
        }
        
        // 添加到历史报警记录
        if (alerts.length > 0) {
            this.alerts.push(...alerts);
            // 限制报警记录数量
            if (this.alerts.length > 100) {
                this.alerts = this.alerts.slice(-100);
            }
        }
    }
    
    // 获取性能统计数据
    getStats() {
        return this.stats;
    }
    
    // 获取历史数据
    getHistory() {
        return this.history;
    }
    
    // 获取历史报警记录
    getAlerts() {
        return this.alerts;
    }
    
    // 获取WebGL上下文信息 - 添加安全检查
    getWebGLInfo() {
        try {
            const gl = this.gl;
            if (gl && gl.getParameter) {
                return {
                    vendor: gl.getParameter(gl.VENDOR) || 'Unknown',
                    renderer: gl.getParameter(gl.RENDERER) || 'Unknown',
                    version: gl.getParameter(gl.VERSION) || 'Unknown',
                    shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION) || 'Unknown',
                    maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0,
                    maxDrawBuffers: gl.getParameter(gl.MAX_DRAW_BUFFERS) || 0,
                    maxVertexAttributes: gl.getParameter(gl.MAX_VERTEX_ATTRIBS) || 0,
                    maxVertexUniformVectors: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) || 0,
                    maxFragmentUniformVectors: gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) || 0
                };
            }
        } catch (error) {
            console.warn('Failed to get WebGL info:', error);
        }
        
        // 返回默认值
        return {
            vendor: 'Unknown',
            renderer: 'Unknown',
            version: 'Unknown',
            shadingLanguageVersion: 'Unknown',
            maxTextureSize: 0,
            maxDrawBuffers: 0,
            maxVertexAttributes: 0,
            maxVertexUniformVectors: 0,
            maxFragmentUniformVectors: 0
        };
    }
    
    // 设置性能阈值
    setThresholds(thresholds) {
        this.thresholds = { ...this.thresholds, ...thresholds };
    }
    
    // 清除历史数据
    clearHistory() {
        this.history = {
            fps: [],
            frameTime: [],
            memory: [],
            drawCalls: []
        };
        this.init();
    }
    
    // 清除报警记录
    clearAlerts() {
        this.alerts = [];
    }
}