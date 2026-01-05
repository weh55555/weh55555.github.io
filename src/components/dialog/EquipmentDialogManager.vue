<template>
  <div class="equipment-dialog-manager">
    <!-- 对话框管理器，根据设备类型动态显示对应的对话框 -->
    <StackerDialog v-model="stackerDialogVisible" :equipment-data="currentEquipmentData"
      @confirm="handleDialogConfirm('stacker', $event)" />

    <ConveyorDialog v-model="conveyorDialogVisible" :equipment-data="currentEquipmentData"
      @confirm="handleDialogConfirm('conveyor', $event)" />

    <ShelfDialog v-model="shelfDialogVisible" :equipment-data="currentEquipmentData"
      @confirm="handleDialogConfirm('shelf', $event)" />

    <ContainerDialog v-model="containerDialogVisible" :equipment-data="currentEquipmentData"
      @confirm="handleDialogConfirm('container', $event)" />

    <RoboticArmDialog v-model="roboticArmDialogVisible" :equipment-data="currentEquipmentData"
      @confirm="handleDialogConfirm('roboticArm', $event)" />
  </div>
</template>

<script setup>
import { ref, watch, defineProps, defineEmits, computed } from 'vue';
import StackerDialog from './StackerDialog.vue';
import ConveyorDialog from './ConveyorDialog.vue';
import ShelfDialog from './ShelfDialog.vue';
import ContainerDialog from './ContainerDialog.vue';
import RoboticArmDialog from './RoboticArmDialog.vue';

// Props
const props = defineProps({
  // 当前选中的设备类型
  equipmentType: {
    type: String,
    default: ''
  },
  // 当前设备数据
  equipmentData: {
    type: Object,
    default: () => ({})
  },
  // 是否显示对话框
  visible: {
    type: Boolean,
    default: false
  }
});

// Emits
const emit = defineEmits(['confirm', 'update:visible']);

// 对话框显示状态
const stackerDialogVisible = ref(false);
const conveyorDialogVisible = ref(false);
const shelfDialogVisible = ref(false);
const containerDialogVisible = ref(false);
const roboticArmDialogVisible = ref(false);

// 当前设备数据（在组件内部保存一份副本）
const currentEquipmentData = ref({});

// 计算是否应该显示堆垛机对话框
const shouldShowStackerDialog = computed(() => {
  return props.visible && props.equipmentType === 'liftingStacker';
});

// 监听visible变化，控制对话框显示状态
watch(() => props.visible, (newVisible) => {
  if (newVisible && props.equipmentType) {
    // 直接赋值设备数据，避免创建新对象导致引用不一致
    currentEquipmentData.value = props.equipmentData;

    // 根据设备类型显示对应的对话框
    if (props.equipmentType === 'liftingStacker') {
      stackerDialogVisible.value = true;
    } else if (props.equipmentType === 'rollerConveyor' || props.equipmentType === 'curvedRollerConveyor') {
      conveyorDialogVisible.value = true;
    } else if (props.equipmentType === 'singleDeepShelf') {
      shelfDialogVisible.value = true;
    } else if (props.equipmentType === 'turnoverBox' || props.equipmentType === 'carton') {
      containerDialogVisible.value = true;
    } else if (props.equipmentType === 'roboticArm') {
      roboticArmDialogVisible.value = true;
    } else {
      // 其他设备类型，不显示对话框
      emit('update:visible', false);
    }
  } else {
    // 关闭所有对话框
    stackerDialogVisible.value = false;
    conveyorDialogVisible.value = false;
    shelfDialogVisible.value = false;
    containerDialogVisible.value = false;
    roboticArmDialogVisible.value = false;
  }
}, { immediate: true });

// 监听shouldShowStackerDialog变化，同步到对话框可见性
watch(shouldShowStackerDialog, (newValue) => {
  if (newValue) {
    // 直接赋值设备数据，避免创建新对象导致引用不一致
    currentEquipmentData.value = props.equipmentData;
    stackerDialogVisible.value = true;
  }
});

// // 监听设备数据变化，同步更新到对话框
// watch(() => props.equipmentData, (newData) => {
//   currentEquipmentData.value = newData;
// }, { deep: true });

// 监听各对话框的visible变化，同步到外部
const watchDialogVisibility = (dialogVisible, dialogName) => {
  watch(dialogVisible, (newValue) => {
    // 如果有任何一个对话框关闭，则通知外部关闭
    if (!newValue) {
      // 检查是否所有对话框都已关闭
      const allClosed =
        !stackerDialogVisible.value &&
        !conveyorDialogVisible.value &&
        !shelfDialogVisible.value &&
        !containerDialogVisible.value &&
        !roboticArmDialogVisible.value;

      if (allClosed) {
        emit('update:visible', false);
        // 不重置设备数据，保留之前的修改
      }
    }
  });
};

// 为每个对话框添加可见性监听
watchDialogVisibility(stackerDialogVisible, '堆垛机');
watchDialogVisibility(conveyorDialogVisible, '输送机');
watchDialogVisibility(shelfDialogVisible, '货架');
watchDialogVisibility(containerDialogVisible, '容器');
watchDialogVisibility(roboticArmDialogVisible, '机械臂');

// 处理对话框确认事件
const handleDialogConfirm = (dialogType, updatedData) => {
  // 如果有更新的数据，先更新currentEquipmentData
  if (updatedData) {
    // 不直接替换对象，而是合并属性，保持引用一致性
    Object.assign(currentEquipmentData.value, updatedData);
  }

  emit('confirm', {
    dialogType,
    data: currentEquipmentData.value
  });

  // 确认后关闭对应的对话框
  if (dialogType === 'stacker') {
    stackerDialogVisible.value = false;
  }
  if (dialogType === 'shelf') {
    shelfDialogVisible.value = false;
  }
  if (dialogType === 'conveyor') {
    conveyorDialogVisible.value = false;
  }
  if (dialogType === 'container') {
    containerDialogVisible.value = false;
  }
  if (dialogType === 'roboticArm') {
    roboticArmDialogVisible.value = false;
  }
};
</script>