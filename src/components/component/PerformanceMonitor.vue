<template>
  <div class="performance-monitor">

    <!-- 监控内容 -->
    <div class="monitor-content" v-if="isVisible">
      <!-- 实时性能数据 -->
      <div class="stats-section">
        <h4>实时性能数据</h4>
        <div class="stats-grid">
          <div class="stat-item" :class="{ 'warning': stats.fps < thresholds.fps }">
            <label>FPS</label>
            <span>{{ stats.fps }}</span>
          </div>
          <div class="stat-item" :class="{ 'warning': stats.frameTime > thresholds.frameTime }">
            <label>帧时间(ms)</label>
            <span>{{ stats.frameTime }}</span>
          </div>
          <div class="stat-item" :class="{ 'warning': stats.memory > thresholds.memory }">
            <label>内存(MB)</label>
            <span>{{ stats.memory }}</span>
          </div>
          <div class="stat-item">
            <label>Draw Calls</label>
            <span>{{ stats.drawCalls }}</span>
          </div>
          <div class="stat-item">
            <label>三角形数</label>
            <span>{{ formatNumber(stats.triangles) }}</span>
          </div>
          <div class="stat-item">
            <label>顶点数</label>
            <span>{{ formatNumber(stats.vertices) }}</span>
          </div>
          <div class="stat-item">
            <label>纹理数</label>
            <span>{{ stats.textures }}</span>
          </div>
          <div class="stat-item">
            <label>材质数</label>
            <span>{{ stats.materials }}</span>
          </div>
          <div class="stat-item">
            <label>几何体数</label>
            <span>{{ stats.geoms }}</span>
          </div>
        </div>
      </div>
      
      <!-- 历史数据图表 -->
      <div class="charts-section">
        <h4>历史数据</h4>
        <div class="chart-tabs">
          <button :class="{ active: activeChart === 'fps' }" @click="activeChart = 'fps'">FPS</button>
          <button :class="{ active: activeChart === 'frameTime' }" @click="activeChart = 'frameTime'">帧时间</button>
          <button :class="{ active: activeChart === 'memory' }" @click="activeChart = 'memory'">内存</button>
          <button :class="{ active: activeChart === 'drawCalls' }" @click="activeChart = 'drawCalls'">Draw Calls</button>
        </div>
        <div class="chart-container">
          <canvas ref="chartCanvas" width="400" height="200"></canvas>
        </div>
      </div>
      
      <!-- 历史报警记录 -->
      <div class="alerts-section">
        <h4>历史报警记录</h4>
        <div class="alerts-container">
          <div v-if="alerts.length === 0" class="no-alerts">
            暂无报警记录
          </div>
          <div v-for="(alert, index) in alerts" :key="index" class="alert-item">
            <span class="alert-timestamp">{{ alert.timestamp }}</span>
            <span class="alert-message">{{ alert.message }}</span>
          </div>
        </div>
        <button class="clear-btn" @click="clearAlerts">清除报警记录</button>
      </div>
      
      <!-- WebGL上下文信息 -->
      <div class="webgl-section">
        <h4>WebGL上下文信息</h4>
        <div class="webgl-info">
          <div class="info-item">
            <label>供应商</label>
            <span>{{ webglInfo.vendor }}</span>
          </div>
          <div class="info-item">
            <label>渲染器</label>
            <span>{{ webglInfo.renderer }}</span>
          </div>
          <div class="info-item">
            <label>版本</label>
            <span>{{ webglInfo.version }}</span>
          </div>
          <div class="info-item">
            <label>着色器版本</label>
            <span>{{ webglInfo.shadingLanguageVersion }}</span>
          </div>
          <div class="info-item">
            <label>最大纹理尺寸</label>
            <span>{{ webglInfo.maxTextureSize }}px</span>
          </div>
        </div>
      </div>
      
      <!-- 性能阈值设置 -->
      <div class="thresholds-section">
        <h4>性能阈值设置</h4>
        <div class="thresholds-grid">
          <div class="threshold-item">
            <label>FPS阈值: <input type="number" v-model.number="thresholds.fps" @change="updateThresholds" /></label>
          </div>
          <div class="threshold-item">
            <label>帧时间阈值(ms): <input type="number" v-model.number="thresholds.frameTime" @change="updateThresholds" /></label>
          </div>
          <div class="threshold-item">
            <label>内存阈值(MB): <input type="number" v-model.number="thresholds.memory" @change="updateThresholds" /></label>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'PerformanceMonitor',
  props: {
    performanceMonitor: {
      type: Object,
      default: null
    },
    monitoredComponent: {
      type: String,
      default: 'MonitorCanvas',
      description: '被监控的组件名称'
    }
  },
  data() {
    return {
      isVisible: true,
      activeChart: 'fps',
      stats: {
        fps: 0,
        frameTime: 0,
        memory: 0,
        drawCalls: 0,
        triangles: 0,
        vertices: 0,
        textures: 0,
        materials: 0,
        geoms: 0
      },
      thresholds: {
        fps: 30,
        frameTime: 50,
        memory: 500
      },
      alerts: [],
      webglInfo: {
        vendor: '',
        renderer: '',
        version: '',
        shadingLanguageVersion: '',
        maxTextureSize: 0,
        maxDrawBuffers: 0,
        maxVertexAttributes: 0,
        maxVertexUniformVectors: 0,
        maxFragmentUniformVectors: 0
      },
      historyData: {
        fps: [],
        frameTime: [],
        memory: [],
        drawCalls: []
      },
      chartCanvas: null,
      chartContext: null,
      // 组件性能数据映射，支持监控多个组件
      componentPerformanceData: {},
      // 当前选中的组件实例
      currentComponent: null
    };
  },
  mounted() {
    // 初始化图表
    this.chartCanvas = this.$refs.chartCanvas;
    this.chartContext = this.chartCanvas.getContext('2d');
    
    // 初始化组件性能数据
    this.initComponentPerformanceData();
    
    // 获取初始WebGL信息
    this.getWebGLInfo();
    
    // 开始更新数据
    this.startUpdate();
    
    // 开始绘制图表
    this.startChartRender();
  },
  beforeDestroy() {
    // 停止更新
    this.stopUpdate();
    this.stopChartRender();
  },
  methods: {
    // 初始化组件性能数据
    initComponentPerformanceData() {
      if (!this.monitoredComponent) return;
      
      this.componentPerformanceData[this.monitoredComponent] = {
        stats: {
          fps: 0,
          frameTime: 0,
          memory: 0,
          drawCalls: 0,
          triangles: 0,
          vertices: 0,
          textures: 0,
          materials: 0,
          geoms: 0
        },
        historyData: {
          fps: [],
          frameTime: [],
          memory: [],
          drawCalls: []
        },
        alerts: []
      };
      
      this.currentComponent = this.monitoredComponent;
    },
    
    // 获取WebGL信息
    getWebGLInfo() {
      if (this.performanceMonitor && this.performanceMonitor.getWebGLInfo) {
        this.webglInfo = this.performanceMonitor.getWebGLInfo();
      } else {
        // 尝试从浏览器获取WebGL信息
        try {
          const canvas = document.createElement('canvas');
          const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
          console.log(gl)
          if (gl) {
            this.webglInfo = {
              vendor: gl.getParameter(gl.VENDOR),
              renderer: gl.getParameter(gl.RENDERER),
              version: gl.getParameter(gl.VERSION),
              shadingLanguageVersion: gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
              maxTextureSize: gl.getParameter(gl.MAX_TEXTURE_SIZE),
              maxVertexAttributes: gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
              maxVertexUniformVectors: gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS),
              maxFragmentUniformVectors: gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS)
            };
            
            // 只在WebGL 2.0上下文上获取WebGL 2.0特有的信息
            if (gl instanceof WebGL2RenderingContext) {
              this.webglInfo.maxDrawBuffers = gl.getParameter(gl.MAX_DRAW_BUFFERS);
            }
          }
        } catch (error) {
          console.error('获取WebGL信息失败:', error);
        }
      }
    },
    
    // 切换可见性
    toggleVisibility() {
      this.isVisible = !this.isVisible;
    },
    
    // 格式化数字
    formatNumber(num) {
      return num.toLocaleString();
    },
    
    // 更新性能数据
    updateStats() {
      if (this.performanceMonitor && this.performanceMonitor.getStats) {
        // 使用传入的performanceMonitor对象获取性能数据
        const stats = this.performanceMonitor.getStats();
        const alerts = this.performanceMonitor.getAlerts();
        const history = this.performanceMonitor.getHistory();
        
        this.stats = stats;
        this.alerts = alerts;
        this.historyData = history;
        
        // 更新组件性能数据
        if (this.currentComponent) {
          this.componentPerformanceData[this.currentComponent] = {
            stats: stats,
            historyData: history,
            alerts: alerts
          };
        }
      } else {
        // 尝试从全局获取性能数据
        this.updateFromGlobal();
      }
    },
    
    // 从全局获取性能数据
    updateFromGlobal() {
      try {
        // 尝试从window对象获取性能数据
        if (window.performanceData && window.performanceData[this.monitoredComponent]) {
          const data = window.performanceData[this.monitoredComponent];
          
          // 验证数据结构
          if (typeof data === 'object' && data !== null) {
            // 验证并更新性能数据
            if (typeof data.stats === 'object' && data.stats !== null) {
              this.stats = {
                fps: typeof data.stats.fps === 'number' ? data.stats.fps : 0,
                frameTime: typeof data.stats.frameTime === 'number' ? data.stats.frameTime : 0,
                memory: typeof data.stats.memory === 'number' ? data.stats.memory : 0,
                drawCalls: typeof data.stats.drawCalls === 'number' ? data.stats.drawCalls : 0,
                triangles: typeof data.stats.triangles === 'number' ? data.stats.triangles : 0,
                vertices: typeof data.stats.vertices === 'number' ? data.stats.vertices : 0,
                textures: typeof data.stats.textures === 'number' ? data.stats.textures : 0,
                materials: typeof data.stats.materials === 'number' ? data.stats.materials : 0,
                geoms: typeof data.stats.geoms === 'number' ? data.stats.geoms : 0
              };
            }
            
            // 验证并更新报警数据
            if (Array.isArray(data.alerts)) {
              this.alerts = data.alerts;
            }
            
            // 验证并更新历史数据
            if (typeof data.historyData === 'object' && data.historyData !== null) {
              this.historyData = {
                fps: Array.isArray(data.historyData.fps) ? data.historyData.fps : [],
                frameTime: Array.isArray(data.historyData.frameTime) ? data.historyData.frameTime : [],
                memory: Array.isArray(data.historyData.memory) ? data.historyData.memory : [],
                drawCalls: Array.isArray(data.historyData.drawCalls) ? data.historyData.drawCalls : []
              };
            }
          } else {
            // 数据结构无效，显示零值
            this.resetToZeroData();
          }
        } else {
          // 当MonitorCanvas.vue未打开时，显示零值
          this.resetToZeroData();
        }
      } catch (error) {
        console.error('获取全局性能数据失败:', error);
        // 发生错误时，显示零值
        this.resetToZeroData();
      }
    },
    
    // 重置为零值数据
    resetToZeroData() {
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
      
      // 清空历史数据
      this.historyData = {
        fps: [],
        frameTime: [],
        memory: [],
        drawCalls: []
      };
      
      // 清空报警
      this.alerts = [];
    },
    
    // 更新内存使用情况
    updateMemoryUsage() {
      // 不再自动更新内存使用情况，因为这会获取整个浏览器的内存数据
      // 现在只使用从MonitorCanvas.vue获取的内存数据
    },
    
    // 清除报警记录
    clearAlerts() {
      if (this.performanceMonitor && this.performanceMonitor.clearAlerts) {
        this.performanceMonitor.clearAlerts();
      }
      this.alerts = [];
      
      // 清除组件报警记录
      if (this.currentComponent) {
        this.componentPerformanceData[this.currentComponent].alerts = [];
      }
    },
    
    // 更新性能阈值
    updateThresholds() {
      if (this.performanceMonitor && this.performanceMonitor.setThresholds) {
        this.performanceMonitor.setThresholds(this.thresholds);
      }
    },
    
    // 绘制图表
    drawChart() {
      if (!this.chartContext) return;
      
      const canvas = this.chartCanvas;
      const ctx = this.chartContext;
      const data = this.historyData[this.activeChart];
      
      // 清空画布
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      if (data.length === 0) return;
      
      // 设置样式
      ctx.strokeStyle = '#cd3e3a';
      ctx.fillStyle = 'rgba(205, 62, 58, 0.1)';
      ctx.lineWidth = 2;
      ctx.font = '12px Arial';
      ctx.fillStyle = '#666';
      
      // 计算数据范围
      const maxValue = Math.max(...data);
      const minValue = Math.min(...data);
      const range = maxValue - minValue || 1;
      
      // 绘制数据点和连线
      ctx.beginPath();
      
      data.forEach((value, index) => {
        const x = (index / (data.length - 1)) * (canvas.width - 40) + 20;
        const y = canvas.height - ((value - minValue) / range) * (canvas.height - 40) - 20;
        
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      
      // 绘制线
      ctx.stroke();
      
      // 绘制填充区域
      ctx.lineTo(canvas.width - 20, canvas.height - 20);
      ctx.lineTo(20, canvas.height - 20);
      ctx.closePath();
      ctx.fill();
      
      // 绘制坐标轴
      ctx.strokeStyle = '#e0e0e0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(20, 20);
      ctx.lineTo(20, canvas.height - 20);
      ctx.lineTo(canvas.width - 20, canvas.height - 20);
      ctx.stroke();
      
      // 绘制数值标签
      ctx.fillStyle = '#666';
      ctx.font = '10px Arial';
      ctx.fillText(`${Math.round(maxValue)}`, 5, 15);
      ctx.fillText(`${Math.round(minValue)}`, 5, canvas.height - 5);
      
      // 绘制图表标题
      ctx.fillStyle = '#333';
      ctx.font = '12px Arial';
      ctx.fillText(this.getChartTitle(this.activeChart), canvas.width / 2 - 30, 15);
    },
    
    // 获取图表标题
    getChartTitle(chartType) {
      const titles = {
        fps: '帧率 (FPS)',
        frameTime: '帧时间 (ms)',
        memory: '内存使用 (MB)',
        drawCalls: '绘制调用次数'
      };
      return titles[chartType] || chartType;
    },
    
    // 开始更新数据
    startUpdate() {
      this.updateInterval = setInterval(() => {
        this.updateStats();
      }, 1000);
    },
    
    // 停止更新数据
    stopUpdate() {
      if (this.updateInterval) {
        clearInterval(this.updateInterval);
        this.updateInterval = null;
      }
    },
    
    // 开始绘制图表
    startChartRender() {
      const renderChart = () => {
        this.drawChart();
        this.chartFrameId = requestAnimationFrame(renderChart);
      };
      this.chartFrameId = requestAnimationFrame(renderChart);
    },
    
    // 停止绘制图表
    stopChartRender() {
      if (this.chartFrameId) {
        cancelAnimationFrame(this.chartFrameId);
        this.chartFrameId = null;
      }
    },
    
    // 切换可见性
    toggleVisibility() {
      this.isVisible = !this.isVisible;
    },
    
    // 切换监控的组件
    switchComponent(componentName) {
      if (this.componentPerformanceData[componentName]) {
        this.currentComponent = componentName;
        const data = this.componentPerformanceData[componentName];
        this.stats = data.stats;
        this.alerts = data.alerts;
        this.historyData = data.historyData;
      }
    },
    
    // 注册组件性能数据
    registerComponentPerformanceData(componentName, data) {
      if (!componentName || !data) return;
      
      this.componentPerformanceData[componentName] = data;
      
      // 如果当前没有选中的组件，自动选中第一个注册的组件
      if (!this.currentComponent) {
        this.switchComponent(componentName);
      }
    }
  }
};
</script>

<style scoped>
.performance-monitor {
  width: 100%;
  height: 100%;
  background: white;
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #e0e0e0;
  color: #333;
  font-family: Arial, sans-serif;
}

.control-panel {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 2px 2px;
  background: #f8f8f8;
  border-bottom: 1px solid #e0e0e0;
  cursor: move;
  user-select: none;
}

.control-panel h3 {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}

.control-panel h3 i {
  color: #cd3e3a;
}

.window-controls {
  display: flex;
  gap: 6px;
}

.window-btn {
  width: 28px;
  height: 28px;
  border-radius: 5px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f0f0f0;
  border: none;
  color: #666;
  cursor: pointer;
  transition: all 0.2s ease;
  font-size: 0.8rem;
}

.window-btn:hover {
  background: #e0e0e0;
}

.monitor-content {
  flex: 1;
  overflow: auto;
  font-size: 0.9rem;
  padding: 10px;
}

/* 实时性能数据 */
.stats-section {
  margin-bottom: 15px;
  padding: 10px;
  background: #f8f8f8;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.stats-section h4 {
  margin: 0 0 10px 0;
  font-size: 1rem;
  color: #333;
  font-weight: 600;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.stat-item {
  background: white;
  padding: 10px;
  border-radius: 6px;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: 1px solid #e0e0e0;
  transition: all 0.2s ease;
}

.stat-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.stat-item.warning {
  background: #fff8e1;
  border-color: #ffc107;
  color: #ff8f00;
}

.stat-item label {
  font-size: 0.8rem;
  color: #666;
  margin-bottom: 5px;
}

.stat-item span {
  font-size: 1.1rem;
  font-weight: bold;
  color: #333;
}

.stat-item.warning span {
  color: #ff8f00;
}

/* 图表部分 */
.charts-section {
  margin-bottom: 15px;
  padding: 10px;
  background: #f8f8f8;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.charts-section h4 {
  margin: 0 0 10px 0;
  font-size: 1rem;
  color: #333;
  font-weight: 600;
}

.chart-tabs {
  display: flex;
  margin-bottom: 10px;
  background: white;
  padding: 4px;
  border-radius: 6px;
  border: 1px solid #e0e0e0;
}

.chart-tabs button {
  background: transparent;
  color: #666;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
  margin-right: 2px;
  transition: all 0.2s ease;
}

.chart-tabs button:hover {
  background: #f0f0f0;
}

.chart-tabs button.active {
  background: #cd3e3a;
  color: white;
  font-weight: bold;
}

.chart-container {
  background: white;
  border-radius: 6px;
  padding: 10px;
  border: 1px solid #e0e0e0;
}

.chart-container canvas {
  width: 100%;
  height: auto;
  border-radius: 4px;
}

/* 报警记录 */
.alerts-section {
  margin-bottom: 15px;
  padding: 10px;
  background: #f8f8f8;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.alerts-section h4 {
  margin: 0 0 10px 0;
  font-size: 1rem;
  color: #333;
  font-weight: 600;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.alerts-container {
  background: white;
  border-radius: 6px;
  padding: 10px;
  max-height: 150px;
  overflow-y: auto;
  margin-bottom: 10px;
  border: 1px solid #e0e0e0;
}

.no-alerts {
  color: #888;
  text-align: center;
  padding: 20px;
  font-style: italic;
}

.alert-item {
  background: #fff8e1;
  padding: 8px 10px;
  border-radius: 4px;
  margin-bottom: 6px;
  font-size: 0.8rem;
  display: flex;
  justify-content: space-between;
  border-left: 4px solid #ffc107;
}

.alert-timestamp {
  color: #666;
  margin-right: 10px;
  font-weight: 500;
}

.alert-message {
  color: #ff8f00;
  font-weight: bold;
  flex: 1;
}

.clear-btn {
  background: #f44336;
  color: white;
  border: none;
  padding: 6px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
  transition: all 0.2s ease;
}

.clear-btn:hover {
  background: #da190b;
}

/* WebGL信息 */
.webgl-section {
  margin-bottom: 15px;
  padding: 10px;
  background: #f8f8f8;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.webgl-section h4 {
  margin: 0 0 10px 0;
  font-size: 1rem;
  color: #333;
  font-weight: 600;
}

.webgl-info {
  background: white;
  border-radius: 6px;
  padding: 10px;
  max-height: 150px;
  overflow-y: auto;
  border: 1px solid #e0e0e0;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 5px 0;
  font-size: 0.8rem;
  border-bottom: 1px solid #f0f0f0;
}

.info-item:last-child {
  border-bottom: none;
}

.info-item label {
  color: #666;
  font-weight: 500;
}

.info-item span {
  color: #333;
  font-weight: bold;
}

/* 性能阈值设置 */
.thresholds-section {
  margin-bottom: 10px;
  padding: 10px;
  background: #f8f8f8;
  border-radius: 8px;
  border: 1px solid #e0e0e0;
}

.thresholds-section h4 {
  margin: 0 0 10px 0;
  font-size: 1rem;
  color: #333;
  font-weight: 600;
}

.thresholds-grid {
  background: white;
  border-radius: 6px;
  padding: 10px;
  border: 1px solid #e0e0e0;
}

.threshold-item {
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.9rem;
}

.threshold-item:last-child {
  margin-bottom: 0;
}

.threshold-item label {
  color: #666;
  font-weight: 500;
}

.threshold-item input {
  width: 80px;
  background: white;
  border: 1px solid #ced4da;
  color: #495057;
  border-radius: 4px;
  padding: 6px 8px;
  font-size: 0.8rem;
  transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
}

.threshold-item input:focus {
  outline: none;
  border-color: #cd3e3a;
  box-shadow: 0 0 0 0.2rem rgba(205, 62, 58, 0.25);
}

/* 滚动条样式 */
.monitor-content::-webkit-scrollbar {
  width: 8px;
}

.monitor-content::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 4px;
}

.monitor-content::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.monitor-content::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .performance-monitor {
    width: 100%;
    height: 100%;
  }
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .control-panel h3 {
    font-size: 0.7rem;
  }
  
  .window-btn {
    width: 24px;
    height: 24px;
    font-size: 0.7rem;
  }
}
</style>