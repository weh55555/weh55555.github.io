<template>
  <!-- 直接使用el-dialog组件 -->
  <el-dialog title="容器详情" v-model="visible" width="500px" @close="handleClose" @confirm="handleConfirm" :close-on-click-modal="false">
    <el-form ref="formRef">
      <el-form-item label="巷道编号">
        <el-select v-model="cotainer.aisleNo" placeholder="请选择巷道编号">
          <el-option v-for="key in shelfKeys" :key="key" :label="key" :value="key" />
        </el-select>
      </el-form-item>
      <el-form-item label="工位类型">
        <el-select v-model="cotainer.stationType" placeholder="请选中工位类型">
          <el-option label="取料位" value="pickUp" />
          <el-option label="放料位" value="disCharge" />
          <el-option label="入库口" value="entryPort" />
          <el-option label="出库口" value="OuterPort" />
          <el-option label="异常口" value="faultPort" />
        </el-select>
      </el-form-item>

      <div style="display: flex; gap: 10px;">
        <el-form-item label="x轴坐标" style="flex: 1;">
          <el-input v-model="cotainer.x" />
        </el-form-item>
        <el-form-item label="y轴坐标" style="flex: 1;">
          <el-input v-model="cotainer.y" />
        </el-form-item>
        <el-form-item label="z轴坐标" style="flex: 1;">
          <el-input v-model="cotainer.z" />
        </el-form-item>
      </div>


    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="caculateStoragePositions">
          计算坐标
        </el-button>
        <el-button type="primary" @click="confrimShelfDetailDialogForm">绑定</el-button>
        <el-button type="primary" @click="handleConfirm">
          确定
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, defineProps, defineEmits, computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { getAllShelfKeys, getShelfById } from '@/three/manger/shelfManager';

const cotainer = reactive({
  aisleNo: '',
  stationType: '',
  x: null,
  y: null,
  z: null
});

// 存储货架键列表
const shelfKeys = ref([]);

// 更新货架键列表的函数
function updateShelfKeys() {
  shelfKeys.value = getAllShelfKeys();

  // 如果没有选择巷道号且有可用巷道，则自动选择第一个
  if (!cotainer.aisleNo && shelfKeys.value.length > 0) {
    cotainer.aisleNo = shelfKeys.value[0];
  }
}

// Props
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  equipmentData: {
    type: Object,
    default: () => ({

    })
  }
});

// Emits
const emit = defineEmits(['update:modelValue', 'confirm']);

// 对话框可见性计算属性，用于调试
const visible = computed({
  get() {
    return props.modelValue;
  },
  set(value) {
    emit('update:modelValue', value);
  }
});

// 表单引用
const formRef = ref(null);

// 监听modelValue变化，当对话框打开时加载数据
watch(() => props.modelValue, (newValue) => {
  if (newValue) {
    // 对话框打开时更新货架键列表
    updateShelfKeys();
  }
});

// 组件挂载时获取初始货架键列表
onMounted(() => {
  updateShelfKeys();
});

// 计算容器位置
function caculateStoragePositions() {
  // 实例化
  const container = props.equipmentData.group.__equipmentInstance;
  const position = container.calculateWorldPosition();
  // 更新表单数据

  // 将计算出的位置值赋值给cotainer对象
  cotainer.x = position.x.toFixed(2);
  cotainer.y = position.y.toFixed(2);
  cotainer.z = position.z.toFixed(2);

  console.log(cotainer);
}


// 绑定
function confrimShelfDetailDialogForm() {
  if (!cotainer.aisleNo) {
    console.warn('请先选择巷道编号');
    return;
  }

  const shelf = getShelfById(cotainer.aisleNo);
  let position = null;

  if (cotainer.stationType == "pickUp") {
    shelf.group.__equipmentInstance.pickUpPosition = {
      x: cotainer.x,
      y: cotainer.y,
      z: cotainer.z,
    };
    position = "取料位";
  }

  if (cotainer.stationType == "disCharge") {
    shelf.group.__equipmentInstance.disChargePosition = {
      x: cotainer.x,
      y: cotainer.y,
      z: cotainer.z,
    };
    position = "放料位";
  }

  ElMessage({
    message: `${cotainer.aisleNo}号巷道的${position}绑定成功`,
    type: 'success',
    plain: true,
  })

}

// 处理对话框关闭
const handleClose = () => {
  emit('update:modelValue', false);
};

// 处理确认事件
const handleConfirm = async () => {
  // 在确认前确保数据完整
  if (cotainer.aisleNo) {
    // 可以在这里执行最终的数据保存或同步
    console.log('确认容器数据:', cotainer);

    // 通知父组件
    emit('confirm', { ...cotainer });
  }

  visible.value = false;
};
</script>