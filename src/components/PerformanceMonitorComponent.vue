<template>
  <div class="performance-monitor">
    <!-- 控制面板 -->
    <div class="control-panel">
      <h3>性能监控</h3>
      <div class="toggle-btn" @click="toggleVisibility">
        {{ isVisible ? '收起' : '展开' }}
      </div>
    </div>
    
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
      required: true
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
      chartContext: null
    };
  },
  mounted() {
    // 初始化图表
    this.chartCanvas = this.$refs.chartCanvas;
    this.chartContext = this.chartCanvas.getContext('2d');
    
    // 获取初始WebGL信息
    this.webglInfo = this.performanceMonitor.getWebGLInfo();
    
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
      this.stats = this.performanceMonitor.getStats();
      this.alerts = this.performanceMonitor.getAlerts();
      this.historyData = this.performanceMonitor.getHistory();
    },
    
    // 清除报警记录
    clearAlerts() {
      this.performanceMonitor.clearAlerts();
      this.alerts = [];
    },
    
    // 更新性能阈值
    updateThresholds() {
      this.performanceMonitor.setThresholds(this.thresholds);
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
      ctx.strokeStyle = '#4CAF50';
      ctx.fillStyle = 'rgba(76, 175, 80, 0.1)';
      ctx.lineWidth = 2;
      ctx.font = '10px Arial';
      ctx.fillStyle = '#666';
      
      // 计算数据范围
      const maxValue = Math.max(...data);
      const minValue = Math.min(...data);
      const range = maxValue - minValue || 1;
      
      // 绘制数据点和连线
      ctx.beginPath();
      
      data.forEach((value, index) => {
        const x = (index / (data.length - 1)) * (canvas.width - 20) + 10;
        const y = canvas.height - ((value - minValue) / range) * (canvas.height - 20) - 10;
        
        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });
      
      // 绘制线
      ctx.stroke();
      
      // 绘制填充区域
      ctx.lineTo(canvas.width - 10, canvas.height - 10);
      ctx.lineTo(10, canvas.height - 10);
      ctx.closePath();
      ctx.fill();
      
      // 绘制坐标轴
      ctx.strokeStyle = '#ccc';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(10, 10);
      ctx.lineTo(10, canvas.height - 10);
      ctx.lineTo(canvas.width - 10, canvas.height - 10);
      ctx.stroke();
      
      // 绘制数值标签
      ctx.fillStyle = '#666';
      ctx.fillText(`${Math.round(maxValue)}`, 5, 15);
      ctx.fillText(`${Math.round(minValue)}`, 5, canvas.height - 5);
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
    }
  }
};
</script>

<style scoped>
.performance-monitor {
  position: fixed;
  top: 10px;
  right: 10px;
  width: 400px;
  background: rgba(0, 0, 0, 0.8);
  color: white;
  border-radius: 8px;
  padding: 10px;
  font-family: Arial, sans-serif;
  font-size: 12px;
  z-index: 1000;
  box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
  overflow: hidden;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.control-panel {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 5px;
  border-bottom: 1px solid #333;
}

.control-panel h3 {
  margin: 0;
  font-size: 14px;
  font-weight: bold;
}

.toggle-btn {
  background: #4CAF50;
  color: white;
  border: none;
  padding: 3px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 10px;
}

.toggle-btn:hover {
  background: #45a049;
}

.monitor-content {
  overflow-y: auto;
  max-height: calc(90vh - 40px);
}

/* 实时性能数据 */
.stats-section {
  margin-bottom: 15px;
}

.stats-section h4 {
  margin: 0 0 10px 0;
  font-size: 12px;
  color: #ccc;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

.stat-item {
  background: rgba(255, 255, 255, 0.1);
  padding: 5px;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.stat-item.warning {
  background: rgba(255, 165, 0, 0.3);
  color: #ffcc00;
}

.stat-item label {
  font-size: 10px;
  color: #ccc;
  margin-bottom: 2px;
}

.stat-item span {
  font-size: 14px;
  font-weight: bold;
}

/* 图表部分 */
.charts-section {
  margin-bottom: 15px;
}

.charts-section h4 {
  margin: 0 0 10px 0;
  font-size: 12px;
  color: #ccc;
}

.chart-tabs {
  display: flex;
  margin-bottom: 5px;
}

.chart-tabs button {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: none;
  padding: 3px 8px;
  border-radius: 4px 4px 0 0;
  cursor: pointer;
  font-size: 10px;
  margin-right: 2px;
}

.chart-tabs button.active {
  background: rgba(255, 255, 255, 0.2);
  font-weight: bold;
}

.chart-container {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 0 4px 4px 4px;
  padding: 5px;
}

.chart-container canvas {
  width: 100%;
  height: auto;
}

/* 报警记录 */
.alerts-section {
  margin-bottom: 15px;
}

.alerts-section h4 {
  margin: 0 0 10px 0;
  font-size: 12px;
  color: #ccc;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.alerts-container {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
  padding: 5px;
  max-height: 100px;
  overflow-y: auto;
  margin-bottom: 5px;
}

.no-alerts {
  color: #888;
  text-align: center;
  padding: 10px;
}

.alert-item {
  background: rgba(255, 165, 0, 0.2);
  padding: 3px 5px;
  border-radius: 3px;
  margin-bottom: 3px;
  font-size: 10px;
  display: flex;
  justify-content: space-between;
}

.alert-timestamp {
  color: #ccc;
  margin-right: 5px;
}

.alert-message {
  color: #ffcc00;
  font-weight: bold;
}

.clear-btn {
  background: #f44336;
  color: white;
  border: none;
  padding: 3px 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 10px;
}

.clear-btn:hover {
  background: #da190b;
}

/* WebGL信息 */
.webgl-section {
  margin-bottom: 15px;
}

.webgl-section h4 {
  margin: 0 0 10px 0;
  font-size: 12px;
  color: #ccc;
}

.webgl-info {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
  padding: 5px;
  max-height: 100px;
  overflow-y: auto;
}

.info-item {
  display: flex;
  justify-content: space-between;
  padding: 3px 0;
  font-size: 10px;
}

.info-item label {
  color: #ccc;
}

.info-item span {
  color: white;
  font-weight: bold;
}

/* 性能阈值设置 */
.thresholds-section {
  margin-bottom: 10px;
}

.thresholds-section h4 {
  margin: 0 0 10px 0;
  font-size: 12px;
  color: #ccc;
}

.thresholds-grid {
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
  padding: 5px;
}

.threshold-item {
  margin-bottom: 5px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10px;
}

.threshold-item:last-child {
  margin-bottom: 0;
}

.threshold-item label {
  color: #ccc;
}

.threshold-item input {
  width: 50px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid #333;
  color: white;
  border-radius: 3px;
  padding: 2px 4px;
  font-size: 10px;
}

/* 滚动条样式 */
.monitor-content::-webkit-scrollbar {
  width: 6px;
}

.monitor-content::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}

.monitor-content::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 3px;
}

.monitor-content::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.5);
}
</style>