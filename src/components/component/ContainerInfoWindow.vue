<template>
  <div class="container-info-window">
    <div v-if="containerData" class="container-info-content">
      <div class="info-body">
        <div class="info-item">
          <label>库位编码:</label>
          <span>{{ containerData.locationId }}</span>
        </div>
        <div class="info-item">
          <label>容器编号:</label>
          <span>{{ containerData.containerId }}</span>
        </div>
        <div class="info-item">
          <label>产品代码:</label>
          <span>{{ containerData.sku }}</span>
        </div>
        <div class="info-item">
          <label>产品描述:</label>
          <span>{{ containerData.skuDescr }}</span>
        </div>
        <div class="info-item">
          <label>数量:</label>
          <span>{{ containerData.qty }}</span>
        </div>
        <div class="info-item">
          <label>批次属性01:</label>
          <span>{{ containerData.lotAtt01 }}</span>
        </div>
        <div class="info-item">
          <label>批次属性02:</label>
          <span>{{ containerData.lotAtt02 }}</span>
        </div>
        <div class="info-item">
          <label>批次属性03:</label>
          <span>{{ containerData.lotAtt013 }}</span>
        </div>
      </div>
    </div>
    <div v-else class="container-info-empty">
      <font-awesome-icon :icon="['fa-solid', 'fa-box-open']" />
      <p>未选择容器</p>
      <button class="action-btn" @click="closeWindow">关闭</button>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';

// 容器数据
const containerData = ref(null);

// 关闭窗口的回调
const emit = defineEmits(['close']);

// 接收容器数据
const props = defineProps({
  data: {
    type: Object,
    default: null
  }
});

// 监听数据变化
watch(() => props.data, (newData) => {
  if (newData) {
    containerData.value = newData;
  }
}, { immediate: true });
</script>

<style scoped>
.container-info-window {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
  border-radius: 8px;
  overflow: hidden;
}

.container-info-content {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.info-header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #e0e0e0;
}

.info-header font-awesome-icon {
  font-size: 20px;
  color: #4285f4;
  margin-right: 10px;
}

.info-header h3 {
  margin: 0;
  color: #333;
  font-size: 16px;
  font-weight: 600;
}

.info-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 15px;
  overflow-y: auto;
  padding-right: 5px;
}

/* 自定义滚动条样式 */
.info-body::-webkit-scrollbar {
  width: 6px;
}

.info-body::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.info-body::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.info-body::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #e0e0e0;
}

.info-item label {
  font-weight: 500;
  color: #555;
  font-size: 14px;
}

.info-item span {
  color: #333;
  font-size: 14px;
  font-family: 'Courier New', monospace;
}

.info-actions {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>