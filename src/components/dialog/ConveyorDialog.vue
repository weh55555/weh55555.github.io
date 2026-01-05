<template>
  <!-- 直接使用el-dialog组件 -->
  <el-dialog title="输送线详情" v-model="visible" width="500px" @close="handleClose" @confirm="handleConfirm" :close-on-click-modal="false">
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
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="confrimConveyDetailDialogForm">注册</el-button>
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
import { registerDevice } from '@/three/manger/equipmentManager';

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
    // 重置表单验证
    if (formRef.value) {
      formRef.value.resetFields();
    }
  }
});

// 监听equipmentData变化，同步输送线特有的属性
watch(() => props.equipmentData, (newData) => {
  if (newData && props.modelValue) {
    Object.assign(formData, newData);
  }
}, { deep: true });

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

function confrimConveyDetailDialogForm() {
  if (!formData.equipmentId) {
    ElMessage({
      message: `请先输入设备编号`,
      type: 'warning',
      plain: true,
    })
    return;  
  }

  if (!formData.equipmentName) {
    ElMessage({
      message: `请先输入设备名称`,
      type: 'warning',
      plain: true,
    })
    return;  
  }

  if (registerDevice(formData.equipmentId, formData.group.__equipmentInstance)){
    ElMessage({
      message: `设备编号[${formData.equipmentId}]与设备名称[${formData.equipmentName}]的输送线注册成功!`,
      type: 'success',
      plain: true,
    })

    formData.group.__equipmentInstance.equipmentId = formData.equipmentId;
    formData.group.__equipmentInstance.equipmentName = formData.equipmentName;

    console.log(formData.group.__equipmentInstance);
  } else {
    ElMessage({
      message: `设备编号[${formData.equipmentId}]已存在!`,
      type: 'warning',
      plain: true,
    })
  }

}

</script>