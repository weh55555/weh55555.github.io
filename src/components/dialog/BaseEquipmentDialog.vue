<template>
  <el-dialog
    :title="dialogTitle"
    :visible="modelValue"
    width="500px"
    @close="handleClose"
    @confirm="handleConfirm"
    :close-on-click-modal="false"
  >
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
      <slot name="additional-fields"></slot>
    </el-form>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleConfirm">确定</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, watch, defineProps, defineEmits, useSlots } from 'vue';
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
      equipmentType: ''
    })
  },
  dialogTitle: {
    type: String,
    default: '设备详情'
  }
});

// Emits
const emit = defineEmits(['update:modelValue', 'confirm']);

// 表单引用
const formRef = ref(null);

// 表单数据
const formData = reactive({
  equipmentId: '',
  equipmentName: '',
  equipmentType: ''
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
  if (newValue) {
    // 复制传入的数据到表单
    Object.assign(formData, props.equipmentData);
    // 重置表单验证
    if (formRef.value) {
      formRef.value.resetFields();
    }
  }
});

// 处理对话框关闭
const handleClose = () => {
  emit('update:modelValue', false);
};

// 处理对话框确认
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

<style scoped>
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>