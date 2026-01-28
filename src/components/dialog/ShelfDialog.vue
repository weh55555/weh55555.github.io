<template>
  <el-dialog title="库位详情" v-model="visible" width="700px" @close="handleClose" @confirm="handleConfirm" :close-on-click-modal="false">
    <el-form ref="formRef">
      <el-form-item label="巷道编号" prop="aisleNo">
        <el-input v-model="shelfDetailDialogForm.aisleNo" placeholder="请输入巷道编号" />
      </el-form-item>
    </el-form>

    <el-form-item label="查询条件">
      <el-row :gutter="15">
        <el-col :span="3">
          <el-input v-model="shelfDetailDialogForm.searchContainerId" placeholder="容器编号" @input="filterTableData" />
        </el-col>
        <el-col :span="3">
          <el-input v-model="shelfDetailDialogForm.searchLevel" placeholder="层" @input="filterTableData" />
        </el-col>
        <el-col :span="3">
          <el-input v-model="shelfDetailDialogForm.searchColumn" placeholder="列" @input="filterTableData" />
        </el-col>
        <el-col :span="3">
          <el-input v-model="shelfDetailDialogForm.searchRow" placeholder="排" @input="filterTableData" />
        </el-col>
        <el-col :span="3">
          <el-input v-model="shelfDetailDialogForm.searchDepth" placeholder="深" @input="filterTableData" />
        </el-col>
        <el-col :span="4">
          <el-select v-model="shelfDetailDialogForm.searchStatus" placeholder="状态" @change="filterTableData">
            <el-option label="全部" value="" />
            <el-option label="空" value="empty" />
            <el-option label="有货" value="occupied" />
            <el-option label="满入" value="full-in" />
            <el-option label="空取" value="empty-out" />
          </el-select>
        </el-col>
        <el-col :span="2" style="text-align: right;">
          <el-button size="small" @click="resetSearch">重置</el-button>
        </el-col>
      </el-row>
    </el-form-item>
    <el-table :data="tableData" height="250" style="width: 100%" @row-click="onTableItemClick">
      <el-table-column prop="date" label="层" width="60" />
      <el-table-column prop="name" label="列" width="60" />
      <el-table-column prop="address" label="排" width="60" />
      <el-table-column prop="depth" label="深" width="60" />
      <el-table-column prop="containerId" label="容器编号" width="120" />
      <el-table-column prop="status" label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="getStatusType(row.status)" disable-transitions>{{ getStatusText(row.status)
            }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="side" label="侧别" width="80" />
      <el-table-column prop="worldPosition" label="世界坐标" width="200" />
      <el-table-column prop="position" label="相对坐标" width="200" />
    </el-table>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="caculateStoragePositions">
          重新计算坐标
        </el-button>
        <el-button type="primary" @click="confrimShelfDetailDialogForm">修改巷道编号</el-button>
        <el-button type="primary" @click="handleConfirm">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import * as THREE from "three";
import { ref, reactive, watch, defineProps, defineEmits, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { getShelfById, registerShelf, unregisterShelf } from '@/three/manger/shelfManager';
// 库位详情表格数据
const tableData = ref([])
// 原始库位数据，用于过滤
const originalTableData = ref([])
// 表单引用
const formRef = ref(null);
const shelfDetailDialogForm = reactive({
  visible: false,
  aisleNo: null,
  // 查询条件
  searchContainerId: '',
  searchLevel: '',
  searchColumn: '',
  searchRow: '',
  searchDepth: '',
  searchStatus: '',
})

// Props
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  equipmentData: {
    type: Object,
    default: () => ({
      aisleNo: '',
      equipmentType: 'singleDeepShelf',
    })
  }
});

// Emits
const emit = defineEmits(['update:modelValue', 'confirm']);

const visible = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emit('update:modelValue', value);
  }
});

let selectedMesh;

// 监听modelValue变化，当对话框打开时加载数据
watch(() => props.modelValue, (newValue) => {
  if (newValue) {
    // 复制传入的数据到表单
    Object.assign(shelfDetailDialogForm, props.equipmentData);

    // 获取并格式化库位数据
    if (props.equipmentData.storagePositions && props.equipmentData.storagePositions.length > 0) {
      const formattedData = props.equipmentData.storagePositions.map(pos => ({
        date: pos.level, // 层号
        name: pos.column, // 列号
        address: pos.row, // 排号
        depth: pos.depth, // 深度号
        position: `X: ${pos.x.toFixed(2)}, Y: ${pos.y.toFixed(2)}, Z: ${pos.z.toFixed(2)}`, // 坐标信息
        worldPosition: `X: ${pos.worldX.toFixed(2)}, Y: ${pos.worldY.toFixed(2)}, Z: ${pos.worldZ.toFixed(2)}`, // 世界坐标信息
        side: pos.side, // 侧别
        status: pos.status, // 状态
        containerId: pos.containerId // 容器编号
      }));
      // 保存原始数据和当前显示数据
      originalTableData.value = formattedData;
      tableData.value = [...formattedData];
      // 重置查询条件
      resetSearch();
    }
    shelfDetailDialogForm.visible = true;
  }
});

// 监听equipmentData变化，同步数据
watch(() => props.equipmentData, (newData) => {
  if (newData) {
    Object.assign(shelfDetailDialogForm, newData);
  }
}, { immediate: true, deep: true });

// 重置查询条件
function resetSearch() {
  shelfDetailDialogForm.searchContainerId = '';
  shelfDetailDialogForm.searchLevel = '';
  shelfDetailDialogForm.searchColumn = '';
  shelfDetailDialogForm.searchRow = '';
  shelfDetailDialogForm.searchDepth = '';
  shelfDetailDialogForm.searchStatus = '';
  tableData.value = [...originalTableData.value];
}

// 获取状态标签类型
function getStatusType(status) {
  // 空用蓝色(primary)，有货用success，满入和空取用红色(error)
  if (status === 'empty') return 'primary';
  if (status === 'occupied') return 'success';
  return 'error';
}

// 获取中文状态文本
function getStatusText(status) {
  const statusMap = {
    'empty': '空',
    'occupied': '有货',
    'full-in': '满入',
    'empty-out': '空取'
  };
  return statusMap[status] || status;
}

// 过滤表格数据
function filterTableData() {
  const { searchContainerId, searchLevel, searchColumn, searchRow, searchDepth, searchStatus } = shelfDetailDialogForm;

  // 从原始数据中过滤
  const filteredData = originalTableData.value.filter(item => {
    // 容器编号过滤 - 模糊查询
    if (searchContainerId && (!item.containerId || !item.containerId.toString().includes(searchContainerId.toString()))) {
      return false;
    }
    // 层过滤
    if (searchLevel && item.date.toString() !== searchLevel.toString()) {
      return false;
    }
    // 列过滤
    if (searchColumn && item.name.toString() !== searchColumn.toString()) {
      return false;
    }
    // 排过滤
    if (searchRow && item.address.toString() !== searchRow.toString()) {
      return false;
    }
    // 深度过滤
    if (searchDepth && item.depth.toString() !== searchDepth.toString()) {
      return false;
    }
    // 状态过滤
    if (searchStatus && item.status !== searchStatus) {
      return false;
    }
    return true;
  });

  tableData.value = filteredData;
}

// 表格行点击事件处理
function onTableItemClick(row) {
  // 关闭库位详情弹出框
  visible.value = false;

  // 高亮显示对应的库位
  highlightShelfPosition(row.date, row.name, row.address, row.depth);
  
  // 复制容器编号到剪贴板
  if (row.containerId) {
    navigator.clipboard.writeText(row.containerId.toString())
      .then(() => {
        ElMessage({
          message: '容器编号已复制到剪贴板',
          type: 'success',
          duration: 2000
        });
      })
      .catch(err => {
        console.error('复制失败:', err);
        ElMessage({
          message: '复制失败，请重试',
          type: 'error',
          duration: 2000
        });
      });
  }
}

// 清除高光效果显示
function clearSelection() {
  if (selectedMesh) {
    // 检查是否是高亮立方体
    if (selectedMesh.geometry && selectedMesh.material) {
      // 从父对象中移除高亮立方体
      if (selectedMesh.parent) {
        selectedMesh.parent.remove(selectedMesh);
      }
      // 释放资源
      selectedMesh.geometry.dispose();
      selectedMesh.material.dispose();
    } else {
      // 恢复原始材质
      selectedMesh._isSelected = false;
      selectedMesh.traverse((child) => {
        if (child.isMesh && child.userData.originalMaterial) {
          child.material = child.userData.originalMaterial;
          delete child.userData.originalMaterial;
        }
      });
    }
    selectedMesh = null;
  }
}

// 高亮显示特定库位
function highlightShelfPosition(level, column, row, depth) {
  // 清除之前的选中状态
  clearSelection();

  // 确保当前有选中的设备且是货架类型
  if (!props.equipmentData || !props.equipmentData.group) return;

  // 将传入的参数转换为数字类型以匹配userData中的数字值
  const targetLevel = parseInt(level);
  const targetColumn = parseInt(column);
  const targetRow = parseInt(row);
  const targetDepth = parseInt(depth);

  // 存储找到的匹配库位组
  let targetGroup = null;

  // 遍历货架组中的所有子元素，寻找匹配的库位组
  props.equipmentData.group.traverse((child) => {
    // 检查是否有userData属性
    if (child.userData.storagePositions) {
      console.log(child)
      // 比较层、列、排、深度信息是否匹配
      if (child.userData.storagePositions.level === targetLevel &&
        child.userData.storagePositions.column === targetColumn &&
        child.userData.storagePositions.row === targetRow &&
        child.userData.storagePositions.depth === targetDepth) {
        targetGroup = child;
        console.log(child)
      }
    }
  });

  // 如果找到目标库位组，添加绿色高亮效果
  if (targetGroup) {
    // 保存当前选中的组
    selectedMesh = targetGroup;
    targetGroup._isSelected = true;

    // 创建高亮材质 (绿色半透明)
    const highlightMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ff00,  // 绿色
      transparent: true,
      opacity: 0.6,
      wireframe: false
    });

    // 遍历组内所有网格并应用高亮材质
    targetGroup.traverse((mesh) => {
      if (mesh.isMesh) {
        // 保存原始材质
        if (!mesh.userData.originalMaterial) {
          mesh.userData.originalMaterial = mesh.material;
        }
        // 应用高亮材质
        mesh.material = highlightMaterial;
      }
    });
  } else {
    // 如果没有找到目标库位组，获取货架实例并创建高亮立方体
    const equipmentInstance = props.equipmentData.group.__equipmentInstance;
    if (!equipmentInstance) return;

    // 获取库位世界坐标
    const storagePosition = equipmentInstance.getStorageWorldPosition(targetLevel, targetColumn, targetRow, targetDepth);
    if (!storagePosition) {
      console.warn(`未找到对应的库位: 层${targetLevel}, 列${targetColumn}, 排${targetRow}, 深${targetDepth}`);
      return;
    }

    // 创建高亮立方体
    const highlightGeometry = new THREE.BoxGeometry(equipmentInstance.storageWidth, equipmentInstance.storageHeight, equipmentInstance.storageLength);
    const highlightMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ff00,  // 绿色
      transparent: true,
      opacity: 0.6,
      wireframe: false
    });
    const highlightCube = new THREE.Mesh(highlightGeometry, highlightMaterial);

    // 设置高亮立方体的位置
    highlightCube.position.set(storagePosition.worldX, storagePosition.worldY, storagePosition.worldZ);

    // 保存高亮立方体引用
    selectedMesh = highlightCube;

    // 将高亮立方体添加到场景
    props.equipmentData.group.add(highlightCube);
  }
}

// 重新计算坐标
function caculateStoragePositions() {
  const shelf = getShelfById(props.equipmentData.aisleNo);

  if (shelf) {
    // 实例化
    const equipmentInstance = shelf.group.__equipmentInstance;

    equipmentInstance.calculateWorldPositions();
    ElMessage({
      message: '重新计算坐标成功',
      type: 'success',
    })
  } else {
    ElMessage({
      message: '货架不存在,请先维护巷道编号',
      type: 'error',
    })
  }
  visible.value = false;
}

// 确定操作
function confrimShelfDetailDialogForm() {
  const input = String(shelfDetailDialogForm.aisleNo);
  const regex = /^\d+$/;
  if (!regex.test(input)) {
    ElMessage({
      message: '请在巷道号输入数字',
      type: 'error',
    })
    return;
  }
  // 检查是否已存在相同的巷道编号
  const existingShelf = getShelfById(input);
  if (existingShelf && existingShelf.aisleNo === input) {
    ElMessage({
      message: '巷道号已存在',
      type: 'error',
    })
    return;
  }

  // 创建新的货架数据对象，而不是直接修改props
  const updatedShelfData = { ...props.equipmentData, aisleNo: shelfDetailDialogForm.aisleNo };

  // 实例化
  const equipmentInstance = updatedShelfData.group.__equipmentInstance;

  // 如果已经有巷道号，则先卸载旧编号的货架
  if (props.equipmentData.aisleNo !== null && props.equipmentData.aisleNo !== '' && props.equipmentData.aisleNo !== shelfDetailDialogForm.aisleNo) {
    unregisterShelf(props.equipmentData.aisleNo);

    // 通过emit通知父组件更新数据
    emit('confirm', updatedShelfData);

    // 格式化并注册新编号的货架
    registerShelf(equipmentInstance);

    ElMessage({
      message: '巷道编号修改成功',
      type: 'success',
    })

    return;
  }

  if (props.equipmentData.aisleNo === null || props.equipmentData.aisleNo === '') {
    // 通过emit通知父组件更新数据
    emit('confirm', updatedShelfData);

    // 注册新编号的货架
    registerShelf(equipmentInstance);

    ElMessage({
      message: '巷道编号绑定成功',
      type: 'success',
    })

    return;
  }
}

// 处理对话框关闭
const handleClose = () => {
  emit('update:modelValue', false);
};

// 处理对话框确认
const handleConfirm = async () => {
  visible.value = false;
};


</script>

<style scoped>
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>