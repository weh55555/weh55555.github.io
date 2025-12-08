<template>
  <!-- 直接使用el-dialog组件 -->
  <el-dialog title="输送线详情" v-model="visible" width="500px" @close="handleClose" @confirm="handleConfirm">
    <el-form ref="formRef" :model="formData" :rules="rules">
      <el-form-item label="设备编号" prop="equipmentId">
        <el-input v-model="formData.equipmentId" placeholder="请输入设备编号" />
      </el-form-item>
      <el-form-item label="设备名称" prop="equipmentName">
        <el-input v-model="formData.equipmentName" placeholder="请输入设备名称" />
      </el-form-item>
      <el-form-item label="设备类型">
        <el-input v-model="formData.equipmentType" disabled />
      </el-form-item>
      <el-divider content-position="left">设备属性</el-divider>
      <el-form-item label="输送线长度" prop="conveyorLength">
        <el-slider v-model="formData.conveyorLength" :min="4" :max="24" :step="1" show-input size="small" />
      </el-form-item>
      <el-form-item label="输送线宽度" prop="conveyorWidth">
        <el-slider v-model="formData.conveyorWidth" :min="2" :max="8" :step="1" show-input size="small" />
      </el-form-item>
      <el-form-item label="输送线高度" prop="conveyorHeight">
        <el-slider v-model="formData.conveyorHeight" :min="2" :max="8" :step="1" show-input size="small" />
      </el-form-item>
      <el-form-item label="输送线角度" prop="conveyorAngle">
        <el-slider v-model="formData.conveyorAngle" :min="0" :max="360" :step="1" show-input size="small" />
      </el-form-item>
      <el-form-item label="滚筒半径" prop="drumRadius">
        <el-slider v-model="formData.drumRadius" :min="0.2" :max="0.5" :step="0.02" show-input size="small" />
      </el-form-item>
      <el-form-item label="滚筒速度" prop="drumSpeed">
        <el-slider v-model="formData.drumSpeed" :min="0" :max="10" :step="0.5" show-input size="small" />
      </el-form-item>
      <el-form-item label="显示支架">
        <el-switch v-model="formData.isShowBrackets" />
      </el-form-item>
    </el-form>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, defineProps, defineEmits, computed } from 'vue';
import { ElMessage } from 'element-plus';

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
      equipmentType: 'rollerConveyor',
      conveyorLength: 8,
      conveyorWidth: 4,
      conveyorHeight: 4,
      conveyorAngle: 0,
      drumRadius: 0.3,
      drumSpeed: 1,
      isShowBrackets: true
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

// 表单数据
const formData = reactive({
  equipmentId: '',
  equipmentName: '',
  equipmentType: '',
  conveyorLength: 8,
  conveyorWidth: 4,
  conveyorHeight: 4,
  conveyorAngle: 0,
  drumRadius: 0.3,
  drumSpeed: 1,
  isShowBrackets: true
});

// 表单规则
const rules = {
  equipmentId: [
    { required: true, message: '请输入设备编号', trigger: 'blur' },
    { pattern: /^\d+$/, message: '设备编号只能是数字', trigger: 'blur' }
  ],
  equipmentName: [
    { required: true, message: '请输入设备名称', trigger: 'blur' }
  ]
};

// 监听modelValue变化，当对话框打开时加载数据
watch(() => props.modelValue, (newValue) => {
  console.log('ConveyorDialog: modelValue变化为:', newValue);
  if (newValue) {
    // 复制传入的数据到表单
    Object.assign(formData, props.equipmentData);
    console.log('ConveyorDialog: 加载表单数据:', formData);
    // 重置表单验证
    if (formRef.value) {
      formRef.value.resetFields();
    }
  }
});

// 监听equipmentData变化，同步输送线特有的属性
watch(() => props.equipmentData, (newData) => {
  if (newData && props.modelValue) {
    console.log('ConveyorDialog: equipmentData变化:', newData);
    Object.assign(formData, newData);
  }
}, { deep: true });

// 处理对话框关闭
const handleClose = () => {
  console.log('ConveyorDialog: 处理关闭');
  emit('update:modelValue', false);
};

// 处理确认事件
const handleConfirm = async () => {
  console.log('ConveyorDialog: 处理确认');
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