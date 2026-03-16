<template>
    <div class="container">
        <div class="header">
            <div class="nav-bar">
                <div v-for="item in navItems" :key="item.id" class="nav-item"
                    :class="{ active: currentNav === item.id }" @click="selectNav(item.id)">
                    {{ item.name }}
                </div>
            </div>
            <div class="header-time">{{ currentTime }}</div>
        </div>

        <div class="subheader">
            <div v-if="currentNav === 'home'" class="subheader-content">
                <div class="subheader-content-home" :class="{ active: isEditMode }" @click="toggleEditMode">
                    <font-awesome-icon :icon="['fa-solid', isEditMode ? 'fa-toggle-on' : 'fa-toggle-off']" />
                    <div class="subheader-content-home-text">
                        {{ isEditMode ? '退出编辑' : '编辑模式' }}
                    </div>
                </div>
                <div class="subheader-content-home" @click="addWindow('monitor')">
                    <font-awesome-icon :icon="['fa-solid', 'fa-desktop']" />
                    <div class="subheader-content-home-text">
                        监 控 
                    </div>
                </div>
                <div class="subheader-content-home" @click="addWindow('operationOptions')">
                    <font-awesome-icon :icon="['fa-solid', 'fa-gear']" />
                    <div class="subheader-content-home-text">
                        操作选项 
                    </div>
                </div>
                <div class="subheader-content-home" @click="openFullscreenMonitor">
                    <font-awesome-icon :icon="['fa-solid', 'fa-expand-arrows-alt']" />
                    <div class="subheader-content-home-text">
                        全屏监控
                    </div>
                </div>
                <div class="subheader-content-home" @click="addWindow('Performanceonitor')">
                        <font-awesome-icon :icon="['fas', 'chart-line']" />
                    <div class="subheader-content-home-text">
                        性能监控
                    </div>
                </div>
            </div>
            <div v-else-if="currentNav === 'dashboard'" class="subheader-content">
                <div class="subheader-content-settings" @click="addWindow('ManualOperation')">
                    <font-awesome-icon :icon="['fa-solid', 'fa-file-lines']" />
                    <div class="subheader-content-settings-text">
                        手动操作
                    </div>
                </div>
            </div>
            <div v-else-if="currentNav === 'reports'" class="subheader-content">
                报表管理 - 数据分析
            </div>
            <div v-else-if="currentNav === 'settings'" class="subheader-content">
                <div class="subheader-content-settings" @click="addWindow('DataMaintenance')">
                    <font-awesome-icon :icon="['fa-solid', 'fa-file-lines']" />
                    <div class="subheader-content-settings-text">
                        数据维护
                    </div>
                </div>
                <div class="subheader-content-settings" @click="addWindow('components')">
                    <font-awesome-icon :icon="['fas', 'tools']" />
                    <div class="subheader-content-settings-text">
                        组件库
                    </div>
                </div>
                <div class="subheader-content-settings" @click="openBox()">
                    <font-awesome-icon :icon="['fas', 'save']" />
                    <div class="subheader-content-settings-text">
                        保存
                    </div>
                </div>
                <div class="subheader-content-settings" @click="handleImport()">
                    <font-awesome-icon :icon="['fas', 'upload']" />
                    <div class="subheader-content-settings-text">
                        导入
                    </div>
                </div>
                <!-- 隐藏的文件输入元素，用于从文件资源管理器中选择JSON文件 -->
                <input type="file" ref="fileInput" accept=".json" style="display: none;" @change="handleFileSelect" />
            </div>
        </div>

        <div class="body">
            <div class="windows-container" ref="windowsContainer">
                <div v-for="window in windows" :key="window.id" class="window" :class="{
                    active: window.active,
                    minimized: window.minimized,
                    maximized: window.maximized,
                    resizing: window.resizing
                }" :style="{
                    top: window.top + 'px',
                    left: window.left + 'px',
                    width: window.width + 'px',
                    height: window.height + 'px',
                    zIndex: window.zIndex
                }" @mousedown="activateWindow(window)">
                    <div class="window-header" @mousedown.stop="startDrag($event, window)">
                        <div class="window-title">
                        <font-awesome-icon :icon="window.icon" />
                        <span>{{ window.title }}</span>
                    </div>
                        <div class="window-controls">
                            <button class="window-btn minimize" @click.stop="toggleMinimize(window)">
                                <font-awesome-icon :icon="window.minimized ? 'fa-window-restore' : 'fa-window-minimize'" />
                            </button>
                            <button class="window-btn maximize" @click.stop="toggleMaximize(window)">
                                <font-awesome-icon :icon="window.maximized ? 'fa-window-restore' : 'fa-window-maximize'" />
                            </button>
                            <button class="window-btn close" @click.stop="removeWindow(window)">
                                <font-awesome-icon icon="fa-times" />
                            </button>
                        </div>
                    </div>
                    <div class="window-content">
                        <component :is="window.component" :data="window.data" @close="removeWindow(window)"></component>
                    </div>

                    <!-- 调整大小的边框 -->
                    <div v-for="border in resizeBorders" :key="border.className"
                        :class="'resize-border ' + border.className" :style="{
                            display: bordersVisible && !window.maximized && !window.minimized ? 'block' : 'none',
                            top: border.className.includes('top') ? '-' + borderSize + 'px' : '',
                            bottom: border.className.includes('bottom') ? '-' + borderSize + 'px' : '',
                            left: border.className.includes('left') ? '-' + borderSize + 'px' : '',
                            right: border.className.includes('right') ? '-' + borderSize + 'px' : '',
                            width: border.className.includes('top') && border.className.includes('bottom') ? '100%' :
                                border.className.includes('left') || border.className.includes('right') ? borderSize * 2 + 'px' :
                                    border.className.includes('top') || border.className.includes('bottom') ? '100%' : '',
                            height: border.className.includes('left') && border.className.includes('right') ? '100%' :
                                border.className.includes('top') || border.className.includes('bottom') ? borderSize * 2 + 'px' :
                                    border.className.includes('left') || border.className.includes('right') ? '100%' : ''
                        }" @mousedown="startResize($event, window, border.className)">
                    </div>
                </div>
            </div>
        </div>

    </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, markRaw } from 'vue';
import MonitorCanvas from './component/MonitorCanvas.vue';
import PerformanceMonitor from './component/PerformanceMonitor.vue';
import ComponentsLibrary from './component/ComponentsLibrary.vue';
import DataMaintenance from './component/DataMaintenance.vue';
import ManualOperation from './component/ManualOperation.vue';
import ContainerInfoWindow from './component/ContainerInfoWindow.vue';
import EquipmentInfoWindow from './component/EquipmentInfoWindow.vue';
import OperationOptions from './component/OperationOptions.vue';

const currentTime = ref('');
const windowsContainer = ref(null);
const windows = ref([]);
const borderSize = ref(10);
const bordersVisible = ref(true);
// 编辑模式状态
const isEditMode = ref(false);
// 文件输入元素引用
const fileInput = ref(null);

// 调整拖拽范围和窗口大小
const isDragging = ref(false);
const currentWindow = ref(null);
const dragStartX = ref(0);
const dragStartY = ref(0);
const dragStartLeft = ref(0);
const dragStartTop = ref(0);
const isResizing = ref(false);
const resizeDirection = ref('');
const resizeStartWidth = ref(0);
const resizeStartHeight = ref(0);
const resizeStartLeft = ref(0);
const resizeStartTop = ref(0);

const currentNav = ref('home'); // 默认选中首页

// 用于边界检测和自动布局的变量
const snapThreshold = 50; // 边界吸附阈值（像素）
const snapDelay = 800; // 停留时间阈值（毫秒）
let snapTimer = null; // 停留时间计时器
let currentSnapZone = null; // 当前检测到的吸附区域

// 调整边框配置
const resizeBorders = [
  { className: 'top', cursor: 'n-resize' },
  { className: 'bottom', cursor: 's-resize' },
  { className: 'left', cursor: 'w-resize' },
  { className: 'right', cursor: 'e-resize' },
  { className: 'top-left', cursor: 'nw-resize' },
  { className: 'top-right', cursor: 'ne-resize' },
  { className: 'bottom-left', cursor: 'sw-resize' },
  { className: 'bottom-right', cursor: 'se-resize' }
];

// 导航数据
const navItems = ref([
    { id: 'home', name: '首页' },
    { id: 'settings', name: '场景搭建' },
    { id: 'reports', name: '报表' },
    { id: 'dashboard', name: '测试工具' },
]);

// 窗口模板数据
const windowTemplates = {
    monitor: {
        title: '监控',
        icon: 'fa-video',
        component: MonitorCanvas
    },
    Performanceonitor: {
        title: '性能监控',
        icon: 'fa-chart-line',
        component: PerformanceMonitor
    },
    components: {
        title: '组件库',
        icon: 'fa-tools',
        component: ComponentsLibrary
    },
    DataMaintenance: {
        title: '数据维护',
        icon: 'fa-file-lines',
        component: DataMaintenance
    },
    ManualOperation: {
        title: '手动操作',
        icon: 'fa-file-lines',
        component: ManualOperation
    },
    containerInfo: {
        title: '容器信息',
        icon: 'fa-box',
        component: ContainerInfoWindow
    },
    equipmentInfo: {
        title: '设备参数',
        icon: 'fa-cog',
        component: EquipmentInfoWindow
    },
    operationOptions: {
        title: '操作选项',
        icon: 'fa-cog',
        component: OperationOptions
    },
};

// 生成窗口ID
const generateWindowId = () => {
    return `window-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// 窗口计数器
const zIndexCounter = ref(10);

// 导航选择方法
const selectNav = (navId) => {
    currentNav.value = navId;
};

// 切换编辑模式
const toggleEditMode = () => {
    isEditMode.value = !isEditMode.value;
    // 存储到全局，便于新创建的utils实例获取
    if (typeof window !== 'undefined') {
        window.globalEditMode = isEditMode.value;
        // 通知当前存在的utils实例更新编辑模式
        if (window.utils) {
            window.utils.setEditMode(isEditMode.value);
        }
    }
};

// 保存场景
const openBox = () => {
    if (typeof window !== 'undefined' && window.openBox) {
        window.openBox();
    }
}

// 处理导入功能
const handleImport = () => {
    // 触发文件选择对话框
    if (fileInput.value) {
        fileInput.value.click();
    }
};

// 处理文件选择
const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // 检查文件类型是否为JSON
    if (!file.name.endsWith('.json')) {
        alert('请选择JSON文件！');
        return;
    }

    if (typeof window !== 'undefined' && window.loadScene) {
        window.loadScene(file);
    }
};

// 打开容器信息窗口
const openContainerInfoWindow = (containerData) => {
    addWindow('containerInfo', containerData);
};

// 打开设备信息窗口
const openEquipmentInfoWindow = (equipmentData) => {
    addWindow('equipmentInfo', equipmentData);
};

// 更新时间函数
const updateTime = () => {
    const now = new Date();
    currentTime.value = now.toLocaleString('zh-CN', {
        weekday: 'long',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
    });
}

// 新增窗口
const addWindow = (type, data = null) => {
  // 检查是否已存在相同类型的窗口
  const existingWindow = windows.value.find(window => window.type === type);
  
  if (existingWindow) {
    // 如果已存在相同类型的窗口，激活并聚焦到该窗口
    // 如果是容器信息窗口或设备信息窗口，更新数据
    if ((type === 'containerInfo' || type === 'equipmentInfo') && data) {
      existingWindow.data = data;
    }
    activateWindow(existingWindow);
    return;
  }
  
  const template = windowTemplates[type];
  
  // 根据当前窗口数量计算新窗口的位置和大小
  const containerRect = windowsContainer.value ? windowsContainer.value.getBoundingClientRect() : { width: 1000, height: 600 };
  const windowCount = windows.value.length;
  
  let top = 0;
  let left = 0;
  let width = 0;
  let height = 0;
  
  // 对于容器信息窗口，使用固定大小和位置
  if (type === 'containerInfo' || type === 'equipmentInfo') {
    width = 300;
    height = 450;
    left = containerRect.width - width - 20;
    top = 60;
  } else if (windowCount === 0) {
    // 第一个窗口铺满整个界面
    width = containerRect.width;
    height = containerRect.height;
  } else if (windowCount === 1) {
    // 两个窗口时，左右各占一半
    const existingWindow = windows.value[0];
    existingWindow.width = containerRect.width / 2;
    existingWindow.left = 0;
    existingWindow.top = 0;
    existingWindow.height = containerRect.height;
    
    // 新窗口放在右侧
    left = containerRect.width / 2;
    width = containerRect.width / 2;
    height = containerRect.height;
    top = 0;
  } else if (windowCount === 2) {
    // 三个窗口时：左边一半放两个，右边放一个
    // 调整现有两个窗口的位置和大小
    windows.value[0].width = containerRect.width / 2;
    windows.value[0].left = 0;
    windows.value[0].top = 0;
    windows.value[0].height = containerRect.height / 2;
    
    windows.value[1].width = containerRect.width / 2;
    windows.value[1].left = 0;
    windows.value[1].top = containerRect.height / 2;
    windows.value[1].height = containerRect.height / 2;
    
    // 新窗口放在右侧
    left = containerRect.width / 2;
    width = containerRect.width / 2;
    height = containerRect.height;
    top = 0;
  } else if (windowCount === 3) {
    // 四个窗口时：左右各放两个
    // 调整现有三个窗口的位置和大小
    // 左侧两个窗口
    windows.value[0].width = containerRect.width / 2;
    windows.value[0].left = 0;
    windows.value[0].top = 0;
    windows.value[0].height = containerRect.height / 2;
    
    windows.value[1].width = containerRect.width / 2;
    windows.value[1].left = 0;
    windows.value[1].top = containerRect.height / 2;
    windows.value[1].height = containerRect.height / 2;
    
    // 右侧一个窗口调整为两个垂直排列
    windows.value[2].width = containerRect.width / 2;
    windows.value[2].left = containerRect.width / 2;
    windows.value[2].top = 0;
    windows.value[2].height = containerRect.height / 2;
    
    // 新窗口放在右侧下方
    left = containerRect.width / 2;
    width = containerRect.width / 2;
    height = containerRect.height / 2;
    top = containerRect.height / 2;
  } else {
    // 超过四个窗口时，保持现有排布，新增窗口放在右侧下方
    const rightHalfHeight = containerRect.height / 2;
    const rightHalfWidth = containerRect.width / 2;
    
    // 新窗口放在右侧下方，与现有右侧窗口垂直排列
    left = containerRect.width / 2;
    width = rightHalfWidth;
    height = rightHalfHeight;
    top = containerRect.height / 2;
  }
  
  const newWindow = {
    id: generateWindowId(),
    type: type,
    title: template.title,
    icon: template.icon,
    component: markRaw(template.component), // 使用markRaw标记组件，避免被转换为响应式对象
    top: top,
    left: left,
    width: width,
    height: height,
    active: false,
    minimized: false,
    maximized: false,
    resizing: false,
    zIndex: zIndexCounter.value++,
    number: 1, // 因为每种类型的窗口只能存在一个，所以number始终为1
    data: data // 存储窗口数据，如容器信息
  };
  
  windows.value.push(newWindow);
  activateWindow(newWindow);
};

// 全屏监控功能
const openFullscreenMonitor = () => {
  const container = document.querySelector('.windows-container');
  if (!container) return;
  
  // 先将窗口设置为最大
  const monitorWindow = windows.value.find(w => w.type === 'monitor');
  if (monitorWindow) {
    // 如果已存在监控窗口，直接最大化并全屏
    if (!monitorWindow.maximized) {
      toggleMaximize(monitorWindow);
    }
    activateWindow(monitorWindow);
    // 最大化后进入全屏
    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(err => {
        console.error('进入全屏失败:', err);
      });
    }
    // 全屏后再次调整窗口大小以确保填满
    setTimeout(() => {
      const win = windows.value.find(w => w.type === 'monitor');
      if (win) {
        win.width = window.innerWidth;
        win.height = window.innerHeight;
        windows.value = [...windows.value];
      }
    }, 300);
  } else {
    // 创建新窗口并最大化
    addWindow('monitor');
    // 等待窗口创建后最大化，然后再进入全屏
    setTimeout(() => {
      const newMonitorWindow = windows.value.find(w => w.type === 'monitor');
      if (newMonitorWindow) {
        if (!newMonitorWindow.maximized) {
          toggleMaximize(newMonitorWindow);
        }
        // 最大化完成后进入全屏
        setTimeout(() => {
          if (!document.fullscreenElement) {
            container.requestFullscreen().catch(err => {
              console.error('进入全屏失败:', err);
            });
          }
          // 全屏后再次调整窗口大小以确保填满
          setTimeout(() => {
            const win = windows.value.find(w => w.type === 'monitor');
            if (win) {
              win.width = window.innerWidth;
              win.height = window.innerHeight;
              windows.value = [...windows.value];
            }
          }, 200);
        }, 150);
       }
    }, 100);
  }
};

// 监听全屏变化事件
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    // 退出全屏时恢复窗口大小
    const monitorWindow = windows.value.find(w => w.type === 'monitor');
    if (monitorWindow && monitorWindow.maximized) {
      toggleMaximize(monitorWindow);
    }
  }
});

// 关闭窗口
const removeWindow = (window) => {
  const index = windows.value.findIndex(w => w.id === window.id);
  if (index !== -1) {
    windows.value.splice(index, 1);
  }
};

// 调整窗口大小
const startResize = (event, window, direction) => {
  isResizing.value = true;
  currentWindow.value = window;
  resizeDirection.value = direction;
  
  // 激活窗口
  activateWindow(window);
  
  // 记录起始尺寸和位置
  resizeStartWidth.value = window.width;
  resizeStartHeight.value = window.height;
  resizeStartLeft.value = window.left;
  resizeStartTop.value = window.top;
  
  // 记录鼠标起始位置
  dragStartX.value = event.clientX;
  dragStartY.value = event.clientY;
  
  // 如果是最大化或最小化窗口，先恢复状态
  if (window.maximized) {
    toggleMaximize(window);
  }
  
  // 标记窗口为调整大小状态
  window.resizing = true;
  
  event.preventDefault();
  event.stopPropagation();
};

// 窗口最小化
const toggleMinimize = (window) => {
  // 保存当前状态
  const wasMaximized = window.maximized;
  const wasMinimized = window.minimized;
  
  if (wasMinimized) {
    // 从最小化恢复
    // 如果之前是最大化的，则恢复最大化
    if (wasMaximized) {
      window.maximized = true;
      window.minimized = false;
      // 恢复最大化状态
      window.top = 0;
      window.left = 0;
      if (windowsContainer.value) {
        const containerRect = windowsContainer.value.getBoundingClientRect();
        window.width = containerRect.width;
        window.height = containerRect.height;
      } else {
        window.width = 800;
        window.height = 600;
      }
    } else {
      // 恢复到最小化前的状态
      window.minimized = false;
      if (window.restoreState) {
        window.top = window.restoreState.top;
        window.left = window.restoreState.left;
        window.width = window.restoreState.width;
        window.height = window.restoreState.height;
        delete window.restoreState;
      }
    }
  } else {
    // 最小化窗口
    // 保存当前状态以便恢复
    window.restoreState = {
      top: window.top,
      left: window.left,
      width: window.width,
      height: window.height,
      maximized: window.maximized
    };
    
    // 退出最大化状态
    window.maximized = false;
    
    // 设置最小化状态
    window.minimized = true;
    
    // 调整最小化窗口的位置和大小
    // 最小化后只显示标签栏
    window.height = 45; // 只显示标题栏
    
    // 确保最小化窗口不重叠，水平排列
    const minimizedWindows = windows.value.filter(w => w.id !== window.id && w.minimized);
    window.left = minimizedWindows.length * 200; // 水平排列，每个窗口间距200px
    window.top = 0; // 顶部排列
    window.width = 200; // 固定宽度
  }
  
  // 强制更新窗口数组，确保Vue能检测到变化
  windows.value = [...windows.value];
};

// 窗口最大化
const toggleMaximize = (window) => {
  // 保存当前状态
  const wasMaximized = window.maximized;
  const wasMinimized = window.minimized;
  
  if (wasMinimized) {
    // 如果窗口当前是最小化的，先退出最小化状态
    window.minimized = false;
  }
  
  if (wasMaximized) {
    // 设置窗口为非最大化状态
    window.maximized = false;
    
    // 恢复窗口位置和大小
    if (window.restoreState) {
      // 直接赋值，确保Vue能检测到变化
      window.top = window.restoreState.top;
      window.left = window.restoreState.left;
      window.width = window.restoreState.width;
      window.height = window.restoreState.height;
    } else {
      // 如果没有restoreState，使用默认值
      window.top = 100;
      window.left = 100;
      window.width = 800;
      window.height = 600;
    }
    
    // 激活恢复后的窗口，确保它显示在最前面
    activateWindow(window);
    
    // 清除恢复状态
    delete window.restoreState;
  } else {
    // 保存当前状态以便恢复
    let currentState = {
      top: window.top,
      left: window.left,
      width: window.width,
      height: window.height
    };
    
    // 检查窗口是否是初始全屏状态（非最大化）
    // 当窗口被创建时是全屏大小，但maximized属性为false
    let isInitialFullScreen = false;
    if (window.top === 0 && window.left === 0 && !window.maximized) {
      if (windowsContainer.value) {
        const containerRect = windowsContainer.value.getBoundingClientRect();
        isInitialFullScreen = Math.abs(window.width - containerRect.width) < 10 && 
                              Math.abs(window.height - containerRect.height) < 10;
      }
    }
    
    // 如果是初始全屏状态，使用默认大小作为恢复状态
    // 否则保存真实的当前状态
    if (isInitialFullScreen) {
      currentState = {
        top: 100,
        left: 100,
        width: 800,
        height: 600
      };
    }
    
    window.restoreState = currentState;
    
    // 直接设置所有属性，确保Vue能检测到变化
    window.maximized = true;
    window.minimized = false;
    window.top = 0;
    window.left = 0;
    
    // 获取容器尺寸并设置窗口大小
    if (windowsContainer.value) {
      const containerRect = windowsContainer.value.getBoundingClientRect();
      window.width = containerRect.width;
      window.height = containerRect.height;
    } else {
      window.width = 800;
      window.height = 600;
    }
  }
  
  // 强制更新窗口数组，确保Vue能检测到变化
  windows.value = [...windows.value];
};

// 激活窗口
const activateWindow = (window) => {
    // 将所有窗口的active设置为false
    windows.value.forEach(w => {
        w.active = false;
    });

    // 激活当前窗口
    window.active = true;
    window.zIndex = zIndexCounter.value++;
};

// 拖拽功能
const startDrag = (event, window) => {
    // 如果点击的是按钮，不开始拖拽
    if (event.target.classList.contains('window-btn')) {
        return;
    }

    isDragging.value = true;
    currentWindow.value = window;

    // 激活窗口
    activateWindow(window);

    // 记录鼠标起始位置
    dragStartX.value = event.clientX;
    dragStartY.value = event.clientY;

    // 如果是最小化窗口，先恢复状态
    if (window.minimized) {
        window.minimized = false;
    }

    // 保存拖动专用的初始位置
    dragStartLeft.value = window.left;
    dragStartTop.value = window.top;

    event.preventDefault();
}

// 自动布局函数
const autoLayout = (window, zone, containerWidth, containerHeight) => {
    // 计算各种布局尺寸
    const halfWidth = containerWidth / 2;
    const halfHeight = containerHeight / 2;
    
    // 根据不同区域设置窗口位置和大小
    switch (zone) {
        case 'left':
            // 左半屏
            window.left = 0;
            window.top = 0;
            window.width = halfWidth;
            window.height = containerHeight;
            break;
        case 'right':
            // 右半屏
            window.left = halfWidth;
            window.top = 0;
            window.width = halfWidth;
            window.height = containerHeight;
            break;
        case 'top':
            // 上半屏
            window.left = 0;
            window.top = 0;
            window.width = containerWidth;
            window.height = halfHeight;
            break;
        case 'bottom':
            // 下半屏
            window.left = 0;
            window.top = halfHeight;
            window.width = containerWidth;
            window.height = halfHeight;
            break;
        case 'left-top':
            // 左上四分之一
            window.left = 0;
            window.top = 0;
            window.width = halfWidth;
            window.height = halfHeight;
            break;
        case 'left-bottom':
            // 左下四分之一
            window.left = 0;
            window.top = halfHeight;
            window.width = halfWidth;
            window.height = halfHeight;
            break;
        case 'right-top':
            // 右上四分之一
            window.left = halfWidth;
            window.top = 0;
            window.width = halfWidth;
            window.height = halfHeight;
            break;
        case 'right-bottom':
            // 右下四分之一
            window.left = halfWidth;
            window.top = halfHeight;
            window.width = halfWidth;
            window.height = halfHeight;
            break;
        default:
            break;
    }
    
    // 强制更新窗口数组，确保Vue能检测到变化
    windows.value = [...windows.value];
}

// 鼠标移动事件处理
const handleMouseMove = (event) => {
    // 处理拖拽逻辑
    if (isDragging.value && currentWindow.value) {
        // 如果是最大化窗口，先恢复状态
        if (currentWindow.value.maximized) {
            toggleMaximize(currentWindow.value);
            // 更新拖动起始位置，使用恢复后的窗口位置
            dragStartLeft.value = currentWindow.value.left;
            dragStartTop.value = currentWindow.value.top;
        }
        
        // 计算鼠标移动距离
        const deltaX = event.clientX - dragStartX.value;
        const deltaY = event.clientY - dragStartY.value;
        
        // 计算新的窗口位置
        let newLeft = dragStartLeft.value + deltaX;
        let newTop = dragStartTop.value + deltaY;
        
        // 获取容器尺寸
        let containerWidth = 0;
        let containerHeight = 0;
        if (windowsContainer.value) {
            const containerRect = windowsContainer.value.getBoundingClientRect();
            containerWidth = containerRect.width;
            containerHeight = containerRect.height;
        }
        
        // 窗口标题栏高度（从CSS中获取，当前为45px）
        const titleBarHeight = 45;
        
        // 限制上下移动
        // 1. 窗口标题栏不可以超过上边界
        newTop = Math.max(0, newTop);
        
        // 2. 窗口标签栏不可以超过下边界
        // 确保窗口标题栏不会移出容器底部
        newTop = Math.min(containerHeight - titleBarHeight, newTop);
        
        // 更新窗口位置
        currentWindow.value.left = newLeft;
        currentWindow.value.top = newTop;
        
        // 边界检测和自动布局逻辑
        // 清除之前的计时器
        if (snapTimer) {
            clearTimeout(snapTimer);
            snapTimer = null;
        }
        
        // 检测窗口是否靠近边界
        let detectedZone = null;
        
        // 获取窗口中心位置
        const windowCenterX = newLeft + currentWindow.value.width / 2;
        const windowCenterY = newTop + currentWindow.value.height / 2;
        
        // 检测靠近左边界
        if (newLeft < snapThreshold) {
            detectedZone = 'left';
        }
        // 检测靠近右边界
        else if (newLeft + currentWindow.value.width > containerWidth - snapThreshold) {
            detectedZone = 'right';
        }
        // 检测靠近上边界
        if (newTop < snapThreshold) {
            if (detectedZone) {
                detectedZone += '-top';
            } else {
                detectedZone = 'top';
            }
        }
        // 检测靠近下边界
        else if (newTop + currentWindow.value.height > containerHeight - snapThreshold) {
            if (detectedZone) {
                detectedZone += '-bottom';
            } else {
                detectedZone = 'bottom';
            }
        }
        
        // 如果检测到边界，设置计时器
        if (detectedZone) {
            currentSnapZone = detectedZone;
            snapTimer = setTimeout(() => {
                // 执行自动布局
                autoLayout(currentWindow.value, detectedZone, containerWidth, containerHeight);
                snapTimer = null;
                currentSnapZone = null;
            }, snapDelay);
        } else {
            currentSnapZone = null;
        }
        
        return;
    }
    
    if (isResizing.value && currentWindow.value && !currentWindow.value.minimized) {
        // 计算鼠标移动距离
        const rawDeltaX = event.clientX - dragStartX.value;
        const rawDeltaY = event.clientY - dragStartY.value;

        // 添加移动阈值，减少微小鼠标移动导致的过度调整
        const moveThreshold = 5; // 增加阈值，减少触发调整的频率

        // 只有当鼠标移动超过阈值时才应用调整
        if (Math.abs(rawDeltaX) <= moveThreshold && Math.abs(rawDeltaY) <= moveThreshold) {
            return; // 鼠标移动太小，不进行调整
        }

        // 计算实际应用的delta值（只应用一次平滑因子）
        const smoothFactor = 2; // 减小平滑因子，使边框移动更接近鼠标速度
        const deltaX = Math.round(rawDeltaX / smoothFactor);
        const deltaY = Math.round(rawDeltaY / smoothFactor);

        if (!windowsContainer.value) return;

        const containerRect = windowsContainer.value.getBoundingClientRect();

        let newWidth = resizeStartWidth.value;
        let newHeight = resizeStartHeight.value;
        let newLeft = resizeStartLeft.value;
        let newTop = resizeStartTop.value;

        const direction = resizeDirection.value;

        // 找到所有其他窗口
        const otherWindows = windows.value.filter(w => w.id !== currentWindow.value.id);

        // 根据拖拽的边框调整大小
        if (direction.includes('right')) {
            // 右侧边界调整：调整当前窗口宽度，同时调整右侧相邻窗口和同一侧的其他窗口

            // 找到右侧相邻窗口
            const rightNeighbor = otherWindows.find(w => {
                // 计算垂直重叠百分比
                const overlapTop = Math.max(currentWindow.value.top, w.top);
                const overlapBottom = Math.min(currentWindow.value.top + currentWindow.value.height, w.top + w.height);
                const overlapHeight = Math.max(0, overlapBottom - overlapTop);
                const overlapPercentage = overlapHeight / Math.min(currentWindow.value.height, w.height);

                return Math.abs(w.left - (currentWindow.value.left + currentWindow.value.width)) < 5 &&
                    overlapPercentage > 0.5;
            });

            if (rightNeighbor) {
                // 计算当前窗口的新宽度（不再额外应用平滑因子）
                let newCurrentWidth = currentWindow.value.width + deltaX;

                // 计算右侧窗口的最小宽度
                const minRightWidth = 280;

                // 计算当前窗口的最大宽度（右侧窗口宽度不能小于最小值）
                const maxCurrentWidth = currentWindow.value.width + (rightNeighbor.width - minRightWidth);

                // 确保当前窗口的新宽度在合理范围内
                newCurrentWidth = Math.max(280, Math.min(newCurrentWidth, maxCurrentWidth));

                // 计算宽度变化量
                const widthChange = newCurrentWidth - currentWindow.value.width;

                if (widthChange !== 0) {
                    // 更新当前窗口的宽度
                    currentWindow.value.width = newCurrentWidth;

                    // 更新右侧窗口的宽度和位置，确保精确对齐
                    rightNeighbor.width = rightNeighbor.width - widthChange;
                    rightNeighbor.left = currentWindow.value.left + currentWindow.value.width;

                    // 找到与当前窗口同一侧的其他窗口（左侧窗口）- 只基于left值判断
                    const sameSideWindows = windows.value.filter(w =>
                        w.id !== currentWindow.value.id &&
                        w.left === currentWindow.value.left
                    );

                    // 找到与右侧窗口同一侧的其他窗口（右侧窗口）- 只基于left值判断
                    const rightSideWindows = windows.value.filter(w =>
                        w.id !== rightNeighbor.id &&
                        w.left === rightNeighbor.left
                    );

                    // 更新左侧同一侧的其他窗口宽度
                    sameSideWindows.forEach(window => {
                        window.width = newCurrentWidth;
                    });

                    // 更新右侧同一侧的其他窗口宽度和位置
                    rightSideWindows.forEach(window => {
                        window.width = rightNeighbor.width;
                        window.left = rightNeighbor.left;
                    });

                    // 直接将dragStartX和dragStartY设置为当前鼠标位置，确保下一次计算准确
                    dragStartX.value = event.clientX;
                    dragStartY.value = event.clientY;
                }

                // 跳过默认更新，因为我们已经手动更新了
                return;
            } else {
                // 没有右侧相邻窗口，直接调整当前窗口
                newWidth = Math.max(280, resizeStartWidth.value + deltaX);
            }
        }

        if (direction.includes('left')) {
            // 左侧边界调整：调整当前窗口宽度和位置，同时调整左侧相邻窗口和同一侧的其他窗口

            // 找到左侧相邻窗口
            const leftNeighbor = otherWindows.find(w => {
                // 计算垂直重叠百分比
                const overlapTop = Math.max(currentWindow.value.top, w.top);
                const overlapBottom = Math.min(currentWindow.value.top + currentWindow.value.height, w.top + w.height);
                const overlapHeight = Math.max(0, overlapBottom - overlapTop);
                const overlapPercentage = overlapHeight / Math.min(currentWindow.value.height, w.height);

                return Math.abs((w.left + w.width) - currentWindow.value.left) < 5 &&
                    overlapPercentage > 0.5;
            });

            if (leftNeighbor) {
                // 不再额外应用平滑因子
                if (deltaX !== 0) {
                    // 计算当前窗口的新左侧位置
                    let newLeft = currentWindow.value.left + deltaX;

                    // 计算左侧窗口的最小宽度
                    const minLeftWidth = 280;

                    // 计算当前窗口的最小左侧位置（左侧窗口宽度不能小于最小值）
                    const minCurrentLeft = leftNeighbor.left + minLeftWidth;

                    // 计算当前窗口的最大左侧位置（当前窗口宽度不能小于最小值）
                    const maxCurrentLeft = currentWindow.value.left + currentWindow.value.width - 280;

                    // 确保当前窗口的新左侧位置在合理范围内
                    newLeft = Math.max(minCurrentLeft, Math.min(newLeft, maxCurrentLeft));

                    // 计算左侧位置变化量
                    const leftChange = newLeft - currentWindow.value.left;

                    if (leftChange !== 0) {
                        // 更新当前窗口的位置和宽度
                        currentWindow.value.left = newLeft;
                        currentWindow.value.width = currentWindow.value.width - leftChange;

                        // 更新左侧窗口的宽度，保持其右侧边缘与当前窗口左侧边缘对齐
                        leftNeighbor.width = leftNeighbor.width + leftChange;
                        // 左侧窗口的左侧位置保持不变

                        // 找到与当前窗口同一侧的其他窗口（右侧窗口）- 只基于left值判断
                        const sameSideWindows = windows.value.filter(w =>
                            w.id !== currentWindow.value.id &&
                            w.left === currentWindow.value.left
                        );

                        // 找到与左侧窗口同一侧的其他窗口（左侧窗口）- 只基于left值判断
                        const leftSideWindows = windows.value.filter(w =>
                            w.id !== leftNeighbor.id &&
                            w.left === leftNeighbor.left
                        );

                        // 更新右侧同一侧的其他窗口位置和宽度
                        sameSideWindows.forEach(window => {
                            window.left = newLeft;
                            window.width = currentWindow.value.width;
                        });

                        // 更新左侧同一侧的其他窗口宽度
                        leftSideWindows.forEach(window => {
                            window.width = leftNeighbor.width;
                            // 左侧窗口的左侧位置保持不变
                        });

                        // 直接将dragStartX和dragStartY设置为当前鼠标位置，确保下一次计算准确
                        dragStartX.value = event.clientX;
                        dragStartY.value = event.clientY;
                    }
                }

                // 跳过默认更新，因为我们已经手动更新了
                return;
            } else {
                // 没有左侧相邻窗口，直接调整当前窗口
                // 计算当前窗口的新宽度和左侧位置
                newLeft = resizeStartLeft.value + deltaX;
                newWidth = resizeStartWidth.value - deltaX;

                // 确保新宽度不小于最小宽度
                newWidth = Math.max(280, newWidth);
                // 确保新左侧位置不小于0
                newLeft = Math.max(0, newLeft);
            }
        }

        if (direction.includes('bottom')) {
            // 底部边界调整
            newHeight = resizeStartHeight.value + deltaY;

            // 找到底部相邻窗口
            const bottomNeighbor = otherWindows.find(w => {
                // 计算水平重叠百分比
                const overlapLeft = Math.max(currentWindow.value.left, w.left);
                const overlapRight = Math.min(currentWindow.value.left + currentWindow.value.width, w.left + w.width);
                const overlapWidth = Math.max(0, overlapRight - overlapLeft);
                const overlapPercentage = overlapWidth / Math.min(currentWindow.value.width, w.width);

                return Math.abs(w.top - (currentWindow.value.top + currentWindow.value.height)) < 5 &&
                    overlapPercentage > 0.5;
            });

            if (bottomNeighbor) {
                // 不再额外应用平滑因子
                if (deltaY !== 0) {
                    // 计算当前窗口的新高度和底部窗口的新高度
                    const newCurrentHeight = currentWindow.value.height + deltaY;
                    const newBottomHeight = bottomNeighbor.height - deltaY;

                    // 确保两侧窗口都不小于最小高度
                    if (newCurrentHeight >= 180 && newBottomHeight >= 180) {
                        // 更新当前窗口高度
                        currentWindow.value.height = newCurrentHeight;
                        // 调整底部窗口高度
                        bottomNeighbor.height = newBottomHeight;
                        // 确保底部窗口上边缘与当前窗口下边缘对齐
                        bottomNeighbor.top = currentWindow.value.top + currentWindow.value.height;
                    } else if (newCurrentHeight < 180) {
                        // 当前窗口高度不足，限制当前窗口最小高度，调整底部窗口
                        const heightChange = 180 - currentWindow.value.height;
                        currentWindow.value.height = 180;
                        bottomNeighbor.height = bottomNeighbor.height + heightChange;
                        bottomNeighbor.top = currentWindow.value.top + 180;
                    } else {
                        // 底部窗口高度不足，限制底部窗口最小高度，调整当前窗口
                        const heightChange = 180 - bottomNeighbor.height;
                        bottomNeighbor.height = 180;
                        currentWindow.value.height = currentWindow.value.height + heightChange;
                        bottomNeighbor.top = currentWindow.value.top + currentWindow.value.height;
                    }

                    // 直接将dragStartX和dragStartY设置为当前鼠标位置，确保下一次计算准确
                    dragStartX.value = event.clientX;
                    dragStartY.value = event.clientY;
                }

                // 跳过默认更新
                return;
            } else {
                // 没有底部相邻窗口，直接调整当前窗口
                newHeight = Math.max(180, newHeight);
            }
        }

        if (direction.includes('top')) {
            // 顶部边界调整
            // 计算新的顶部位置
            const newTopPos = resizeStartTop.value + deltaY;
            // 确保新顶部位置不小于0
            const constrainedTop = Math.max(0, newTopPos);
            // 计算高度变化
            const heightChange = constrainedTop - resizeStartTop.value;

            // 找到顶部相邻窗口
            const topNeighbor = otherWindows.find(w => {
                // 计算水平重叠百分比
                const overlapLeft = Math.max(currentWindow.value.left, w.left);
                const overlapRight = Math.min(currentWindow.value.left + currentWindow.value.width, w.left + w.width);
                const overlapWidth = Math.max(0, overlapRight - overlapLeft);
                const overlapPercentage = overlapWidth / Math.min(currentWindow.value.width, w.width);

                return Math.abs((w.top + w.height) - currentWindow.value.top) < 5 &&
                    overlapPercentage > 0.5;
            });

            if (topNeighbor) {
                // 不再额外应用平滑因子
                if (heightChange !== 0) {
                    // 计算顶部窗口的新高度和位置
                    const newTopWindowHeight = topNeighbor.height + heightChange;
                    const newTopWindowTop = topNeighbor.top + heightChange;

                    // 确保顶部窗口不小于最小高度
                    if (newTopWindowHeight >= 180) {
                        // 更新顶部窗口高度和位置
                        topNeighbor.height = newTopWindowHeight;
                        topNeighbor.top = newTopWindowTop;
                        // 更新当前窗口顶部位置和高度
                        currentWindow.value.top = currentWindow.value.top + heightChange;
                        currentWindow.value.height = currentWindow.value.height - heightChange;
                    } else {
                        // 限制顶部窗口高度，确保不小于最小高度
                        topNeighbor.height = 180;
                        // 计算当前窗口的新顶部位置
                        const newCurrentTop = topNeighbor.top + topNeighbor.height;
                        // 更新当前窗口位置和高度
                        currentWindow.value.top = newCurrentTop;
                        currentWindow.value.height = resizeStartTop.value + resizeStartHeight.value - newCurrentTop;
                    }

                    // 直接将dragStartX和dragStartY设置为当前鼠标位置，确保下一次计算准确
                    dragStartX.value = event.clientX;
                    dragStartY.value = event.clientY;
                }

                // 跳过默认更新
                return;
            } else {
                // 没有顶部相邻窗口，直接调整当前窗口
                newTop = constrainedTop;
                newHeight = resizeStartHeight.value - heightChange;
                // 确保新高度不小于最小高度
                newHeight = Math.max(180, newHeight);
            }
        }

        // 限制在容器内
        if (direction.includes('right')) {
            // 右侧调整：确保不超过容器宽度
            const maxWidth = containerRect.width - newLeft;
            newWidth = Math.min(newWidth, maxWidth);
        }

        if (direction.includes('bottom')) {
            // 底部调整：确保不超过容器高度
            const maxHeight = containerRect.height - newTop;
            newHeight = Math.min(newHeight, maxHeight);
        }

        // 更新窗口属性
        currentWindow.value.left = newLeft;
        currentWindow.value.top = newTop;
        currentWindow.value.width = newWidth;
        currentWindow.value.height = newHeight;

        // 直接将dragStartX和dragStartY设置为当前鼠标位置，确保下一次计算准确
        // 这种方式最直接，不会有累积误差
        dragStartX.value = event.clientX;
        dragStartY.value = event.clientY;

        // 更新resizeStart值为当前窗口的新值
        resizeStartWidth.value = newWidth;
        resizeStartHeight.value = newHeight;
        resizeStartLeft.value = newLeft;
        resizeStartTop.value = newTop;
    }
};

// 鼠标释放事件处理
const handleMouseUp = () => {
    if (isResizing.value && currentWindow.value) {
        currentWindow.value.resizing = false;
    }

    // 清除边界检测计时器
    if (snapTimer) {
        clearTimeout(snapTimer);
        snapTimer = null;
        currentSnapZone = null;
    }

    isDragging.value = false;
    isResizing.value = false;
    currentWindow.value = null;
    resizeDirection.value = '';
};

onMounted(() => {
    // 初始化时更新时间,每一秒钟刷新一次
    updateTime();
    setInterval(updateTime, 1000);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    // 同步utils实例的编辑模式状态
    if (typeof window !== 'undefined' && window.utils) {
        isEditMode.value = window.utils.getEditMode();
    }

    // 存储到全局，便于MonitorCanvas调用
    if (typeof window !== 'undefined') {
        window.openContainerInfoWindow = openContainerInfoWindow;
        window.openEquipmentInfoWindow = openEquipmentInfoWindow;
    }

    // 添加初始窗口
    // addWindow('browser');
});

// 组件卸载时移除事件监听
onUnmounted(() => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
});
</script>

<style scoped>
.container {
    width: 100%;
    height: 100vh;
    display: flex;
    flex-direction: column;
    background-color: white;
    color: white;
}

.header {
    padding: 0;
    background-color: #ffffff;
    border-bottom: 2px solid #cd3e3a;
    position: relative;
    width: 100%;
    height: 4%;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

/* 导航栏样式 */
.nav-bar {
    display: flex;
    align-items: center;
    height: 100%;
    margin-left: 10px;
}

/* 导航项样式 */
.nav-item {
    padding: 0 15px;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #333;
    cursor: pointer;
    transition: all 0.2s ease;
    font-size: 14px;
    font-weight: 500;
}

/* 导航项激活状态 */
.nav-item.active {
    background-color: #cd3e3a;
    color: white;
    border-radius: 4px 4px 0 0;
}

/* 导航项悬停效果 */
.nav-item:hover {
    background-color: #f0f0f0;
}

.nav-item.active:hover {
    background-color: #cd3e3a;
    color: white;
}

/* 子header样式 */
.subheader {
    padding: 0 15px;
    background-color: #f8f8f8;
    border-bottom: 1px solid #e0e0e0;
    position: relative;
    width: 100%;
    height: 8%;
    display: flex;
    align-items: center;
    justify-content: flex-start;
}

/* 子header内容样式 */
.subheader-content {
    color: #333;
    font-size: 14px;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 20px;
    width: 100%;
}

.subheader-content-home, .subheader-content-settings {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    cursor: pointer;
    padding: 10px 16px;
    border-radius: 4px;
    transition: all 0.2s ease;
    text-align: center;
    background-color: transparent;
}

/* 悬停效果 */
.subheader-content-home:hover, .subheader-content-settings:hover {
    background-color: #e8e8e8;
}

.body {
    flex: 1;
    background-color: #f0f0f0;
    /* 浅灰色背景，与header白色背景形成对比 */
}

.header-time {
    color: #a91f24;
    font-size: 12px;
    font-weight: 500;
    background: rgba(255, 255, 255, 0.1);
    padding: 4px 10px;
    border-radius: 15px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    letter-spacing: 0.3px;
    margin-right: 5px;
    position: static;
    right: 0px;
}

/* 窗口容器样式 */
.windows-container {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
}

/* 窗口样式 */
.window {
    position: absolute;
    background: white;
    border-radius: 8px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: 1px solid #e0e0e0;
    min-width: 280px;
    min-height: 180px;
    z-index: 1;
    color: #333;
}

.window.active {
    box-shadow: 0 15px 40px rgba(205, 62, 58, 0.4);
    z-index: 10;
}

/* 窗口头部样式 */
.window-header {
    padding: 2px 2px;
    background: #f8f8f8;
    border-bottom: 1px solid #e0e0e0;
    display: flex;
    justify-content: space-between;
    align-items: center;
    cursor: move;
    user-select: none;
}

.window-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    font-size: 0.8rem;
}

.window-title i {
    color: #cd3e3a;
}

/* 窗口控制按钮样式 */
.window-controls {
    display: flex;
    gap: 6px;
}

.window-btn {
    width: 28px;
    height: 28px;
    border-radius: 5px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #f0f0f0;
    border: none;
    color: #666;
    cursor: pointer;
    transition: all 0.2s ease;
}

.window-btn:hover {
    background: #e0e0e0;
}

.window-btn.close:hover {
    background: #ff4757;
    color: white;
}

.window-btn.minimize:hover {
    background: #ffa502;
    color: white;
}

.window-btn.maximize:hover {
    background: #2ed573;
    color: white;
}

/* 窗口内容样式 */
.window-content {
    flex: 1;
    overflow: hidden;
    font-size: 0.9rem;
    position: relative;
}

.window-content h3 {
    color: #cd3e3a;
    margin-bottom: 10px;
    font-size: 1.1rem;
}

.window-content p {
    line-height: 1.5;
    color: #666;
    margin-bottom: 10px;
}

/* 调整大小的边框 */
.resize-border {
    position: absolute;
    z-index: 20;
    display: none;
}

/* 边框可见时显示 */
.windows-container.show-borders .resize-border {
    display: block;
}

/* 边框方向样式 */
.resize-border.top {
    cursor: n-resize;
}

.resize-border.bottom {
    cursor: s-resize;
}

.resize-border.left {
    cursor: w-resize;
}

.resize-border.right {
    cursor: e-resize;
}

.resize-border.top-left {
    cursor: nw-resize;
}

.resize-border.top-right {
    cursor: ne-resize;
}

.resize-border.bottom-left {
    cursor: sw-resize;
}

.resize-border.bottom-right {
    cursor: se-resize;
}

/* 边框调整可视化 */
.window.resizing {
    border: 2px dashed rgba(205, 62, 58, 0.7);
}

/* 最小化状态 */
.window.minimized {
    height: 45px;
    min-height: 0;
    overflow: hidden;
    border-radius: 8px 8px 0 0;
}

/* 最小化状态下隐藏内容区域 */
.window.minimized .window-content {
    display: none;
}

/* 最小化状态下隐藏调整大小的边框 */
.window.minimized .resize-border {
    display: none !important;
}

/* 最大化状态 */
.window.maximized {
    border-radius: 0;
}
</style>