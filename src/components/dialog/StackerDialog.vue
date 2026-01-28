<template>
  <!-- 直接使用el-dialog组件，简化对话框实现 -->
  <el-dialog title="堆垛机详情" v-model="visible" width="500px" @close="handleClose" @confirm="handleConfirm" :close-on-click-modal="false">
    <el-form ref="formRef" :model="formData" :rules="rules" label-width="80px">
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="设备类型">
            <el-input v-model="formData.equipmentType" disabled />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="巷道编号">
            <el-select v-model="formData.aisleNo" placeholder="请选择巷道编号">
              <el-option v-for="key in shelfKeys" :key="key" :label="key" :value="key" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="设备编号" prop="equipmentId">
            <el-input v-model="formData.equipmentId" placeholder="请输入设备编号" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="设备名称" prop="equipmentName">
            <el-input v-model="formData.equipmentName" placeholder="请输入设备名称" />
          </el-form-item>
        </el-col>
      </el-row>
      <!-- 故障描述 -->
      <el-row>
        <el-col :span="24">
          <el-form-item label="故障描述">
            <el-input 
              v-model="formData.faultDescriptions" 
              placeholder="无故障" 
              disabled 
              type="textarea" 
              rows="3"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="confrimShelfDetailDialogForm">绑定</el-button>
        <el-button type="primary" @click="handleConfirm">
          确定
        </el-button>
      </div>
    </template>

  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, defineProps, defineEmits, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { getAllShelfKeys, getShelfById } from '@/three/manger/shelfManager';
import { getDeviceById } from '@/three/manger/equipmentManager';

// 存储货架键列表
const shelfKeys = ref([]);

// Props
const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  equipmentData: {
    type: Object,
    default: () => ({
      equipmentId: '',
      equipmentName: '',
      equipmentType: 'liftingStacker',
      stackerHeight: 10,
      railLength: 15,
      platformLength: 5,
      platformWidth: 0.1,
      forkExtensionLength: 0,
      stackerAngle: 0
    })
  }
});

// Emits
const emit = defineEmits(['update:modelValue', 'confirm']);

// 对话框可见性计算属性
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

// 表单数据
const formData = reactive({
  aisleNo: '',
  equipmentId: '',
  equipmentName: '',
  equipmentType: '',
  faultDescriptions: '', // 添加故障描述字段
  stackerHeight: 10,
  railLength: 15,
  platformLength: 5,
  platformWidth: 0.1,
  forkExtensionLength: 0,
  stackerAngle: 0
});

// 表单规则
const rules = {
  // equipmentId: [
  //   { required: true, message: '请输入设备编号', trigger: 'blur' },
  //   { pattern: /^\d+$/, message: '设备编号只能是数字', trigger: 'blur' }
  // ],
  // equipmentName: [
  //   { required: true, message: '请输入设备名称', trigger: 'blur' }
  // ]
};

// 监听modelValue变化，当对话框打开时加载数据
watch(() => props.modelValue, (newValue) => {
  if (newValue) {
    // 复制传入的数据到表单
    Object.assign(formData, props.equipmentData);
    
    // 从设备实例中获取最新的故障描述
    const equipmentId = formData.equipmentId;
    if (equipmentId) {
      const device = getDeviceById(equipmentId);
      if (device && device.faultDescriptions) {
        formData.faultDescriptions = device.faultDescriptions;
      } else {
        // 如果设备不存在或没有故障描述，清空故障描述
        formData.faultDescriptions = '';
      }
    } else {
      // 如果没有设备ID，清空故障描述
      formData.faultDescriptions = '';
    }
    
    // 重置表单验证
    if (formRef.value) {
      formRef.value.resetFields();
    }
    // 对话框打开时更新货架键列表
    updateShelfKeys();
  }
});

// 监听equipmentData变化，同步堆垛机特有的属性
watch(() => props.equipmentData, (newData) => {
  if (newData && props.modelValue) {
    Object.assign(formData, newData);
    
    // 从设备实例中获取最新的故障描述
    const equipmentId = newData.equipmentId;
    if (equipmentId) {
      const device = getDeviceById(equipmentId);
      if (device && device.faultDescriptions) {
        formData.faultDescriptions = device.faultDescriptions;
      } else {
        // 如果设备不存在或没有故障描述，清空故障描述
        formData.faultDescriptions = '';
      }
    } else {
      // 如果没有设备ID，清空故障描述
      formData.faultDescriptions = '';
    }
  }
}, { deep: true });

// 更新货架键列表的函数
function updateShelfKeys() {
  shelfKeys.value = getAllShelfKeys();

  // 如果没有选择巷道号且有可用巷道，则自动选择第一个
  if (!formData.aisleNo && shelfKeys.value.length > 0) {
    formData.aisleNo = shelfKeys.value[0];
  }
}

function confrimShelfDetailDialogForm() {
  if (!formData.aisleNo) {
    ElMessage({
      message: `请先选择巷道编号`,
      type: 'warning',
      plain: true,
    })
    return;
  }

  if (!formData.equipmentId) {
    ElMessage({
      message: `请先输入设备编号`,
      type: 'warning',
      plain: true,
    })
    return;  
  }

  const shelf = getShelfById(formData.aisleNo);
  if (!shelf) {
    ElMessage({
      message: `未找到${formData.aisleNo}号货架`,
      type: 'warning',
      plain: true,
    })
    return;
  }

  shelf.group.__equipmentInstance.bindedEquipmentId = formData.equipmentId;

  ElMessage({
    message: `${formData.aisleNo}号巷道与${formData.equipmentId}设备绑定成功`,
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
  if (formRef.value) {
    try {
      await formRef.value.validate();
      // 提交表单数据
      emit('confirm', { ...formData });
      emit('update:modelValue', false);
    } catch (error) {
      // 表单验证失败
      ElMessage.error('请检查表单信息');
    }
  }
};

</script>