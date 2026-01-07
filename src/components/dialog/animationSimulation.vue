<template>
    <!-- 入库动画弹出框 -->
    <el-dialog v-model="localVisibleStorage" title="入库操作" width="500" @close="handleDialogClose('storage')" :close-on-click-modal="false">
        <template #footer>
            <div class="dialog-footer">
                <div class="form-item">
                    <span class="form-label">容器编号：</span>
                    <el-input v-model="containerId" style="width: 200px" readonly />
                </div>
                <div class="form-item">
                    <span class="form-label">巷道编号：</span>
                    <el-select v-model="InBoundlocation.aisleNo" style="width: 200px" placeholder="请选择巷道编号">
                        <el-option
                            v-for="option in shelfOptions"
                            :key="option"
                            :label="option"
                            :value="option"
                        />
                    </el-select>
                    <!-- <el-input v-model="InBoundlocation.aisleNo" style="width: 200px" placeholder="请输入巷道编号" /> -->
                </div>
                <div class="form-item">
                    <span class="form-label">层：</span>
                    <el-input v-model="InBoundlocation.level" style="width: 200px" placeholder="请输入层" />
                </div>
                <div class="form-item">
                    <span class="form-label">列：</span>
                    <el-input v-model="InBoundlocation.column" style="width: 200px" placeholder="请输入列" />
                </div>
                <div class="form-item">
                    <span class="form-label">排：</span>
                    <el-input v-model="InBoundlocation.row" style="width: 200px" placeholder="请输入排" />
                </div>
                <div style="margin-top: 15px; display: flex; justify-content: flex-end;">
                    <el-button @click="handleCancel('storage')">取消</el-button>
                    <el-button type="primary" @click="handleConfirm('storage')">
                        确定
                    </el-button>
                </div>
            </div>
        </template>
    </el-dialog>

    <!-- 出库动画弹出框 -->
    <el-dialog v-model="localVisibleOutStorage" title="出库操作" width="500" @close="handleDialogClose('outStorage')" :close-on-click-modal="false">
        <template #footer>
            <div class="dialog-footer">
                <div class="form-item">
                    <span class="form-label">巷道编号：</span>
                    <el-select v-model="OutBoundlocation.aisleNo" style="width: 200px" placeholder="请选择巷道编号">
                        <el-option
                            v-for="option in shelfOptions"
                            :key="option"
                            :label="option"
                            :value="option"
                        />
                    </el-select>
                </div>
                <div class="form-item">
                    <span class="form-label">容器编号：</span>
                    <el-select v-model="OutBoundlocation.containerId" style="width: 200px" placeholder="请选择容器编号">
                        <el-option
                            v-for="option in containerOptions"
                            :key="option"
                            :label="option.containerId"
                            :value="option"
                        />
                    </el-select>
                </div>
                <div class="form-item">
                    <span class="form-label">层：</span>
                    <el-input v-model="OutBoundlocation.level" style="width: 200px" readonly />
                </div>
                <div class="form-item">
                    <span class="form-label">列：</span>
                    <el-input v-model="OutBoundlocation.column" style="width: 200px" readonly />
                </div>
                <div class="form-item">
                    <span class="form-label">排：</span>
                    <el-input v-model="OutBoundlocation.row" style="width: 200px" readonly />
                </div>
                <div class="form-item">
                    <span class="form-label">目的地：</span>
                    <el-select v-model="OutBoundlocation.destination" style="width: 200px" placeholder="请选择目的地">
                        <el-option label="机械臂码垛区1" value="S01" />
                        <el-option label="机械臂码垛区2" value="S02" />
                        <el-option label="机械臂码垛区3" value="S03" />
                        <el-option label="机械臂码垛区4" value="S04" />
                        <el-option label="人工码垛区1" value="S05" />
                        <el-option label="人工码垛区2" value="S06" />
                    </el-select>
                </div>
                <div style="margin-top: 15px; display: flex; justify-content: flex-end;">
                    <el-button @click="handleCancel('outStorage')">取消</el-button>
                    <el-button type="primary" @click="handleConfirm('outStorage')">
                        确定
                    </el-button>
                </div>
            </div>
        </template>
    </el-dialog>

</template>

<script setup>
import { ref, defineProps, defineEmits, watch, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { getAllShelfKeys, getShelfById } from '@/three/manger/shelfManager'
import { commandHandlers } from '@/three/webSocket/handlers'
import { getDeviceById } from "@/three/manger/equipmentManager";

// 定义属性
const props = defineProps({
    scene: {
        type: Object,
        required: false
    },
    visible: {
        type: Object,
        required: true
    },
    formData: {
        type: Object,
        required: true
    },
    allRoute: {
        type: Object,
        required: true
    }
})

const InBoundlocation = ref({
    aisleNo: null,
    level: null,
    column: null,
    row: null,
    containerId: null,
})
const OutBoundlocation = ref({
    aisleNo: null,
    level: null,
    column: null,
    row: null,
    containerId: null,
    destination: null,
})
const localCargoGoods = {}

// 堆垛机任务队列，按堆垛机ID分组，每个堆垛机独立队列
// Key: stackerEquipmentId, Value: Array of tasks
const stackerTaskQueues = {}
// Key: stackerEquipmentId, Value: boolean (当前是否正在执行)
const stackerExecutingStatus = {}

// 机械臂任务队列，按机械臂ID分组，每个机械臂独立队列
// Key: roboticArmEquipmentId, Value: Array of tasks
const roboticArmTaskQueues = {}
// Key: roboticArmEquipmentId, Value: boolean (当前是否正在执行)
const roboticArmExecutingStatus = {}

// 巷道编号下拉选项
const shelfOptions = ref([])

// 容器编号下拉选项
const containerOptions = ref([])

// 定义事件
const emit = defineEmits(['update:visible', 'confirm', 'cancel', 'animation-complete', 'animation-error'])

// 本地对话框可见性状态
const localVisibleStorage = ref(props.visible.storage)
const localVisibleOutStorage = ref(props.visible.outStorage)
const localVisibleCargoGoods = ref(props.visible.cargoGoods)

// 容器编号计数器
let containerCounter = 1
// 初始化容器编号和任务号
let { newContainerId, newTaskId } = generateNewIds()
let containerId = newContainerId
let taskId = newTaskId

// 组件加载时获取巷道编号选项
onMounted(() => {
    shelfOptions.value = getAllShelfKeys()
})

// 监听巷道编号变化，更新容器编号选项
watch(
    () => OutBoundlocation.value.aisleNo,
    (newAisleNo) => {
        // 重置容器编号
        OutBoundlocation.value.containerId = null;
        
        if (newAisleNo) {
            // 根据巷道编号获取巷道信息
            const shelf = getShelfById(newAisleNo);
            if (shelf && shelf.storagePositions) {
                // 过滤出状态为occupied的存储位置，并获取其containerId
                const occupiedPositions = shelf.storagePositions.filter(pos => pos.status === 'occupied');
                containerOptions.value = occupiedPositions.map(pos => pos.containerId).filter(Boolean);
            } else {
                containerOptions.value = [];
            }
        } else {
            containerOptions.value = [];
        }
    }
)

// 监听容器编号变化，更新对应的层、列、排
watch(
    () => OutBoundlocation.value.containerId,
    (newContainerId) => {
        if (newContainerId && OutBoundlocation.value.aisleNo) {
            // 根据巷道编号获取巷道信息
            const shelf = getShelfById(OutBoundlocation.value.aisleNo);
            if (shelf && shelf.storagePositions) {
                // 找到对应的存储位置
                const position = shelf.storagePositions.find(pos => pos.containerId === newContainerId);
                if (position) {
                    // 更新层、列、排
                    OutBoundlocation.value.level = position.level;
                    OutBoundlocation.value.column = position.column;
                    OutBoundlocation.value.row = position.row;
                }
            }
        }
    }
)

// 监听props.visible变化，更新本地状态
watch(
    () => props.visible,
    (newVisible) => {
        localVisibleStorage.value = newVisible.storage
        localVisibleOutStorage.value = newVisible.outStorage
        localVisibleCargoGoods.value = newVisible.cargoGoods
        
        // 当对话框打开时，更新巷道编号选项
        if (newVisible.storage || newVisible.outStorage || newVisible.cargoGoods) {
            shelfOptions.value = getAllShelfKeys()
        }
        
        // 当入库对话框打开时，生成新的容器编号
        if (newVisible.storage) {
            // 生成新的容器编号和任务号
            const { newContainerId, newTaskId } = generateNewIds()
            containerId = newContainerId
            taskId = newTaskId
        }
    },
    { deep: true }
)

// 监听本地状态变化，通知父组件
watch(
    localVisibleStorage,
    (newVal) => {
        emit('update:visible', { ...props.visible, storage: newVal })
    }
)

watch(
    localVisibleOutStorage,
    (newVal) => {
        emit('update:visible', { ...props.visible, outStorage: newVal })
    }
)

watch(
    localVisibleCargoGoods,
    (newVal) => {
        emit('update:visible', { ...props.visible, cargoGoods: newVal })
    }
)

function addValueToCargoGoods(key, value) {
     if (!localCargoGoods[key]) {
        localCargoGoods[key] = []; // 初始化数组
    }
    localCargoGoods[key].push(value);
}

// 生成新的容器编号和任务号
function generateNewIds() {
    // 获取今日的日期，作为容器编号和任务号
    const now = new Date()
    const month = (now.getMonth() + 1).toString().padStart(2, '0')
    const day = now.getDate().toString().padStart(2, '0')
    
    const dateStr = month + day
    const suffix = containerCounter.toString().padStart(2, '0')
    
    return {
        newContainerId: dateStr + "0" + suffix,
        newTaskId: dateStr + "1" + suffix
    }
}

// 将GSAP时间线转换为Promise的工具函数
function timelineToPromise(timeline) {
    return new Promise((resolve) => {
        if (timeline && typeof timeline.eventCallback === 'function') {
            timeline.eventCallback("onComplete", resolve)
        } else {
            // 如果没有有效的时间线，立即解析
            resolve()
        }
    })
}
        
// 处理堆垛机任务队列 - 按堆垛机ID分组处理
async function processStackerQueue(stackerEquipmentId) {
    // 获取该堆垛机的队列
    const queue = stackerTaskQueues[stackerEquipmentId] || []
    
    // 检查队列是否为空或是否正在执行
    if (stackerExecutingStatus[stackerEquipmentId] || queue.length === 0) {
        return
    }

    stackerExecutingStatus[stackerEquipmentId] = true
    const task = queue.shift()

    // 更新队列引用
    stackerTaskQueues[stackerEquipmentId] = queue

    try {
        await executeStackerTask(task)
    } catch (error) {
        emit('animation-error', 'storage', error)
    }

    stackerExecutingStatus[stackerEquipmentId] = false
    // 继续处理该堆垛机队列中的下一个任务
    processStackerQueue(stackerEquipmentId)
}

// 处理机械臂任务队列 - 按机械臂ID分组处理
async function processRoboticArmQueue(roboticArmEquipmentId) {
    // 获取该机械臂的队列
    const queue = roboticArmTaskQueues[roboticArmEquipmentId] || []
    
    // 检查队列是否为空或是否正在执行
    if (roboticArmExecutingStatus[roboticArmEquipmentId] || queue.length === 0) {
        return
    }

    roboticArmExecutingStatus[roboticArmEquipmentId] = true
    const task = queue.shift()

    // 更新队列引用
    roboticArmTaskQueues[roboticArmEquipmentId] = queue

    try {
        await executeRoboticArmTask(task)
    } catch (error) {
        emit('animation-error', 'outStorage', error)
    }

    roboticArmExecutingStatus[roboticArmEquipmentId] = false
    // 继续处理该机械臂队列中的下一个任务
    processRoboticArmQueue(roboticArmEquipmentId)
}

// 执行单个堆垛机任务
async function executeStackerTask(task) {
    const { stackerEquipmentId, localContainerId, aisleNo, level, column, row, taskType } = task

    const shelf = getShelfById(aisleNo)

    if (taskType === 'outStorage') {
        // 出库任务：先从库位取货，再放到出货位置
        // 执行取货动画
        const levelInt = parseInt(level)
        const columnInt = parseInt(column)
        const rowInt = parseInt(row)
        const gasp1 = commandHandlers.pickupByPosition(stackerEquipmentId, aisleNo, localContainerId, levelInt, columnInt, rowInt)
        await timelineToPromise(gasp1)

        // 执行放货动画
        const x = parseInt(shelf.disChargePosition.x)
        const y = parseInt(shelf.disChargePosition.y)
        const z = parseInt(shelf.disChargePosition.z)
        const gasp2 = commandHandlers.release(stackerEquipmentId, x, y, 2, z)
        await timelineToPromise(gasp2)

        addValueToCargoGoods(aisleNo, localContainerId)
        
        // 异步执行后续动画：容器移动和机械臂动作，不阻塞堆垛机队列
        executePostStackerOutTasks(task).catch(error => {
            console.error('出库后续动画执行错误:', error)
            emit('animation-error', 'outStorage', error)
        })
    } else {
        // 入库任务：先从收货位置取货，再放到库位
        // 执行拾取动画
        const x = parseInt(shelf.pickUpPosition.x)
        const y = parseInt(shelf.pickUpPosition.y)
        const z = parseInt(shelf.pickUpPosition.z)
        const gasp1 = commandHandlers.pickup(stackerEquipmentId, localContainerId, x, y, 2, z)
        await timelineToPromise(gasp1)

        // 执行放货动画
        const levelInt = parseInt(level)
        const columnInt = parseInt(column)
        const rowInt = parseInt(row)
        const gasp2 = commandHandlers.releaseByPosition(localContainerId, stackerEquipmentId, aisleNo, levelInt, columnInt, rowInt)
        await timelineToPromise(gasp2)

        // 动画完成后发出事件
        emit('animation-complete', 'storage', localContainerId)
    }
}

// 执行堆垛机出库任务后的后续动画
async function executePostStackerOutTasks(task) {
    const { localContainerId, localDestination, aisleNo } = task
    
    // 选出所有带有移栽的输送线
    const conveyor = Array.isArray(props.scene.children) ? props.scene.children.filter(child => child.name === 'rollerConveyor' && child.userData && child.userData.liftTransferFlag === true) : [];

    const routeId = "OutAisleNo"+aisleNo?.toString().padStart(2, '0') || '';
    let realRoute = null;
    const startRoute = Array.isArray(props.allRoute) ? props.allRoute.find(route => route.name === routeId) : null;
    const endRoute = Array.isArray(props.allRoute) ? props.allRoute.find(route => route.name === localDestination) : null;
    if (startRoute && startRoute.type === 'branch' && endRoute && endRoute.type === 'branch') {
        // 寻找主线
        const mainRoute = Array.isArray(props.allRoute) ? props.allRoute.find(route => route.name === startRoute.parentIndex) : null;
        realRoute = calculateRealRoute(startRoute, mainRoute, endRoute);
    }

    // 增加容器移动画面
    const gasp3 = commandHandlers.moveContainerHorizontal(localContainerId, realRoute?.allPoints, conveyor)
    await timelineToPromise(gasp3)

    // 机械臂执行动作
    let equipmentId = null;
    if (localDestination === 'S04' || localDestination === 'S03') {
        equipmentId = 'R01';
    }else if (localDestination === 'S02' || localDestination === 'S01') {
        equipmentId = 'R02';
    }
    // 使用localDestination对应的num值
    const currentNum = numByDestination[localDestination] || 1;
    
    // 检查currentNum是否大于4
    if (currentNum > 4) {
        ElMessage.error(`当前目标位置 ${localDestination} 的任务数量已达上限（4个），无法继续执行！`);
        return;
    }
    
    const actionId = localDestination + "Pickup" + currentNum.toString().padStart(2, '0') || '';
    // 递增对应localDestination的num值
    numByDestination[localDestination] = currentNum + 1;

    // 创建机械臂任务
    const roboticArmTask = {
        equipmentId,
        actionId,
        localContainerId
    }

    // 将任务添加到对应机械臂的队列中
    if (!roboticArmTaskQueues[equipmentId]) {
        roboticArmTaskQueues[equipmentId] = []
    }
    roboticArmTaskQueues[equipmentId].push(roboticArmTask)
            
    // 处理该机械臂的队列
    processRoboticArmQueue(equipmentId)
}

// 执行单个机械臂任务
async function executeRoboticArmTask(task) {
    const { equipmentId, actionId, localContainerId } = task

    // 执行机械臂动作
    const gasp4 = commandHandlers.gsapSetPose(equipmentId, actionId, localContainerId)
    await timelineToPromise(gasp4)

    // 动画完成后发出事件
    emit('animation-complete', 'outStorage', localContainerId)
}

// 入库动画方法
async function storageDialog() {
    try {
        const localContainerId = containerId;
        const localTaskId = taskId;
        const localAisleNo = InBoundlocation.value.aisleNo;
        const localColumn = InBoundlocation.value.column;
        const localLevel = InBoundlocation.value.level;
        const localRow = InBoundlocation.value.row;

        const shelf = getShelfById(localAisleNo)
        const stackerEquipmentId = shelf.bindedEquipmentId

        const maxColumn = Math.max(...shelf.storagePositions.map(pos => pos.column));
        const maxLevel = Math.max(...shelf.storagePositions.map(pos => pos.level));
        const maxRow = Math.max(...shelf.storagePositions.map(pos => pos.row));

        // 验证输入是否为纯数字
        if (!localColumn || !localLevel || !localRow || 
            !/^\d+$/.test(localColumn) || 
            !/^\d+$/.test(localLevel) || 
            !/^\d+$/.test(localRow)) {
            ElMessage.error("列、层、排必须为纯数字");
            return;
        }

        // 验证用户输入是否超出范围
        if (localColumn > maxColumn || localLevel > maxLevel || localRow > maxRow) {
            ElMessage.error(`库位超出范围！最大列：${maxColumn}，最大层：${maxLevel}，最大排：${maxRow}`);
            return;
        }

        const containerType = 'carton'
        let realRoute = null;
        const routeId = "InAisleNo"+InBoundlocation.value.aisleNo?.toString().padStart(2, '0') || '';
        const matchedRoute = Array.isArray(props.allRoute) ? props.allRoute.find(route => route.name === routeId) : null;
        if (matchedRoute && matchedRoute.type === 'branch') {
            // 寻找主线
            const mainRoute = Array.isArray(props.allRoute) ? props.allRoute.find(route => route.name === matchedRoute.parentIndex) : null;
            realRoute = calculateRealRoute(null, mainRoute, matchedRoute);
        }

        // 第一步：执行添加容器动画（可并行）
        const gasp1 = commandHandlers.addContainer(containerType, localContainerId, localTaskId, realRoute?.allPoints[0])
        await timelineToPromise(gasp1)

        // 选出所有带有移栽的输送线
        const conveyor = Array.isArray(props.scene.children) ? props.scene.children.filter(child => child.name === 'rollerConveyor' && child.userData && child.userData.liftTransferFlag === true) : [];

        // 第二步：增加容器移动画面（可并行）
        const gasp2 = commandHandlers.moveContainerHorizontal(localContainerId, realRoute?.allPoints, conveyor)
        await timelineToPromise(gasp2)

        // 第三步：堆垛机操作加入队列（按堆垛机ID分组，串行执行）
        const stackerTask = {
            stackerEquipmentId,
            localContainerId,
            aisleNo: localAisleNo,
            level: localLevel,
            column: localColumn,
            row: localRow
        }

        // 将任务添加到对应堆垛机的队列中
        if (!stackerTaskQueues[stackerEquipmentId]) {
            stackerTaskQueues[stackerEquipmentId] = []
        }
        stackerTaskQueues[stackerEquipmentId].push(stackerTask)
                
        // 处理该堆垛机的队列
        processStackerQueue(stackerEquipmentId)
    } catch (error) {
        emit('animation-error', 'storage', error)
    }
}
// 使用对象存储不同localDestination对应的num值
const numByDestination = {
    'S01': 1,
    'S02': 1,
    'S03': 1,
    'S04': 1
};
// 出库动画方法
async function outStorageDialog() {
    try {
        // 保存containerId到本地变量，避免并发动画共享同一个变量导致争夺箱子
        const localAisleNo = OutBoundlocation.value.aisleNo;
        const localContainerId = OutBoundlocation.value.containerId;
        const localColumn = OutBoundlocation.value.column;
        const localLevel = OutBoundlocation.value.level;
        const localRow = OutBoundlocation.value.row;
        const localDestination = OutBoundlocation.value.destination;

        // 检验必要参数是否为空
        if (!localContainerId) {
            ElMessage.error('请选择要出库的容器编号！');
            return;
        }
        if (!localAisleNo) {
            ElMessage.error('请选择巷道编号！');
            return;
        }
        if (!localDestination) {
            ElMessage.error('请选择目的地！');
            return;
        }

        const shelf = getShelfById(localAisleNo)
        if (!shelf) {
            ElMessage.error('未找到对应的巷道信息！');
            return;
        }
        const stackerEquipmentId = shelf.bindedEquipmentId

        // 创建堆垛机出库任务
        const stackerTask = {
            stackerEquipmentId,
            localContainerId,
            aisleNo: localAisleNo,
            level: localLevel,
            column: localColumn,
            row: localRow,
            taskType: 'outStorage',
            localDestination
        }

        // 将任务添加到对应堆垛机的队列中
        if (!stackerTaskQueues[stackerEquipmentId]) {
            stackerTaskQueues[stackerEquipmentId] = []
        }
        stackerTaskQueues[stackerEquipmentId].push(stackerTask)
                
        // 处理该堆垛机的队列
        processStackerQueue(stackerEquipmentId)
    } catch (error) {
        console.error('出库动画执行过程中出错:', error)
        emit('animation-error', 'outStorage', error)
    }
}

// 计算真正的路径
const calculateRealRoute = (startBranch = null, mainRoute, endBranch = null) => {
    if (!mainRoute || !mainRoute.points || mainRoute.points.length < 2) {
        ElMessage.error('无效的主线路线');
        return null;
    }

    // 初始化主线的起点和终点
    let mainStart = mainRoute.points[0];
    let mainEnd = mainRoute.points[mainRoute.points.length - 1];

    // 处理起点支线
    let startPoints = [];
    if (startBranch && startBranch.points && startBranch.points.length > 0) {
        // 获取起点支线的所有点
        startPoints = startBranch.points.map(item => item);
        // 获取起点支线的最后一个点
        const startBranchEnd = startBranch.points[startBranch.points.length - 1];
        // 找到主线与起点支线的交点
        mainStart = startBranchEnd;
    }

    // 处理终点支线
    let endPoints = [];
    if (endBranch && endBranch.points && endBranch.points.length > 0) {
        // 获取终点支线的所有点
        endPoints = endBranch.points.map(item => item);
        // 获取终点支线的第一个点
        const endBranchStart = endBranch.points[0];
        // 找到主线与终点支线的交点
        mainEnd = endBranchStart;
    }

    // 找到主线中从mainStart到mainEnd的路径
    const mainPath = extractMainPath(mainRoute, mainStart, mainEnd);

    // 组合所有路径，去掉重复的点
    const allPoints = [];
    if (startPoints.length > 0) {
        allPoints.push(...startPoints);
    }
    if (mainPath.length > 0) {
        // 如果起点支线存在，去掉mainPath的第一个点（与startPoints的最后一个点重复）
        if (startPoints.length > 0) {
            allPoints.push(...mainPath.slice(1));
        } else {
            allPoints.push(...mainPath);
        }
    }
    if (endPoints.length > 0) {
        // 去掉endPoints的第一个点（与mainPath的最后一个点重复）
        allPoints.push(...endPoints.slice(1));
    }

    // 组合所有路径
    const realRoute = {
        startPoints: startPoints,
        mainPath: mainPath,
        endPoints: endPoints,
        allPoints: allPoints
    };

    return realRoute;
};

// 提取主线中从startPoint到endPoint的路径
const extractMainPath = (mainRoute, startPoint, endPoint) => {
    if (!mainRoute || !mainRoute.points || mainRoute.points.length < 2) {
        return [];
    }

    // 计算点到线段的距离
    const pointToSegmentDistance = (point, segmentStart, segmentEnd) => {
        const dx = segmentEnd.x - segmentStart.x;
        const dy = segmentEnd.y - segmentStart.y;
        const dz = segmentEnd.z - segmentStart.z;
        const t = ((point.x - segmentStart.x) * dx + (point.y - segmentStart.y) * dy + (point.z - segmentStart.z) * dz) / (dx*dx + dy*dy + dz*dz);
        const clampedT = Math.max(0, Math.min(1, t));
        const closestPoint = {
            x: segmentStart.x + clampedT * dx,
            y: segmentStart.y + clampedT * dy,
            z: segmentStart.z + clampedT * dz
        };
        const dxClosest = point.x - closestPoint.x;
        const dyClosest = point.y - closestPoint.y;
        const dzClosest = point.z - closestPoint.z;
        return Math.sqrt(dxClosest*dxClosest + dyClosest*dyClosest + dzClosest*dzClosest);
    };

    // 找到startPoint所在的主线段
    let startSegmentIndex = -1;
    let closestStartDistance = Infinity;
    for (let i = 0; i < mainRoute.points.length - 1; i++) {
        const distance = pointToSegmentDistance(startPoint, mainRoute.points[i], mainRoute.points[i+1]);
        if (distance < 2.0 && distance < closestStartDistance) {
            closestStartDistance = distance;
            startSegmentIndex = i;
        }
    }

    // 找到endPoint所在的主线段
    let endSegmentIndex = -1;
    let closestEndDistance = Infinity;
    for (let i = 0; i < mainRoute.points.length - 1; i++) {
        const distance = pointToSegmentDistance(endPoint, mainRoute.points[i], mainRoute.points[i+1]);
        if (distance < 2.0 && distance < closestEndDistance) {
            closestEndDistance = distance;
            endSegmentIndex = i;
        }
    }

    // 处理找不到线段的情况
    if (startSegmentIndex === -1 || endSegmentIndex === -1) {
        return mainRoute.points.map(item => item);
    }

    // 提取主线中从startSegmentIndex到endSegmentIndex的点
    const mainPath = [];
    if (startSegmentIndex <= endSegmentIndex) {
        // 正向提取
        mainPath.push(startPoint); // 添加起点
        for (let i = startSegmentIndex + 1; i <= endSegmentIndex; i++) {
            mainPath.push(mainRoute.points[i]);
        }
        mainPath.push(endPoint); // 添加终点
    } else {
        // 反向提取
        mainPath.push(startPoint); // 添加起点
        for (let i = startSegmentIndex; i > endSegmentIndex; i--) {
            mainPath.push(mainRoute.points[i]);
        }
        mainPath.push(endPoint); // 添加终点
    }

    return mainPath;
};

// 处理确认按钮点击
const handleConfirm = async (type) => {
    emit('confirm', type, props.formData)

    // 更新本地状态
    if (type === 'storage') {
        localVisibleStorage.value = false
        // 增加计数器，用于下一次生成   
        containerCounter++
    } else if (type === 'outStorage') {
        localVisibleOutStorage.value = false
    } else if (type === 'cargoGoods') {
        localVisibleCargoGoods.value = false
    }

    // 执行对应的动画方法
    if (type === 'storage') {
        await storageDialog()
    } else if (type === 'outStorage') {
        await outStorageDialog()
        // 在动画执行完成后再重置值
        OutBoundlocation.value.aisleNo = null;
        OutBoundlocation.value.containerId = null;
    }
}

// 处理取消按钮点击
const handleCancel = (type) => {
    emit('cancel', type)

    // 更新本地状态
    if (type === 'storage') {
        localVisibleStorage.value = false
    } else if (type === 'outStorage') {
        localVisibleOutStorage.value = false
        OutBoundlocation.value.aisleNo = null;
        OutBoundlocation.value.containerId = null;
    }
}

// 处理对话框关闭事件（包括右上角关闭按钮）
const handleDialogClose = (type) => {
    // 由于已经有watch监听本地状态变化，这里只需要更新本地状态即可
    if (type === 'storage') {
        localVisibleStorage.value = false
    } else if (type === 'outStorage') {
        localVisibleOutStorage.value = false
    } else if (type === 'cargoGoods') {
        localVisibleCargoGoods.value = false
    }
}
</script>

<style scoped>
.form-item {
    margin-bottom: 15px;
    display: flex;
    align-items: center;
    margin-bottom: 10px;
}

.form-label {
    display: inline-block;
    width: 80px;
    text-align: left;
    margin-right: 10px;
}

/* 确保输入框内容左对齐 */
:deep(.el-input__inner) {
    text-align: left;
}
</style>