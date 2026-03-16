<template>
    <div class="components-library">       
        <!-- 当前层级路径 -->
        <div v-if="currentPath.length > 0" class="current-path">
            <span 
                v-for="(pathItem, index) in currentPath" 
                :key="pathItem.id"
                class="path-item"
                @click="jumpToPath(index)"
            >
                {{ pathItem.name }}
                <span v-if="index < currentPath.length - 1" class="path-separator"> > </span>
            </span>
        </div>
        
        <div class="components-grid">
            <!-- 根据当前层级显示不同的组件列表 -->
            <div 
                v-for="component in displayedComponents" 
                :key="component.id" 
                class="component-item" 
                :class="{ active: selectedComponent === component.id }"
                @click="selectComponent(component)"
            >
                <div class="component-icon">
                    <img v-if="component.image" :src="component.image" :alt="component.name" class="component-image" />
                    <font-awesome-icon v-else :icon="component.icon" class="component-fa-icon" />
                </div>
                <div class="component-item-text">
                    {{ component.name }}
                </div>
            </div>
            
        </div>
    </div>
</template>

<script setup>
import { ref, computed } from 'vue';

// 组件列表数据 - 树形结构
const components = ref([
    { 
        id: 'guardrail', 
        name: '护栏', 
        icon: ['fa-solid', 'fa-folder-open'],
        children: [
            { id: 'guardrail-iron', name: '铁护栏', icon: ['fa-solid', 'fa-box'], image: 'guardrail/verticalGuardrail.png' },
        ]
    },
    { 
        id: 'container', 
        name: '容器', 
        icon: ['fa-solid', 'fa-folder-open'],
        children: [
            { id: 'container-carton', name: '纸箱', icon: ['fa-solid', 'fa-box'], image: 'container/boxContainer.png' },
            { id: 'container-turnBox', name: '周转箱', icon: ['fa-solid', 'fa-box'], image: 'container/palletContainer.png' },
            { id: 'container-pallet', name: '托盘', icon: ['fa-solid', 'fa-box'], image: 'container/rackContainer.png' },
        ]
    },
    { 
        id: 'stacker', 
        name: '堆垛机', 
        icon: ['fa-solid', 'fa-folder-open'],
        children: [
            { id: 'stacker-box', name: '箱式堆垛机', icon: ['fa-solid', 'fa-box'], image: 'stacker/singleStacker.png' },
        ]
    },
    { 
        id: 'shelf', 
        name: '货架', 
        icon: ['fa-solid', 'fa-folder-open'],
        children: [
            { id: 'shelf-asrs', name: '自动化立体库位', icon: ['fa-solid', 'fa-box'], image: 'shelf/ASRSShelf.png' },
            { id: 'shelf-pallet', name: '托盘货架库位', icon: ['fa-solid', 'fa-box'], image: 'shelf/palletShelf.png' },
            { id: 'shelf-ground', name: '地面平仓库位', icon: ['fa-solid', 'fa-box'] },
            { id: 'shelf-shelf', name: '隔板货架库位', icon: ['fa-solid', 'fa-box'], image: 'shelf/partitionShelf.png' }
        ]
    },
    { 
        id: 'conveyor', 
        name: '输送线', 
        icon: ['fa-solid', 'fa-folder-open'],
        children: [
            { id: 'conveyor-roller', name: '滚筒输送线', icon: ['fa-solid', 'fa-box'], image: 'conveyor/rollerConveyor.png' },
            { id: 'conveyor-curvedRoller', name: '滚筒输送线(拐弯)', icon: ['fa-solid', 'fa-box'], image: 'conveyor/curvedRollerConveyor.png' }
        ]
    },
    { 
        id: 'roboticArm', 
        name: '机械臂', 
        icon: ['fa-solid', 'fa-folder-open'],
        children: [
            { id: 'roboticArm-sixAxis', name: '六轴机械臂', icon: ['fa-solid', 'fa-box'], image: 'roboticArm/roboticArm.png' }
        ]
    },
    { 
        id: 'prompt', 
        name: '提示', 
        icon: ['fa-solid', 'fa-folder-open'],
        children: [
            { id: 'prompt-text', name: '文字提示', icon: ['fa-solid', 'fa-info-circle'] }
        ]
    }
]);

// 当前选中的组件ID
const selectedComponent = ref(null);

// 当前导航路径
const currentPath = ref([{ id: 'root', name: '组件库' }]);

// 当前层级的父组件
const currentParent = ref(null);

// 计算当前显示的组件列表
const displayedComponents = computed(() => {
    if (currentParent.value) {
        return currentParent.value.children;
    }
    return components.value;
});

// 选择组件
const selectComponent = (component) => {
    // 确保 currentPath.value 是数组
    if (!Array.isArray(currentPath.value)) {
        console.error('currentPath.value is not an array, resetting to empty array');
        currentPath.value = [];
    }
    
    // 如果组件有子节点，进入下一层级
    if (component.children && component.children.length > 0) {
        // 创建新的路径数组，触发响应式更新
        const newPath = [...currentPath.value, { id: component.id, name: component.name }];
        currentPath.value = newPath;
        
        currentParent.value = component;
        selectedComponent.value = null; // 进入下一层后清空选中状态
    } 
    // 否则，选中该组件
    else {
        // 检查是否是输送线类型
        const isConveyor = component.id === 'conveyor-roller' || component.id === 'conveyor-curvedRoller';
        
        if (isConveyor) {
             // 询问用户是否启用一键搭建输送线功能
             const enableLinker = confirm('是否启用"一键搭建输送线"功能？\n\n启用后，您可以：\n1. 放置一段输送线作为起点\n2. 会自动在两端生成延伸段（透明显示）\n3. 点击延伸段可确认为实际输送线\n\n点击"确定"启用，点击"取消"使用普通模式。');
            
            // 设置全局变量，用于在MonitorCanvas中放置设备
            if (typeof window !== 'undefined') {
                window.selectedEquipmentType = component.id;
                
                // 如果用户启用了一键搭建功能，启用 ConveyorLinker
                if (enableLinker && window.conveyorLinker) {
                    window.conveyorLinker.enable();
                }
            }
        } else {
            // 设置全局变量，用于在MonitorCanvas中放置设备
            if (typeof window !== 'undefined') {
                window.selectedEquipmentType = component.id;
            }
        }
        
        selectedComponent.value = component.id;
    }
};

// 跳转到指定路径层级
const jumpToPath = (index) => {
    // 确保 currentPath 是响应式对象
    if (!currentPath) {
        return;
    }
    
    // 确保 currentPath.value 是数组
    if (!Array.isArray(currentPath.value)) {
        currentPath.value = [{ id: 'root', name: '组件库' }];
    }
    
    // 保留到指定索引的路径，创建新数组触发响应式更新
    const newPath = currentPath.value.slice(0, index + 1);
    currentPath.value = newPath;
    
    // 更新当前父组件
    if (currentPath.value.length > 1) {
        // 查找当前父组件
        const findParent = (componentList, targetId) => {
            for (const component of componentList) {
                if (component.id === targetId) {
                    return component;
                }
                if (component.children && component.children.length > 0) {
                    const found = findParent(component.children, targetId);
                    if (found) {
                        return found;
                    }
                }
            }
            return null;
        };
        
        const lastPathNode = currentPath.value[currentPath.value.length - 1];
        currentParent.value = findParent(components.value, lastPathNode.id);
    } else {
        // 返回根目录
        currentParent.value = null;
    }
    
    // 清空选中状态
    selectedComponent.value = null;
};


</script>

<style scoped>
.components-library {
    width: 100%;
    height: 100%;
    padding: 20px;
    box-sizing: border-box;
    background-color: #f8f8f8;
    color: #333;
    overflow-y: auto;
}

.components-library-title {
    margin-bottom: 20px;
    font-size: 1.5rem;
    font-weight: 600;
    color: #cd3e3a;
}



/* 当前路径 */
.current-path {
    font-size: 14px;
    color: #666;
    margin-bottom: 16px;
    padding: 0;
    background-color: transparent;
    border: none;
    box-shadow: none;
    width: auto;
    font-weight: 500;
    display: flex;
    align-items: center;
}

/* 路径项 */
.path-item {
    cursor: pointer;
    transition: all 0.2s ease;
    padding: 2px 4px;
}

/* 路径项悬浮效果 */
.path-item:hover {
    text-decoration: underline;
    color: #cd3e3a;
}

/* 路径分隔符 */
.path-separator {
    color: #666;
    cursor: default;
    margin: 0 2px;
}

/* 路径分隔符不响应hover */
.path-separator:hover {
    text-decoration: none;
    color: #666;
}

.components-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    margin-bottom: 30px;
}

.component-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    cursor: pointer;
    padding: 16px 24px;
    border-radius: 8px;
    transition: background-color 0.2s ease;
    text-align: center;
    min-width: 120px;
    background-color: #ffffff;
    border: 1px solid #e0e0e0;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

/* 悬停效果，参照main.vue的subheader-content-home:hover */
.component-item:hover {
    background-color: #e0e0e0;
}

/* 选中状态，参照main.vue的subheader-content-settings.active */
.component-item.active {
    background-color: #cd3e3a;
    color: white;
    border-color: #cd3e3a;
    box-shadow: 0 4px 8px rgba(205, 62, 58, 0.3);
}

/* 选中状态下的文字颜色 */
.component-item.active .component-item-text {
    color: white;
}

.component-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
}

.component-image {
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.component-fa-icon {
    font-size: 24px;
    color: #333;
}

.component-item-text {
    font-size: 14px;
    font-weight: 500;
    color: #333;
}


</style>