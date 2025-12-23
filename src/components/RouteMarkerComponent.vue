<template>
  <div class="route-marker-controls">
    <h3>路线标注控制</h3>
    <div class="route-list">
      <h4>路线列表</h4>
      <div class="route-items">
        <div v-if="savedRoutes.length > 0">
          <div v-for="(route, index) in savedRoutes" :key="index" class="route-item"
            :class="{ active: currentRouteIndex === index }">
            <div class="route-info">
              <span class="route-name">{{ route.name }}</span>
              <span class="route-length">{{ route.length.toFixed(2) }}单位</span>
            </div>
            <div class="route-actions">
              <el-color-picker v-model="route.color" @change="updateRouteColor(index, route.color)" size="small"
                title="修改路线颜色" />
              <button @click="selectRoute(index)" class="select-btn" v-if="currentRouteIndex !== index" title="编辑此路线">
                选择
              </button>
              <button @click="deleteRoute(index)" class="delete-btn" title="删除此路线">
                删除
              </button>
            </div>
          </div>
        </div>
        <div class="empty-records" v-else>暂无路线</div>


      </div>
    </div>
    <button v-if="!isRouteMarking" @click="startRouteMarking" class="control-btn start-btn">
      开始路线标注
    </button>
    <div v-if="isRouteMarking" class="marking-controls">
      <button @click="createNewRoute" class="control-btn create-btn">
        新建路线
      </button>
      <button @click="undoLastPoint" class="control-btn undo-btn" :disabled="routePoints.length === 0">
        撤销上一点
      </button>
      <button @click="clearRoute" class="control-btn clear-btn">
        清除路线
      </button>
      <button @click="finishRoute" class="control-btn save-btn ">
        完成路线
      </button>
      <button @click="saveAllRoute" class="control-btn finish-btn ">
        保存所有路线
      </button>
      <button @click="cancelRouteMarking" class="control-btn cancel-btn">
        退出标注
      </button>
    </div>
    <div class="route-info" v-if="routePoints.length > 0">
      <div>已标注点: {{ routePoints.length }}</div>
      <div>路线长度: {{ routeLength.toFixed(2) }} 单位</div>
    </div>

    <!-- 路线名称输入对话框 -->
    <el-dialog v-model="dialogVisible" title="保存路线" width="30%">
      <el-form>
        <el-form-item label="路线名称">
          <el-input v-model="routeName" placeholder="请输入路线名称" />
        </el-form-item>
        <el-form-item label="路线颜色">
          <el-color-picker color-format="hex" v-model="routeColor" :predefine="predefineColors" size="small"
            title="选择路线颜色" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="saveRoute">保存</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, markRaw } from 'vue';
import { ElMessage, ElMessageBox, ElDialog, ElForm, ElFormItem, ElInput, ElColorPicker, ElButton } from 'element-plus';
import RouteMarker from '@/three/RouteMarker';

// 定义组件属性
const props = defineProps({
  allRoute: {
    type: Array,
    required: true
  },
  scene: {
    type: Object,
    required: true
  },
  camera: {
    type: Object,
    required: true
  },
  renderer: {
    type: Object,
    required: true
  },
  isRouteMarking: {
    type: Boolean,
    default: false
  },
  currentEquipment: {
    type: Object,
    default: null
  }
});

// 创建局部非响应式引用
const scene = markRaw(props.scene);
const camera = markRaw(props.camera);
const renderer = markRaw(props.renderer);
const currentEquipment = markRaw(props.currentEquipment);

// 定义事件
const emit = defineEmits(['route-finished', 'update:isRouteMarking', 'update:allRoute']);

// 状态变量
// const isRouteMarking = ref(false);
const routePoints = ref([]);
const routeLength = ref(0);
let routeMarker = null;

// 多条路线相关变量
const savedRoutes = ref([]);

// 保存所有路线到父组件
  const saveAllRoute = () => {
    // 创建深拷贝避免引用修改
    const routesCopy = savedRoutes.value.map(route => ({
      ...route,
      points: route.points.map(point => ({
        x: parseFloat(point.x.toFixed(2)),
        y: parseFloat(point.y.toFixed(2)),
        z: parseFloat(point.z.toFixed(2))
      })),
      length: parseFloat(route.length.toFixed(2))
    }));
    emit('update:allRoute', routesCopy);
    ElMessage.success('所有路线已成功保存');
  };
const currentRouteIndex = ref(-1);
const dialogVisible = ref(false);
const routeName = ref('');
const routeColor = ref('#00ffff'); // 默认路线颜色

// 预定义颜色数组
const predefineColors = [
  '#ff4500',
  '#ff8c00',
  '#ffd700',
  '#90ee90',
  '#00ced1',
  '#1e90ff',
  '#c71585',
  'rgba(255, 69, 0, 0.68)',
  'rgb(255, 120, 0)',
  'hsv(51, 100, 98)',
  'hsva(120, 40, 94, 0.5)',
  'hsl(181, 100%, 37%)',
  'hsla(209, 100%, 56%, 0.73)',
  '#c7158577'
];

// 撤销上一个标记点
const undoLastPoint = () => {
  routeMarker.undoLastPoint();
};

// 初始化RouteMarker
onMounted(() => {
  // 使用局部非响应式引用创建RouteMarker实例
  // 将场景中的所有对象作为可拖拽对象传递
  routeMarker = new RouteMarker(scene, camera, renderer, scene.children, currentEquipment);
  routeMarker = markRaw(routeMarker);

  // 初始化savedRoutes为父组件传递的allRoute，创建深拷贝避免引用修改
  savedRoutes.value = props.allRoute.map(route => ({
    ...route,
    points: route.points.map(point => ({
      x: parseFloat(point.x.toFixed(2)),
      y: parseFloat(point.y.toFixed(2)),
      z: parseFloat(point.z.toFixed(2))
    })),
    length: parseFloat(route.length.toFixed(2))
  }));

  // 监听路线点变化
  routeMarker.on('point-added', (point) => {
    // 将Three.js的Vector3对象转换为普通JavaScript对象，避免响应式系统冲突
    const pointData = { 
      x: parseFloat(point.x.toFixed(2)), 
      y: parseFloat(point.y.toFixed(2)), 
      z: parseFloat(point.z.toFixed(2)) 
    };
    routePoints.value.push(pointData);
    calculateRouteLength();
    ElMessage.success(`添加了路线点: (${point.x.toFixed(2)}, ${point.y.toFixed(2)}, ${point.z.toFixed(2)})`);
  });

  // 监听路线点移除事件
  routeMarker.on('point-removed', () => {
    routePoints.value.pop();
    calculateRouteLength();
  });

  // 监听路线完成事件
  routeMarker.on('route-finished', (routeData) => {
    // 直接处理路线完成的逻辑
    if (routeData && routeData.points.length > 1) {
      // 打开对话框让用户输入路线名称
      routeColor.value = routeData.color;
      dialogVisible.value = true;
    }
  });
});

// 清理资源
onUnmounted(() => {
  if (routeMarker) {
    routeMarker.destroy();
    routeMarker = null;
  }
});

// 开始路线标注
const startRouteMarking = () => {
  // createNewRoute();
  routeMarker.toggleRouteMarking();
  // 使用emit通知父组件修改isRouteMarking
  emit('update:isRouteMarking', true);
  // 如果savedRoutes不为空，需要将如果savedRoutes的值更新至至routeMarker
  if (savedRoutes.value.length > 0) {
    routeMarker.updateAllRoutes(savedRoutes.value);
  }
  ElMessage.info('开始路线标注，点击输送线添加标注点');
};

// 新建路线
const createNewRoute = () => {
  // 保存当前路线（如果有）
  if (routePoints.value.length > 1) {
    // 如果没有手动完成路线
    ElMessage.warning('存在未完成的路线，请先完成或清除路线');
    return;
  }

  // 开始新路线
  routeMarker.startNewRoute();
  routePoints.value = [];
  routeLength.value = 0;
  currentRouteIndex.value = -1;
};

// 清除路线
const clearRoute = () => {
  routeMarker.clearRoute();
  routePoints.value = [];
  routeLength.value = 0;
  ElMessage.info('路线已清除');
};

// 完成路线
const finishRoute = () => {
  const routeData = routeMarker.finishRoute();
  if (routeData && routeData.points.length > 1) {
    // 使用返回的路线数据中的颜色
    routeColor.value = routeData.color;
    dialogVisible.value = true;
  } else {
    ElMessage.warning('路线点不足，无法完成标注');
  }
};

// 保存路线
const saveRoute = async () => {
  if (!routeName.value.trim()) {
    ElMessage.warning('请输入路线名称');
    return;
  }

  const newRouteName = routeName.value.trim();

  // 检查路线名称是否已存在（排除当前编辑的路线）
  const existingRouteIndex = savedRoutes.value.findIndex((route, index) =>
    route.name === newRouteName && index !== currentRouteIndex.value
  );

  if (existingRouteIndex !== -1) {
    // 路线名称已存在，提示用户重命名
    try {
      const result = await ElMessageBox.prompt(
        `路线名称 "${newRouteName}" 已存在，请输入新的路线名称：`,
        '路线名称重复',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          inputValue: newRouteName,
          inputValidator: (value) => {
            if (!value || !value.trim()) {
              return '路线名称不能为空';
            }
            if (value.trim() === newRouteName) {
              return '请输入不同的路线名称';
            }
            if (savedRoutes.value.some(route => route.name === value.trim())) {
              return '该路线名称已存在，请重新输入';
            }
            return true;
          }
        }
      );

      // 用户输入了新的路线名称
      routeName.value = result.value.trim();
      // 递归调用saveRoute继续保存
      await saveRoute();
      return;

    } catch (error) {
      // 用户点击了取消
      ElMessage.info('已取消保存操作');
      return;
    }
  }

  // 获取当前路线数据
  const routeData = {
    name: routeName.value.trim(),
    points: [...routePoints.value],
    length: routeLength.value,
    color: routeColor.value // 直接使用对话框中选择的颜色值
  };

  // 保存路线
  if (currentRouteIndex.value >= 0) {
    // 更新现有路线
    savedRoutes.value[currentRouteIndex.value] = routeData;
    // 更新Three.js场景中的路线数据
    routeMarker.saveCurrentRoute(routeData.name, routeData.color);
  } else {
    // 保存新路线
    savedRoutes.value.push(routeData);
    routeMarker.saveCurrentRoute(routeData.name, routeData.color);
    currentRouteIndex.value = savedRoutes.value.length - 1;
  }

  // 清空当前路线点和重置长度
  routePoints.value = [];
  routeLength.value = 0;

  // 关闭对话框
  dialogVisible.value = false;
  routeName.value = '';
  ElMessage.success(`路线 "${routeData.name}" 已保存`);
};

// 选择路线
const selectRoute = async (index) => {
  // 如果当前有未完成的路线，提示用户保存
  if (routePoints.value.length > 1 && currentRouteIndex.value === -1) {
    try {
      await ElMessageBox.confirm(
        '当前有未保存的路线，确定要切换吗？',
        '切换路线确认',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      );
      await switchRoute(index);
    } catch (error) {
      // 用户点击了取消
      ElMessage.info('已取消切换操作');
    }
  } else {
    await switchRoute(index);
  }
};

// 切换路线
const switchRoute = async (index) => {
  // 保存当前路线（如果有未完成的）
  if (routePoints.value.length > 1 && currentRouteIndex.value === -1) {
    routeMarker.finishRoute();
  }

  // 切换到选中的路线
  const route = savedRoutes.value[index];
  currentRouteIndex.value = index;
  routePoints.value = [...route.points];
  routeLength.value = route.length;
  routeMarker.loadRoute(index);

  ElMessage.info(`已切换到路线: ${route.name}`);
};

// 更新路线颜色
const updateRouteColor = (index, color) => {
  // 更新路线颜色
  savedRoutes.value[index].color = color;
  routeMarker.updateRouteColor(index, color);
  ElMessage.success('路线颜色已更新');
};

// 删除路线
const deleteRoute = async (index) => {
  const route = savedRoutes.value[index];

  try {
    // 使用Element UI的确认对话框
    await ElMessageBox.confirm(
      `确定要删除路线 "${route.name}" 吗？`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
        customClass: 'delete-confirm-dialog'
      }
    );

    // 调用RouteMarker的删除方法
    const success = routeMarker.deleteRoute(index);

    if (success) {
      // 从本地保存的路线列表中删除
      savedRoutes.value.splice(index, 1);

      // 如果删除的是当前选中的路线，重置当前路线索引
      if (currentRouteIndex.value === index) {
        currentRouteIndex.value = -1;
        routePoints.value = [];
        routeLength.value = 0;
      } else if (currentRouteIndex.value > index) {
        // 如果删除的路线在当前选中路线之前，调整当前路线索引
        currentRouteIndex.value--;
      }
    }
  } catch (error) {
    // 用户点击了取消
    ElMessage.info('已取消删除操作');
  }
};

// 取消路线标注
const cancelRouteMarking = () => {
  // 对比savedRoutes和props.allRoute是否一致
  let hasUnsavedChanges = false;
  
  // 检查路线数量是否一致
  if (savedRoutes.value.length !== props.allRoute.length) {
    hasUnsavedChanges = true;
  } else {
    // 检查每条路线是否一致
    for (let i = 0; i < savedRoutes.value.length; i++) {
      const savedRoute = savedRoutes.value[i];
      const allRoute = props.allRoute[i];
      
      // 检查基本属性是否一致
      if (savedRoute.name !== allRoute.name || savedRoute.color !== allRoute.color || savedRoute.length !== allRoute.length) {
        hasUnsavedChanges = true;
        break;
      }
      
      // 检查路线点数量是否一致
      if (savedRoute.points.length !== allRoute.points.length) {
        hasUnsavedChanges = true;
        break;
      }
      
      // 检查每个路线点是否一致
      for (let j = 0; j < savedRoute.points.length; j++) {
        const savedPoint = savedRoute.points[j];
        const allPoint = allRoute.points[j];
        
        if (savedPoint.x !== allPoint.x || savedPoint.y !== allPoint.y || savedPoint.z !== allPoint.z) {
          hasUnsavedChanges = true;
          break;
        }
      }
      
      if (hasUnsavedChanges) break;
    }
  }
  
  if (hasUnsavedChanges) {
    ElMessageBox.confirm(
      '当前有未保存的路线，确定要退出吗？',
      '退出确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    ).then(() => {
      routeMarker.toggleRouteMarking();
      routePoints.value = [];
      routeLength.value = 0;
      // 使用emit通知父组件修改isRouteMarking
      emit('update:isRouteMarking', false);
      ElMessage.info('已退出路线标注');
    }).catch(() => {
      ElMessage.info('已取消退出操作');
    });
  } else {
    routeMarker.toggleRouteMarking();
    routePoints.value = [];
    routeLength.value = 0;
    // 使用emit通知父组件修改isRouteMarking
    emit('update:isRouteMarking', false);
    ElMessage.info('已退出路线标注');
  }
};

// 计算路线长度
const calculateRouteLength = () => {
  if (routePoints.value.length < 2) {
    routeLength.value = 0;
    return;
  }

  let length = 0;
  for (let i = 1; i < routePoints.value.length; i++) {
    const prev = routePoints.value[i - 1];
    const curr = routePoints.value[i];
    length += Math.sqrt(
      Math.pow(curr.x - prev.x, 2) +
      Math.pow(curr.y - prev.y, 2) +
      Math.pow(curr.z - prev.z, 2)
    );
  }
  routeLength.value = parseFloat(length.toFixed(2));
};

// 监听props.isRouteMarking的变化，更新routeMarker的状态
watch(() => props.isRouteMarking, (newValue) => {
  if (routeMarker) {
    if (newValue && !routeMarker.isRouteMarking) {
      routeMarker.toggleRouteMarking();
    } else if (!newValue && routeMarker.isRouteMarking) {
      routeMarker.toggleRouteMarking();
    }
  }
});

// 监听currentEquipment的变化，更新routeMarker中的currentEquipment属性
watch(() => props.currentEquipment, (newValue) => {
  if (routeMarker) {
    // 仅当newValue存在时才使用markRaw，否则直接赋值null
    routeMarker.currentEquipment = newValue ? markRaw(newValue) : null;
  }
});
</script>

<style scoped>
.route-marker-controls {
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(255, 255, 255, 0.9);
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  z-index: 10;
  min-width: 250px;
  max-width: 400px;
  max-height: 90vh;
  overflow-y: auto;
}

.route-marker-controls h3 {
  margin: 0 0 15px 0;
  color: #333;
  font-size: 18px;
  text-align: center;
}

.route-list {
  margin-bottom: 15px;
  padding-bottom: 15px;
}

.route-list h4 {
  margin: 0 0 10px 0;
  color: #606266;
  font-size: 14px;
}

.route-items {
  max-height: 150px;
  overflow-y: auto;
}

.route-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 6px;
  background: #f5f7fa;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
}

.route-item:hover {
  background: #e6f7ff;
}

.route-item.active {
  background: #bae7ff;
  border-left: 4px solid #1890ff;
}

.route-info {
  flex: 1;
}

.route-name {
  display: inline-block;
  font-weight: bold;
  color: #333;
  margin-right: 10px;
}

.route-length {
  font-size: 12px;
  color: #666;
  display: inline-block;
}

.route-actions {
  display: flex;
  align-items: center;
  gap: 5px;
}

.empty-records {
    padding: 4px 8px;
    text-align: center;
    color: #909399;
    font-size: 14px;
    background: #fafafa;
    border-radius: 6px;
    border: 1px dashed #e0e0e0;
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
}

.color-picker {
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  padding: 0;
}

.select-btn {
  padding: 2px 6px;
  background: #1890ff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: background 0.3s;
}

.select-btn:hover {
  background: #40a9ff;
}

.delete-btn {
  padding: 2px 6px;
  background: #ff4d4f;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  transition: background 0.3s;
}

.delete-btn:hover {
  background: #ff7875;
}

.control-btn {
  display: block;
  width: 100%;
  padding: 8px;
  background: #2196F3;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
  transition: background 0.3s;
  margin-top: 8px;
}

.control-btn:hover {
  background: #0b7dda;
}

.marking-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.add-btn {
  background-color: #4CAF50;
  color: white;
}

.add-btn:hover {
  background-color: #388e3c;
}

.clear-btn {
  background-color: #f57c00;
  color: white;
}

.clear-btn:hover {
  background-color: #f57c00;
}

.finish-btn {
  background-color: #4CAF50;
  color: white;
}

.finish-btn:hover {
  background-color: #388e3c;
}

.cancel-btn {
  background-color: #ff4d4f;
  color: white;
}

.cancel-btn:hover {
  background-color: #ff7875;
}

.create-btn,
.save-btn {
  background-color: #2196f3;
  color: white;
}

.create-btn:hover,
.save-btn:hover {
  background-color: #0b7dda;
}

.undo-btn {
  background-color: #909399;
  color: white;
}

.undo-btn:hover {
  background-color: #73767a;
}

.undo-btn:disabled {
  background-color: #c0c4cc;
  cursor: not-allowed;
}

.new-route-btn {
  background-color: #1890ff;
  color: white;
}

.new-route-btn:hover {
  background-color: #40a9ff;
}

.route-info {
  font-size: 12px;
  color: #606266;
}
</style>
