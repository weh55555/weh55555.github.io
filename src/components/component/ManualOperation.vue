<template>
    <div class="manual-operation-container">
                
        <div class="manual-operation-content">
            <!-- 入库操作 -->
            <div class="operation-card">
                <div class="operation-card-header">
                    <h4>入库操作</h4>
                </div>
                <div class="operation-card-body">
                    <div class="form-item">
                        <span class="form-label">容器编号：</span>
                        <el-input v-model="containerId" style="width: 200px" readonly />
                    </div>
                    <div class="form-item">
                        <span class="form-label">巷道编号：</span>
                        <el-select v-model="InBoundlocation.aisleNo" style="width: 200px" placeholder="请选择巷道编号" @click="refreshShelfOptions">
                            <el-option
                                v-for="option in shelfOptions"
                                :key="option"
                                :label="option"
                                :value="option"
                            />
                        </el-select>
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
                    <div class="form-item">
                        <span class="form-label">观看视角：</span>
                        <el-radio-group v-model="viewMode">
                            <el-radio label="orbit">轨道视角</el-radio>
                            <el-radio label="follow">箱子第一视角</el-radio>
                        </el-radio-group>
                    </div>
                    <div class="form-actions">
                        <el-button type="primary" @click="handleConfirm('storage')">确定</el-button>
                    </div>
                </div>
            </div>
            
            <!-- 出库操作 -->
            <div class="operation-card">
                <div class="operation-card-header">
                    <h4>出库操作</h4>
                </div>
                <div class="operation-card-body">
                    <div class="form-item">
                        <span class="form-label">巷道编号：</span>
                        <el-select v-model="OutBoundlocation.aisleNo" style="width: 200px" placeholder="请选择巷道编号" @click="refreshShelfOptions">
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
                                :label="option"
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
                    <div class="form-item">
                        <span class="form-label">观看视角：</span>
                        <el-radio-group v-model="viewMode">
                            <el-radio label="orbit">轨道视角</el-radio>
                            <el-radio label="follow">箱子第一视角</el-radio>
                        </el-radio-group>
                    </div>
                    <div class="form-actions">
                        <el-button type="primary" @click="handleConfirm('outStorage')">确定</el-button>
                    </div>
                </div>
            </div>
            
            <!-- 随机占位 -->
            <div class="operation-card">
                <div class="operation-card-header">
                    <h4>随机占位</h4>
                </div>
                <div class="operation-card-body">
                    <div class="form-item">
                        <span class="form-label">巷道编号：</span>
                        <el-select v-model="randomOccupancyForm.aisleNos" style="width: 200px" placeholder="请选择巷道编号" multiple @click="refreshShelfOptions">
                            <el-option
                                v-for="option in shelfOptions"
                                :key="option"
                                :label="option"
                                :value="option"
                            />
                        </el-select>
                    </div>
                    <div class="form-item">
                        <span class="form-label">箱数量：</span>
                        <el-input v-model="randomOccupancyForm.boxCount" style="width: 200px" placeholder="请输入箱数量" type="number" min="1" />
                    </div>
                    <div class="form-item">
                        <span class="form-label">状态：</span>
                        <el-select v-model="randomOccupancyForm.state" style="width: 200px" placeholder="请选择状态">
                            <el-option label="无库存" value="1" />
                            <el-option label="占用" value="2" />
                            <el-option label="预约" value="3" />
                            <el-option label="故障" value="4" />
                        </el-select>
                    </div>
                    <div class="form-actions">
                        <el-button type="primary" @click="handleRandomOccupancy">确定</el-button>
                    </div>
                </div>
            </div>
            
            <!-- 生成库位 -->
            <div class="operation-card">
                <div class="operation-card-header">
                    <h4>生成库位</h4>
                </div>
                <div class="operation-card-body">
                    <div class="form-item">
                        <span class="form-label">JSON配置：</span>
                        <el-input
                            v-model="generatePositionForm.jsonConfig"
                            type="textarea"
                            :rows="6"
                            style="width: 400px"
                            placeholder="请输入JSON格式的库位配置"
                        />
                    </div>
                    <div class="form-actions">
                        <el-button @click="formatJSON">JSON格式化</el-button>
                        <el-button type="primary" @click="generatePositions">确定</el-button>
                    </div>
                </div>
            </div>
        </div>
    </div>
    
    <!-- 消息提示组件 -->
    <MessageToast 
        :show="message.show"
        :text="message.text"
        :type="message.type"
        @close="message.show = false"
    />
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import MessageToast from '@/components/systemComponent/MessageToast.vue'
import { getAllShelfKeys, getShelfById } from '@/three/manger/shelfManager'
import { commandHandlers } from '@/three/webSocket/handlers'

defineProps({
    data: {
        type: Object,
        default: () => ({})
    }
})

const emit = defineEmits(['close'])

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

// 随机占位表单
const randomOccupancyForm = ref({
    aisleNos: [],
    boxCount: 1,
    state: '2' // 默认状态为占用
})

// 生成库位表单
const generatePositionForm = ref({
    jsonConfig: ''
})

// 消息提示状态
const message = ref({
    show: false,
    text: '',
    type: 'info'
})

// 显示消息
const showMessage = (text, type = 'info') => {
    message.value.text = text;
    message.value.type = type;
    message.value.show = true;
    setTimeout(() => {
        message.value.show = false;
    }, 3000);
};

// 已生成的箱号集合，用于确保不重复
const generatedContainerIds = new Set()

// 使用对象存储不同localDestination对应的num值
const numByDestination = {
    'S01': 1,
    'S02': 1,
    'S03': 1,
    'S04': 1
};

// 本地对话框可见性状态
const localVisibleStorage = ref(false)
const localVisibleOutStorage = ref(false)
const localVisibleCargoGoods = ref(false)
const localVisibleRandomOccupancy = ref(false)
// 已选择的库位集合，用于确保不重复选择同一个库位
const selectedPositions = new Set();

// 容器编号计数器
let containerCounter = 1
// 初始化容器编号和任务号
let { newContainerId, newTaskId } = generateNewIds()
let containerId = newContainerId
let taskId = newTaskId

// 观看视角选择
const viewMode = ref('orbit') // 默认轨道视角

// 组件加载时获取巷道编号选项
onMounted(() => {
    shelfOptions.value = getAllShelfKeys()
})

// 刷新货架选项
function refreshShelfOptions() {
    shelfOptions.value = getAllShelfKeys();
}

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

// 生成新的容器编号和任务号
function generateNewIds() {
    // 获取今日的日期，作为容器编号和任务号
    const now = new Date()
    const month = (now.getMonth() + 1).toString().padStart(2, '0')
    const day = now.getDate().toString().padStart(2, '0')
    
    const dateStr = month + day
    const suffix = containerCounter.toString().padStart(2, '0')
    
    return {
        newContainerId: "1" + dateStr + "0" + suffix,
        newTaskId: "1" + dateStr + "1" + suffix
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
        console.error('执行堆垛机任务失败:', error)
        showMessage('执行堆垛机任务失败', 'error')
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
        console.error('执行机械臂任务失败:', error)
        showMessage('执行机械臂任务失败', 'error')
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
        const x = parseFloat(shelf.disChargePosition.x)
        const y = parseFloat(shelf.disChargePosition.y)
        const z = parseFloat(shelf.disChargePosition.z)
        const gasp2 = commandHandlers.release(stackerEquipmentId, x, y, 2, z)
        await timelineToPromise(gasp2)

        addValueToCargoGoods(aisleNo, localContainerId)
        
        // 异步执行后续动画：容器移动和机械臂动作，不阻塞堆垛机队列
        executePostStackerOutTasks(task).catch(error => {
            console.error('出库后续动画执行错误:', error)
            showMessage('出库后续动画执行错误', 'error')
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

        ElMessage.success(`容器${localContainerId}入库操作完成`)
    }
}

// 执行堆垛机出库任务后的后续动画
async function executePostStackerOutTasks(task) {
    const { localContainerId, localDestination, aisleNo } = task
    
    // 选出所有带有移栽的输送线
    const conveyor = Array.isArray(window.scene?.children) ? window.scene.children.filter(child => child.name === 'rollerConveyor' && child.userData && child.userData.liftTransferFlag === true) : [];

    const routeId = "OutAisleNo"+aisleNo?.toString().padStart(2, '0') || '';
    let realRoute = null;
    const startRoute = Array.isArray(window.allRoute) ? window.allRoute.find(route => route.name === routeId) : null;
    const endRoute = Array.isArray(window.allRoute) ? window.allRoute.find(route => route.name === localDestination) : null;
    if (startRoute && startRoute.type === 'branch' && endRoute && endRoute.type === 'branch') {
        // 寻找主线
        const mainRoute = Array.isArray(window.allRoute) ? window.allRoute.find(route => route.name === startRoute.parentIndex) : null;
        realRoute = calculateRealRoute(startRoute, mainRoute, endRoute);
    }

    // 增加容器移动画面
    const gasp3 = commandHandlers.moveContainerHorizontal(localContainerId, realRoute?.allPoints, conveyor)
    await timelineToPromise(gasp3)

    ElMessage.success(`容器${localContainerId}出库操作完成`)

    // 机械臂执行动作
    let equipmentId = null;
    if (localDestination === 'S04' || localDestination === 'S03') {
        equipmentId = 'R01';
    }else if (localDestination === 'S02' || localDestination === 'S01') {
        equipmentId = 'R02';
    }else {
        return;
    }
    // 使用localDestination对应的num值
    const currentNum = numByDestination[localDestination] || 1;
    
    // 检查currentNum是否大于4
    if (currentNum > 4) {
        showMessage(`当前目标位置 ${localDestination} 的任务数量已达上限（4个），无法继续执行！`, 'error');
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
            showMessage("列、层、排必须为纯数字", 'error');
            return;
        }

        // 验证用户输入是否超出范围
        if (localColumn > maxColumn || localLevel > maxLevel || localRow > maxRow) {
            showMessage(`库位超出范围！最大列：${maxColumn}，最大层：${maxLevel}，最大排：${maxRow}`, 'error');
            return;
        }

        const containerType = 'carton'
        let realRoute = null;
        const routeId = "InAisleNo"+InBoundlocation.value.aisleNo?.toString().padStart(2, '0') || '';
        const matchedRoute = Array.isArray(window.allRoute) ? window.allRoute.find(route => route.name === routeId) : null;
        if (matchedRoute && matchedRoute.type === 'branch') {
            // 寻找主线
            const mainRoute = Array.isArray(window.allRoute) ? window.allRoute.find(route => route.name === matchedRoute.parentIndex) : null;
            realRoute = calculateRealRoute(null, mainRoute, matchedRoute);
        }

        // 第一步：执行添加容器动画（可并行）
        const gasp1 = commandHandlers.addContainer(containerType, localContainerId, localTaskId, realRoute?.allPoints[0])
        await timelineToPromise(gasp1)
        
        // 如果选择了箱子第一视角，在容器创建后自动切换
        if (viewMode.value === 'follow') {
            // 发出事件，通知父组件切换到第一视角
            if (window.utils && window.utils.followObject) {
                window.utils.followObject(localContainerId, { x: -7, y: 12, z: 0 }, 'firstPerson');
                ElMessage.success(`已切换到箱子${localContainerId}的第一视角！`);
            }
        }

        // 选出所有带有移栽的输送线
        const conveyor = Array.isArray(window.scene?.children) ? window.scene.children.filter(child => child.name === 'rollerConveyor' && child.userData && child.userData.liftTransferFlag === true) : [];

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
        console.error('入库动画执行失败:', error)
        showMessage('入库动画执行失败', 'error')
    }
}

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
        
        // 如果选择了箱子第一视角，在出库动画开始前切换
        if (viewMode.value === 'follow') {
            // 发出事件，通知父组件切换到第一视角
            if (window.utils && window.utils.followObject) {
                window.utils.followObject(localContainerId, { x: -7, y: 12, z: 0 }, 'firstPerson');
                ElMessage.success(`已切换到箱子${localContainerId}的第一视角！`);
            }
        }

        // 检验必要参数是否为空
        if (!localContainerId) {
            showMessage('请选择要出库的容器编号！', 'error');
            return;
        }
        if (!localAisleNo) {
            showMessage('请选择巷道编号！', 'error');
            return;
        }
        if (!localDestination) {
            showMessage('请选择目的地！', 'error');
            return;
        }

        const shelf = getShelfById(localAisleNo)
        if (!shelf) {
            showMessage('未找到对应的巷道信息！', 'error');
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
        showMessage('出库动画执行失败', 'error')
    }
}

// 计算真正的路径
const calculateRealRoute = (startBranch = null, mainRoute, endBranch = null) => {
    if (!mainRoute || !mainRoute.points || mainRoute.points.length < 2) {
        showMessage('无效的主线路线', 'error');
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
    // 更新本地状态
    if (type === 'storage') {
        // 增加计数器，用于下一次生成   
        containerCounter++
    } else if (type === 'outStorage') {
        // 在动画执行完成后再重置值
        setTimeout(() => {
            OutBoundlocation.value.aisleNo = null;
            OutBoundlocation.value.containerId = null;
        }, 1000);
    }

    // 执行对应的动画方法
    if (type === 'storage') {
        await storageDialog()
    } else if (type === 'outStorage') {
        await outStorageDialog()
    }
}

// 处理取消按钮点击
const handleCancel = (type) => {
    // 更新本地状态
    if (type === 'storage') {
        localVisibleStorage.value = false
    } else if (type === 'outStorage') {
        localVisibleOutStorage.value = false
        OutBoundlocation.value.aisleNo = null;
        OutBoundlocation.value.containerId = null;
    }
}

// 处理随机占位
async function handleRandomOccupancy() {
    try {
        const { aisleNos, boxCount, state } = randomOccupancyForm.value;
        
        // 验证输入
        if (!aisleNos || aisleNos.length === 0) {
            showMessage('请选择巷道编号！', 'error');
            return;
        }
        
        if (!boxCount || boxCount <= 0) {
            showMessage('请输入有效的箱数量！', 'error');
            return;
        }
        
        if (!state) {
            showMessage('请选择状态！', 'error');
            return;
        }
        
        // 清空已生成的箱号集合和已选择的库位集合，确保每次操作都是独立的
        generatedContainerIds.clear();
        selectedPositions.clear();
        
        let successCount = 0;
        let noStockCount = 0;
        
        // 执行随机占位
        for (let i = 0; i < boxCount; i++) {
            // 随机选择一个巷道
            const randomAisleIndex = Math.floor(Math.random() * aisleNos.length);
            const aisleNo = aisleNos[randomAisleIndex];
            
            // 随机选择库位
            const storagePosition = getRandomStoragePosition(aisleNo);
            if (!storagePosition) {
                noStockCount++;
                continue;
            }
            
            // 生成不重复的箱号
            const containerId = generateUniqueContainerId();
            
            // 生成任务号
            const taskId = `T${Date.now()}${i}`;
            
            // 使用选择的state值
            const stateValue = parseInt(state);
            
            // 调用OCCUPANCY方法
            commandHandlers.executeCommand({
                parameters: {
                    aisleNo,
                    containerId,
                    taskId,
                    containerType: 'carton',
                    state: stateValue,
                    ...storagePosition
                },
                taskType: "OCCUPANCY"
            });
            
            successCount++;
        }
        
        if (successCount > 0 && noStockCount > 0) {
            ElMessage.success(`成功完成${successCount}个随机占位操作，由于无库存，失败${noStockCount}个占位操作！`);
        } else if (successCount > 0) {
            ElMessage.success(`成功完成${successCount}个随机占位操作！`);
        } else if (noStockCount > 0) {
            ElMessage.warning(`所有库位均无库存，无法完成占位操作！`);
        }
    } catch (error) {
        console.error('随机占位操作失败:', error);
        showMessage('随机占位操作失败，请重试！', 'error');
    } finally {
        // 清空已选择的库位集合
        selectedPositions.clear();
    }
}

// 生成不重复的箱号，格式为2开头，后跟7位随机数字
function generateUniqueContainerId() {
    let containerId;
    do {
        // 生成7位随机数字
        const randomPart = Math.floor(1000000 + Math.random() * 9000000).toString();
        // 组合成箱号
        containerId = `2${randomPart}`;
    } while (generatedContainerIds.has(containerId));
    
    // 将生成的箱号添加到集合中，确保不重复
    generatedContainerIds.add(containerId);
    return containerId;
}

// 生成库位唯一标识
function generatePositionKey(aisleNo, level, column, row, depth) {
    return `${aisleNo}-${level}-${column}-${row}-${depth}`;
}

// 随机选择库位，确保库位状态不是 occupied 且未被当前操作选择
function getRandomStoragePosition(aisleNo) {
    const shelf = getShelfById(aisleNo);
    if (!shelf || !shelf.storagePositions) {
        return null;
    }
    
    // 过滤出状态不是 occupied 且未被当前操作选择的库位
    const availablePositions = shelf.storagePositions.filter(pos => {
        const positionKey = generatePositionKey(aisleNo, pos.level, pos.column, pos.row, pos.depth);
        return pos.status !== 'occupied' && !selectedPositions.has(positionKey);
    });
    
    if (availablePositions.length === 0) {
        // 没有可用库位
        return null;
    }
    
    // 随机选择一个可用库位
    const randomIndex = Math.floor(Math.random() * availablePositions.length);
    const selectedPosition = availablePositions[randomIndex];
    
    // 将选择的库位添加到集合中，确保不重复选择
    const positionKey = generatePositionKey(aisleNo, selectedPosition.level, selectedPosition.column, selectedPosition.row, selectedPosition.depth);
    selectedPositions.add(positionKey);

    // console.log('可用空闲库位', availablePositions, '所选库位:', selectedPosition)
    
    return { 
        level: selectedPosition.level, 
        column: selectedPosition.column, 
        row: selectedPosition.row, 
        depth: selectedPosition.depth 
    };
}

function addValueToCargoGoods(key, value) {
     if (!localCargoGoods[key]) {
        localCargoGoods[key] = []; // 初始化数组
    }
    localCargoGoods[key].push(value);
}

// JSON 格式化方法
function formatJSON() {
    try {
        const jsonConfig = generatePositionForm.value.jsonConfig;
        if (!jsonConfig) {
            ElMessage.warning('请输入JSON配置');
            return;
        }
        
        // 尝试解析 JSON
        const parsed = JSON.parse(jsonConfig);
        // 格式化 JSON
        generatePositionForm.value.jsonConfig = JSON.stringify(parsed, null, 2);
        ElMessage.success('JSON格式化成功');
    } catch (error) {
        showMessage('JSON格式错误，请检查输入', 'error');
    }
}

// 生成库位方法
async function generatePositions() {
    try {
        const jsonConfig = generatePositionForm.value.jsonConfig;
        if (!jsonConfig) {
            showMessage('请输入JSON配置', 'error');
            return;
        }
        
        // 验证 JSON 格式
        let config;
        try {
            config = JSON.parse(jsonConfig);
        } catch (error) {
            showMessage('JSON格式错误，请检查输入', 'error');
            return;
        }
        
        commandHandlers.executeCommand(config);
    } catch (error) {
        showMessage('生成库位失败，请重试', 'error');
    }
}
</script>

<style scoped>
.manual-operation-container {
    width: 100%;
    height: 100%;
    padding: 20px;
    background-color: #f0f0f0;
    overflow-y: auto;
}

.manual-operation-header {
    margin-bottom: 20px;
}

.manual-operation-header h3 {
    color: #cd3e3a;
    margin-bottom: 10px;
    font-size: 1.1rem;
}

.manual-operation-content {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.operation-card {
    background-color: white;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
    overflow: hidden;
}

.operation-card-header {
    padding: 15px 20px;
    background-color: #f8f8f8;
    border-bottom: 1px solid #e0e0e0;
}

.operation-card-header h4 {
    color: #333;
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
}

.operation-card-body {
    padding: 20px;
}

.form-item {
    margin-bottom: 15px;
    display: flex;
    align-items: center;
    margin-bottom: 10px;
}

.form-label {
    display: inline-block;
    width: 100px;
    text-align: left;
    margin-right: 10px;
    color: #333;
    font-weight: 500;
}

.form-actions {
    margin-top: 20px;
    display: flex;
    justify-content: flex-end;
    gap: 10px;
}

/* 确保输入框内容左对齐 */
:deep(.el-input__inner) {
    text-align: left;
}

/* 按钮样式 */
:deep(.el-button--primary) {
    background-color: #cd3e3a;
    border-color: #cd3e3a;
}

:deep(.el-button--primary:hover) {
    background-color: #a91f24;
    border-color: #a91f24;
}
</style>