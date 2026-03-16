import * as THREE from "three";
import { getFaultBox, getAllFalutBox, registerFaultBox, unregisterFaultBox } from "../manger/faultManager";
import gsap from 'gsap';
import { getDeviceById, getAllDevices } from "../manger/equipmentManager";
import { getContainer, getAllContainers, getAllGhostBoxes, unregisterContainer } from "../manger/containerManager";
import { getShelfById } from "../manger/shelfManager";
import { ElMessage } from 'element-plus';
import animationManager from '../manger/animationManager';

let containerManager = null;
let scene = null;
let allRoute = null;
// 存储当前报警信息和对应的模型引用
let currentAlarms = {}; // 键: 报警ID (plcId), 值: {cube: THREE.Mesh, sprite: THREE.Sprite, faultDescr: string}
// 存储容器编号与动画编号的映射关系
let containerAnimationMap = new Map(); // 键: 容器编号, 值: 动画编号

export const setContainerManager = (cm) => {
    containerManager = cm;
};

// 设置场景
export const setScene = (newScene) => {
    scene = newScene;
};

// 设置路由
export const setAllRoute = (newAllRoute) => {
    allRoute = newAllRoute;
};

// 空间网格分区 - 用于优化碰撞检测性能
class SpatialGrid {
    constructor(cellSize) {
        this.cellSize = cellSize;
        this.cells = new Map();
    }

    clear() {
        this.cells.clear();
    }

    getKey(x, z) {
        const cellX = Math.floor(x / this.cellSize);
        const cellZ = Math.floor(z / this.cellSize);
        return `${cellX},${cellZ}`;
    }

    insert(container) {
        const pos = container.group.position;
        const key = this.getKey(pos.x, pos.z);
        if (!this.cells.has(key)) {
            this.cells.set(key, []);
        }
        this.cells.get(key).push(container);
    }

    getNearby(container) {
        const pos = container.group.position;
        const nearby = [];
        const cellX = Math.floor(pos.x / this.cellSize);
        const cellZ = Math.floor(pos.z / this.cellSize);

        // 检查周围9个格子（当前格子 + 8个邻居）
        for (let dx = -1; dx <= 1; dx++) {
            for (let dz = -1; dz <= 1; dz++) {
                const key = `${cellX + dx},${cellZ + dz}`;
                const cell = this.cells.get(key);
                if (cell) {
                    nearby.push(...cell);
                }
            }
        }
        return nearby;
    }
}

// 创建空间网格实例，格子大小为最大箱子尺寸的2倍
const spatialGrid = new SpatialGrid(20);

// 预计算网格大小，减少重复计算
const GRID_CELL_SIZE = 20;

async function GENERATEMODEL(commands) {
    try {
        console.log('生成库位配置:', commands)
        
        for (const equipment of commands.Equipments) {
            
            const category = equipment.Category;
            const model = equipment.Model.split('*');
            const rowCount = parseInt(model[0]) || 1;
            const columnCount = parseInt(model[1]) || 1;
            const layerCount = parseInt(model[2]) || 1;
            
            const shelfTypeMap = {
                'ASRS': 'ASRSShelf',
                'RACK': 'palletShelf',
                'SHELF': 'partitionShelf',
                'FLOOR': 'pallet'
            };
            
            // 筛选属于当前设备的 Boxs 数据（通过 OwnerTitle 匹配）
            const equipmentBoxData = (commands.Boxs || []).filter(box => box.OwnerTitle === equipment.Title);
            
            const location = {
                id: equipment.Title,
                shelfType: shelfTypeMap[category] || 'ASRSShelf',
                belongName: equipment.Title,
                belongDescription: equipment.Title,
                shelfGroupCount: 1,
                columnCount: columnCount,
                layerCount: layerCount,
                depthCount: parseInt(equipment.Deep),
                rowType: rowCount === 1 ? 'single' : 'double',
                locationSpacing: 1,
                groupSpacing: 0,
                locationWidth: equipment.Width / 1000,
                locationHeight: equipment.Height / 1000,
                locationLength: equipment.Length / 1000,
                x: equipment.X,
                z: equipment.Z,
                rotationAngle: equipment.Angle || 0,
                containerCountPerColumn: 1,
                boxData: equipmentBoxData
            };
            
            // 如果是FLOOR类型（pallet），设置堆叠相关参数
            if (category === 'FLOOR') {
                location.stackingMethod = 'overlap';
                location.stackRows = rowCount;
                location.stackColumns = columnCount;
            }
            
            if (window.generateModel) {
                const result = window.generateModel(location);
                if (result && commands.Facility) {
                    setTimeout(() => {
                        if (window.setSaveSceneDefaultName) {
                            window.setSaveSceneDefaultName(commands.Facility);
                        }
                    }, 100);
                }
            } else {
                console.warn('generateModel 函数未定义');
            }
        }
    } catch (error) {
        console.error('GENERATEMODEL 函数执行出错:', error);
        return;
    }
}

async function INBOUND(commands) {
    try {
        const localContainerId = commands.data.containerId;
        const localAisleNo = commands.data.aisleNo;
        const localColumn = parseFloat(commands.data.column);
        const localLevel = parseFloat(commands.data.level);
        const localRow = parseFloat(commands.data.row);
        const stackerPosition = parseFloat(commands.data.stackerPosition);
        const platformLiftHeight = parseFloat(commands.data.platformLiftHeight);
        const forkExtensionLength = parseFloat(commands.data.forkExtensionLength);
        const isLoaded = commands.data.isLoaded;

        // 获取箱子实例
        const container = getContainer(localContainerId);

        // 获取放料位坐标
        const shelf = getShelfById(localAisleNo)
        const stackerEquipmentId = shelf.bindedEquipmentId;
        const equipment = getDeviceById(stackerEquipmentId);

        // 获取对应库位的层、列、排
        const storagePosition = shelf.getStorageWorldPosition(localLevel, localColumn, localRow);

        const task = {
            taskType: "inbound",
            currentStatus: {
                stackerPosition: stackerPosition,
                platformLiftHeight: platformLiftHeight,
                forkExtensionLength: forkExtensionLength,
                isLoaded: isLoaded
            },
            targetParams: {
                pickupParams: {
                    worldX: parseFloat(shelf.pickUpPosition.x),
                    worldHeight: parseFloat(shelf.pickUpPosition.y),
                    worldZ: parseFloat(shelf.pickUpPosition.z),
                    row: 1,
                    box: container.group
                },
                placeParams: {
                    worldX: storagePosition.worldX,
                    worldHeight: storagePosition.worldY,
                    worldZ: storagePosition.worldZ,
                    row: localRow
                }
            },
            baseDuration: 1
        }

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `releaseByPosition_${stackerEquipmentId}_${localContainerId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { equipmentId: stackerEquipmentId, containerId: localContainerId });

        // 正确传入完整的世界坐标信息：排号、x坐标、y坐标、z坐标，确保在旋转情况下也能准确放货
        mainTimeline.add(equipment.executeWCSTask(task));

        return mainTimeline;
    } catch (error) {
        console.error('INBOUND 函数执行出错:', error);
        return;
    }
}

async function OUTBOUND(commands) {
    try {
        const localContainerId = commands.data.containerId;
        const localAisleNo = commands.data.aisleNo;
        const localColumn = parseFloat(commands.data.column);
        const localLevel = parseFloat(commands.data.level);
        const localRow = parseFloat(commands.data.row);
        const stackerPosition = parseFloat(commands.data.stackerPosition);
        const platformLiftHeight = parseFloat(commands.data.platformLiftHeight);
        const forkExtensionLength = parseFloat(commands.data.forkExtensionLength);
        const isLoaded = commands.data.isLoaded;

        // 获取箱子实例
        const container = getContainer(localContainerId);

        // 获取放料位坐标
        const shelf = getShelfById(localAisleNo)
        const stackerEquipmentId = shelf.bindedEquipmentId;
        const equipment = getDeviceById(stackerEquipmentId);

        // 获取对应库位的层、列、排
        const storagePosition = shelf.getStorageWorldPosition(localLevel, localColumn, localRow);

        const task = {
            taskType: "outbound",
            currentStatus: {
                stackerPosition: stackerPosition,
                platformLiftHeight: platformLiftHeight,
                forkExtensionLength: forkExtensionLength,
                isLoaded: isLoaded
            },
            targetParams: {
                pickupParams: {
                    worldX: storagePosition.worldX,
                    worldHeight: storagePosition.worldY,
                    worldZ: storagePosition.worldZ,
                    row: localRow,
                    box: container.group
                },
                placeParams: {
                    worldX: parseFloat(shelf.disChargePosition.x),
                    worldHeight: parseFloat(shelf.disChargePosition.y),
                    worldZ: parseFloat(shelf.disChargePosition.z),
                    row: 2
                }
            },
            baseDuration: 1
        }

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `disChargePosition_${stackerEquipmentId}_${localContainerId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { equipmentId: stackerEquipmentId, containerId: localContainerId });

        // 正确传入完整的世界坐标信息：排号、x坐标、y坐标、z坐标，确保在旋转情况下也能准确放货
        mainTimeline.add(equipment.executeWCSTask(task));

        return mainTimeline;
    } catch (error) {
        console.error('OUTBOUND 函数执行出错:', error);
        return;
    }
}

// 入库运输
async function INCONVEY(commands) {
    // 计算物体出入库到目的巷道的路线，并获取所有的光电标注点
    let realRoute = null;
    const localAisleNo = commands.data.toLocation;
    const routeId = "InAisleNo" + localAisleNo?.toString().padStart(2, '0') || '';
    const matchedRoute = Array.isArray(allRoute) ? allRoute.find(route => route.name === routeId) : null;
    if (matchedRoute && matchedRoute.type === 'branch') {
        // 寻找主线
        const mainRoute = Array.isArray(allRoute) ? allRoute.find(route => route.name === matchedRoute.parentIndex) : null;
        realRoute = calculateRealRoute(null, mainRoute, matchedRoute);
    }

    const allContainers = getAllContainers();
    const nowLocation = commands.data.nowLocation;
    const conveyor = Array.isArray(scene.children) ? scene.children.filter(child => child.name === 'rollerConveyor' && child.userData && child.userData.liftTransferFlag === true) : [];


    // 寻找场景中是否存在同一个容器编号的物体，若存在则移除
    const containerId = commands.data.containerId;
    const container = getContainer(containerId);
    if (container) {
        // 筛选出料箱当前位置以及之后所有光电的标注点
        let filteredLightElectrics = [];
        if (Array.isArray(realRoute.allPoints.lightElectrics)) {
            // 找到nowLocation在lightElectrics数组中的索引
            const nowLocationIndex = realRoute.allPoints.lightElectrics.findIndex(route => route.id === nowLocation);
            if (nowLocationIndex !== -1) {
                // 从nowLocation索引开始，截取数组的剩余部分
                filteredLightElectrics = realRoute.allPoints.lightElectrics.slice(nowLocationIndex);
            } else {
                // 如果找不到nowLocation，使用完整的lightElectrics数组
                filteredLightElectrics = [...realRoute.allPoints.lightElectrics];
            }
        }

        // 获取所有光电的标注点
        const allFalutBox = getAllFalutBox();

        // 提取filteredLightElectrics中的所有id，形成Set，方便快速查找
        const filteredLightElectricIds = new Set(filteredLightElectrics.map(item => item.id));

        // 检查料箱未来的路径是否有异常光电
        const hasFaultInFiltered = allFalutBox.some(faultBox => {
            const faultId = faultBox?.id;
            return faultId && filteredLightElectricIds.has(faultId);
        });

        let matchedConveyor = null;
        if (!hasFaultInFiltered) {
            // 获取nowLocation对应的lightElectric
            const lightElectric = Array.isArray(realRoute.allPoints.lightElectrics) ? realRoute.allPoints.lightElectrics.find(route => route.id === nowLocation) : null;

            // 判断3D模型的容器位置是否在光电反馈的实际位置之后
            if (lightElectric) {
                const isPointOnSegment = (point, segmentStart, segmentEnd, tolerance = 1) => {
                    // 计算向量
                    const v1 = { x: segmentEnd.x - segmentStart.x, y: segmentEnd.y - segmentStart.y, z: segmentEnd.z - segmentStart.z };
                    const v2 = { x: point.x - segmentStart.x, y: point.y - segmentStart.y, z: point.z - segmentStart.z };

                    // 计算点到线段起点的距离
                    const distToStart = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);

                    // 计算线段长度
                    const segmentLength = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);

                    // 如果点到起点的距离大于线段长度，不在线段上
                    if (distToStart > segmentLength + tolerance) {
                        return false;
                    }

                    // 计算点到线段的距离
                    const crossProduct = {
                        x: v1.y * v2.z - v1.z * v2.y,
                        y: v1.z * v2.x - v1.x * v2.z,
                        z: v1.x * v2.y - v1.y * v2.x
                    };

                    const distToSegment = Math.sqrt(
                        crossProduct.x * crossProduct.x +
                        crossProduct.y * crossProduct.y +
                        crossProduct.z * crossProduct.z
                    ) / segmentLength;

                    // 如果点到线段的距离小于容差，认为在线段上
                    return distToSegment <= tolerance;
                };

                // 查找包含lightElectric.position的线段
                let targetSegmentIndex = -1;
                const allPoints = realRoute.allPoints;
                for (let i = 0; i < allPoints.length - 1; i++) {
                    if (isPointOnSegment(lightElectric.position, allPoints[i], allPoints[i + 1])) {
                        targetSegmentIndex = i;
                        break;
                    }
                }

                // 查找容器所在的线段
                let containerSegmentIndex = -1;
                for (let i = 0; i < allPoints.length - 1; i++) {
                    if (isPointOnSegment(container.group.position, allPoints[i], allPoints[i + 1])) {
                        containerSegmentIndex = i;
                        if (Array.isArray(conveyor)) {
                            matchedConveyor = conveyor.find(item => {
                                if (item && item.userData) {
                                    return item.userData.liftTransferFlagUUid === allPoints[i + 1].uuid;
                                }
                                return false;
                            });
                        } else if (conveyor && conveyor.userData) {
                            if (conveyor.userData.liftTransferFlagUUid === allPoints[i + 1].uuid) {
                                matchedConveyor = conveyor;
                            }
                        }
                        break;
                    }
                }

                // 如果容器所在的线段在nowLocation所在线段之后，直接返回
                if (containerSegmentIndex !== -1 && targetSegmentIndex !== -1 && containerSegmentIndex > targetSegmentIndex) {
                    return;
                }

                // 如果容器和nowLocation在同一段线段上，再判断方向
                if (targetSegmentIndex !== -1 && containerSegmentIndex === targetSegmentIndex) {
                    // 获取线段的起点和终点
                    const segmentStart = allPoints[targetSegmentIndex];
                    const segmentEnd = allPoints[targetSegmentIndex + 1];

                    // 计算线段的方向向量（从start到end）
                    const segmentDirection = {
                        x: segmentEnd.x - segmentStart.x,
                        y: segmentEnd.y - segmentStart.y,
                        z: segmentEnd.z - segmentStart.z
                    };

                    // 计算容器位置相对于lightElectric.position的向量
                    const containerVector = {
                        x: container.group.position.x - lightElectric.position.x,
                        y: container.group.position.y - lightElectric.position.y,
                        z: container.group.position.z - lightElectric.position.z
                    };

                    // 计算向量点积，判断方向是否一致
                    const dotProduct = segmentDirection.x * containerVector.x + segmentDirection.y * containerVector.y + segmentDirection.z * containerVector.z;

                    // 如果点积为正，说明容器在nowLocation前方，直接返回
                    if (dotProduct > 0) {
                        return;
                    }
                }
            }
        }

        // 从映射表中获取对应的动画编号
        const animationId = containerAnimationMap.get(containerId);
        if (animationId) {
            // 停止对应的整个动画（包括mainTimeline和所有子动画）
            animationManager.stopAnimation(animationId);
            console.log('停止容器动画:', containerId, '动画ID:', animationId);
        } else {
            // 如果映射表中没有找到，使用传统方法停止所有相关动画
            commandHandlers.stopContainerAnimations(containerId);
            console.log('停止容器所有动画:', containerId);
        }

        // 从映射表中移除
        containerAnimationMap.delete(containerId);

        // 如果容器有group属性，从场景中移除容器
        if (container.group) {
            // 从场景中移除容器
            scene.remove(container.group);
            console.log('移除容器:', containerId);
        }

        // 从容器管理器中移除容器
        containerManager.removeContainer(containerId);
        unregisterContainer(containerId);

        // // 只在matchedConveyor存在且有设备实例时，才关闭输送线的移栽动画
        // if (matchedConveyor && matchedConveyor.__equipmentInstance) {
        //     // 停止输送线对象的动画
        //     gsap.killTweensOf(matchedConveyor);
        //     // 如果输送线有group属性，停止group的动画
        //     if (matchedConveyor.group) {
        //         gsap.killTweensOf(matchedConveyor.group);
        //     }
        //     // 停止设备实例的动画
        //     gsap.killTweensOf(matchedConveyor.__equipmentInstance);
        //     // 停止顶升移栽结构
        //     matchedConveyor.__equipmentInstance.deactivateLiftTransfer();
        // }
    }

    const lightElectric = Array.isArray(realRoute.allPoints.lightElectrics) ? realRoute.allPoints.lightElectrics.find(route => route.id === nowLocation) : null;

    // 执行添加容器动画
    const containerType = commands.data.containerType;
    const taskId = commands.data.taskId;
    const gasp1 = commandHandlers.addContainer(containerType, containerId, taskId, lightElectric.position)
    await timelineToPromise(gasp1)

    // 增加容器移动画面,选出所有带有移栽的输送线，计算剩余路径
    realRoute = calculatePathToLocation(lightElectric.position, realRoute);
    const gasp2 = commandHandlers.moveContainerHorizontal(containerId, realRoute?.newPoints, conveyor)
    await timelineToPromise(gasp2)
}

// 库存占位 - 支持批量处理
async function OCCUPANCY(commands) {
    console.log(commands);
    try {
        // 检查是否为批量命令
        if (Array.isArray(commands)) {
            // 按巷道分组处理
            const commandsByAisle = commands.reduce((acc, cmd) => {
                const aisleNo = cmd.parameters.aisleNo;
                if (!acc[aisleNo]) {
                    acc[aisleNo] = [];
                }
                acc[aisleNo].push(cmd);
                return acc;
            }, {});

            // 对每个巷道批量处理
            for (const [aisleNo, aisleCommands] of Object.entries(commandsByAisle)) {
                // 保存容器详细信息
                aisleCommands.forEach(cmd => {
                    if (cmd.data && containerManager) {
                        const containerId = cmd.parameters.containerId;
                        containerManager.setContainerDetails(containerId, cmd.data);
                    }
                });
                await processAisleOccupancy(aisleNo, aisleCommands);
            }
        } else {
            // 单个命令处理
            const aisleNo = commands.data.aisleNo;
            // 保存容器详细信息
            if (commands.data && containerManager) {
                const containerId = commands.parameters.containerId;
                containerManager.setContainerDetails(containerId, commands.data);
            }
            await processAisleOccupancy(aisleNo, [commands]);
        }
    } catch (error) {
        console.error('OCCUPANCY 函数执行出错:', error);
        return;
    }
}

// 状态颜色映射
const stateColorMap = {
    0: null,                           // 无库位/移除
    1: 0xcdcfd2,                       // 空库位（浅灰）
    2: 0x38A8E5,                       // 有库存（蓝色）
    3: 0xfe780e,                       // 有预约/待执行（橙色）
    4: 0xC82909                        // 库位异常/故障（红色）
};

// 处理单个巷道的占位请求
async function processAisleOccupancy(aisleNo, commands) {
    try {
        // 获取巷道信息
        const shelf = getShelfById(aisleNo);
        if (!shelf) {
            console.error(`找不到巷道 ${aisleNo}`);
            return;
        }

        // 收集需要添加和需要更新的容器信息
        const newContainerInfos = [];
        const updateContainerInfos = [];

        for (const cmd of commands) {
            const containerId = cmd.parameters.containerId;
            const taskId = cmd.parameters.taskId;
            const containerType = cmd.parameters.containerType;
            const level = parseInt(cmd.parameters.level);
            const column = parseInt(cmd.parameters.column);
            const row = parseInt(cmd.parameters.row);
            const depth = parseInt(cmd.parameters.depth);
            const state = parseInt(cmd.parameters.state);

            // 获取库位信息
            const storagePosition = shelf.getStorageWorldPosition(level, column, row, depth);
            
            // 获取状态对应的颜色
            const color = stateColorMap[state];

            // 检查容器是否已存在
            const existingContainer = containerManager.getContainerInfo(containerId);

            if (state === 0 || color === null) {
                // state为0或无效状态，移除容器
                if (existingContainer) {
                    containerManager.removeContainer(containerId);
                    shelf.updateStorageStatus(level, column, row, 'empty', null, depth);
                }
                continue;
            }

            if (existingContainer) {
                // 容器已存在，更新状态
                containerManager.updateContainerStatus(containerId, { color });
                updateContainerInfos.push({
                    containerId,
                    state,
                    level,
                    column,
                    row,
                    depth
                });
            } else {
                // 容器不存在，需要添加
                if (containerType === 'carton' && cmd.parameters.needVisualization !== false) {
                    const position = new THREE.Vector3(
                        storagePosition.worldX,
                        storagePosition.worldY,
                        storagePosition.worldZ
                    );

                    let rotation = 0;
                    try {
                        if (shelf.group) {
                            if (typeof shelf.group.getWorldRotation === 'function') {
                                const worldRotation = new THREE.Euler();
                                shelf.group.getWorldRotation(worldRotation);
                                rotation = worldRotation.y;
                            } else {
                                rotation = shelf.group.rotation.y;
                            }
                            
                            if (shelf.group.parent) {
                                if (typeof shelf.group.parent.getWorldRotation === 'function') {
                                    const parentWorldRotation = new THREE.Euler();
                                    shelf.group.parent.getWorldRotation(parentWorldRotation);
                                    if (rotation === 0) {
                                        rotation = parentWorldRotation.y;
                                    }
                                } else {
                                    if (rotation === 0) {
                                        rotation = shelf.group.parent.rotation.y;
                                    }
                                }
                            }
                        }
                    } catch (error) {
                        rotation = Math.PI / 2;
                    }

                    newContainerInfos.push({
                        containerId,
                        taskId,
                        position,
                        rotation,
                        color,
                        opacity: 1,
                        locationId: storagePosition ? storagePosition.locationId : null,
                        level,
                        column,
                        row,
                        depth
                    });
                }
            }
        }

        // 添加新容器
        if (newContainerInfos.length > 0) {
            const containerCountPerColumn = shelf.containerCountPerColumn || 1;
            const containerWidth = shelf.containerLength / containerCountPerColumn * 0.85;
            const containerLength = shelf.containerWidth * 0.85;
            const containerHeight = shelf.containerHeight * 0.85;
            
            try {
                const groupId = `aisle_${aisleNo}_${Date.now()}`;
                containerManager.addInstancedCartonContainers(groupId, newContainerInfos, {
                    length: containerLength,
                    width: containerWidth,
                    height: containerHeight,
                    color: 0xedcba4
                });
                
                // 更新库位状态
                newContainerInfos.forEach(info => {
                    shelf.updateStorageStatus(info.level, info.column, info.row, 'occupied', info.containerId, info.depth);
                });
            } catch (error) {
                console.error('添加容器失败:', error);
            }
        }
    } catch (error) {
        console.error('processAisleOccupancy 函数执行出错:', error);
        return;
    }
}

// 设备报警
async function ALARM(commands) {
    // 确保commands.data是数组
    const alarmDataList = Array.isArray(commands.data) ? commands.data : [commands.data];

    // 分别处理不同类型的设备报警
    const conveyorAlarms = alarmDataList.filter(alarm => alarm.equipmentType === 'CONVEYOR');

    if (conveyorAlarms.length > 0) {
        // 获取CONVEYOR类型的所有报警plcId集合
        const conveyorAlarmIds = new Set(conveyorAlarms.map(item => item.plcId));

        // 1.1 处理CONVEYOR类型的新增和更新报警
        conveyorAlarms.forEach(alarm => {
            const plcId = alarm.plcId;
            const faultDescr = alarm.faultDescr;

            // 检查故障管理器中是否存在该plcId
            const existingFaultBox = getFaultBox(plcId);

            if (!existingFaultBox) {
                // 不存在，创建新的故障模型
                createAndRegisterAlarmModel(plcId, faultDescr);
            } else {
                // 存在，更新故障描述
                updateAlarmModel(plcId, faultDescr);
            }
        });

        // 1.2 处理CONVEYOR类型的减少报警：移除不在新报警列表中的模型
        const allFaultBoxes = getAllFalutBox();
        // 遍历故障管理器中的所有故障模型
        allFaultBoxes.forEach(faultBox => {
            // 确保faultBox有id属性
            const faultId = faultBox?.id;
            if (faultId && !conveyorAlarmIds.has(faultId)) {
                // 从场景中移除并注销
                removeAndUnregisterAlarmModel(faultId);
            }
        });

        // 1.3 额外检查：确保currentAlarms中的模型也与新报警列表保持一致
        Object.keys(currentAlarms).forEach(plcId => {
            if (!conveyorAlarmIds.has(plcId)) {
                removeAndUnregisterAlarmModel(plcId);
            }
        });
    }

    const asrsAlarms = alarmDataList.filter(alarm => alarm.equipmentType === 'ASRS');

    if (asrsAlarms.length > 0) {
        // 按equipmentId分组处理报警
        const asrsAlarmsByEquipment = {};
        asrsAlarms.forEach(alarm => {
            if (!asrsAlarmsByEquipment[alarm.equipmentId]) {
                asrsAlarmsByEquipment[alarm.equipmentId] = [];
            }
            asrsAlarmsByEquipment[alarm.equipmentId].push(alarm);
        });

        // 遍历每个设备的报警列表
        Object.keys(asrsAlarmsByEquipment).forEach(equipmentId => {
            const equipmentAlarms = asrsAlarmsByEquipment[equipmentId];

            // 检查是否有nodeValue为1的故障
            const hasActiveFaults = equipmentAlarms.some(alarm => alarm.nodeValue === '1');

            // 获取所有nodeValue为1的faultDescr，并用;拼接
            const activeFaultDescriptions = equipmentAlarms
                .filter(alarm => alarm.nodeValue === '1')
                .map(alarm => alarm.faultDescr)
                .join('; ');

            // 获取堆垛机模型实例
            const asrsDevice = getDeviceById(equipmentId);
            if (asrsDevice) {
                // 设置设备的故障描述
                asrsDevice.faultDescriptions = null;
                asrsDevice.faultDescriptions = activeFaultDescriptions;

                // 根据是否有活动故障设置指示灯
                if (hasActiveFaults) {
                    // 使用第一个活动故障的mode
                    const activeAlarm = equipmentAlarms.find(alarm => alarm.nodeValue === '1');
                    asrsDevice.setIndicatorLight(0xff0000, 0xFFFFFF, activeAlarm.mode);
                } else {
                    asrsDevice.setIndicatorLight(0xFFFFFF, 0xFFFFFF, "static");
                    // 清除故障描述
                    asrsDevice.faultDescriptions = '';
                }
            } else {
                console.log(`未找到ID为${equipmentId}的堆垛机模型实例`);
            }
        });

    }
}

// 实时状态更新
async function REALTIME_STATUS(commands) {
    // 确保commands.data是数组
    const statusDataList = Array.isArray(commands.data) ? commands.data : [commands.data];

    // 遍历所有设备的实时状态
    statusDataList.forEach(statusData => {
        const equipmentId = statusData.equipmentId;
        const equipment = getDeviceById(equipmentId);

        if (equipment) {
            // 停止该设备的所有动画
            commandHandlers.stopEquipmentAnimations(equipmentId);

            try {
                // 调整参数名，确保与设备期望的参数名一致
                const adjustedStatusData = { ...statusData };

                // // 设备类型特定的参数调整
                // if (equipment.equipmentType === 'ASRS') {
                //     // 提升式堆垛机参数调整
                //     if (statusData.liftHeight !== undefined && adjustedStatusData.platformLiftHeight === undefined) {
                //         adjustedStatusData.platformLiftHeight = statusData.liftHeight;
                //     }
                //     if (statusData.armPosition !== undefined && adjustedStatusData.forkExtensionLength === undefined) {
                //         adjustedStatusData.forkExtensionLength = statusData.armPosition;
                //     }
                // }

                // 调用设备的实时状态更新方法
                equipment.updateRealTimeStatus(adjustedStatusData);
            } catch (error) {
                console.error(`设备${equipmentId}实时状态更新失败:`, error);
            }

        } else {
            console.error(`未找到ID为${equipmentId}的设备模型实例`);
        }
    });
}

// 创建报警模型并注册到故障管理器
function createAndRegisterAlarmModel(plcId, faultDescr) {
    // 查找对应的lightElectric信息
    let foundLightElectric = null;
    allRoute.forEach(route => {
        route.lightElectrics.forEach(lightElectric => {
            if (lightElectric.id === plcId) {
                foundLightElectric = lightElectric;
            }
        });
    });

    if (foundLightElectric) {
        // 创建红色透明正方体作为光电标记
        const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
        const cubeMaterial = new THREE.MeshBasicMaterial({
            color: 0xff0000, // 红色
            transparent: true,
            opacity: 0.5
        });
        const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
        cube.position.copy(foundLightElectric.position);

        // 创建文字纹理，显示报警信息
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 64;
        context.fillStyle = 'rgba(0, 0, 0, 0.8)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = 'white';
        context.font = '48px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(`${faultDescr}`, canvas.width / 2, canvas.height / 2);

        // 创建Sprite纹理
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;

        // 创建Sprite
        const spriteMaterial = new THREE.SpriteMaterial({
            map: texture,
            transparent: true
        });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.position.set(foundLightElectric.position.x, foundLightElectric.position.y + 1.2, foundLightElectric.position.z);
        sprite.scale.set(4, 1, 1);

        // 添加到场景
        scene.add(cube);
        scene.add(sprite);

        // 存储模型引用，用于后续更新和移除
        currentAlarms[plcId] = {
            cube: cube,
            sprite: sprite,
            faultDescr: faultDescr
        };

        // 注册到故障管理器，确保faultBox有id属性
        const faultBox = {
            cube: cube,
            sprite: sprite,
            id: plcId // 确保faultBox有id属性，值为plcId
        };
        registerFaultBox(plcId, faultBox);
    }
}

// 更新报警模型的故障描述
function updateAlarmModel(plcId, newFaultDescr) {
    const alarmData = currentAlarms[plcId];
    if (alarmData) {
        // 检查故障描述是否有变化
        if (alarmData.faultDescr !== newFaultDescr) {
            // 更新存储的故障描述
            alarmData.faultDescr = newFaultDescr;

            // 更新Sprite的文字
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.width = 256;
            canvas.height = 64;
            context.fillStyle = 'rgba(0, 0, 0, 0.8)';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = 'white';
            context.font = '48px Arial';
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(`${newFaultDescr}`, canvas.width / 2, canvas.height / 2);

            // 创建新纹理
            const texture = new THREE.CanvasTexture(canvas);
            texture.needsUpdate = true;

            // 释放旧纹理资源
            if (alarmData.sprite.material.map) {
                alarmData.sprite.material.map.dispose();
            }

            // 更新纹理
            alarmData.sprite.material.map = texture;
        }
    }
}

// 移除报警模型并从故障管理器注销
function removeAndUnregisterAlarmModel(plcId) {
    // 获取模型引用
    const alarmData = currentAlarms[plcId];

    if (alarmData) {
        // 从场景中移除模型
        scene.remove(alarmData.cube);
        scene.remove(alarmData.sprite);

        // 释放资源
        alarmData.cube.geometry.dispose();
        alarmData.cube.material.dispose();
        if (alarmData.sprite.material.map) {
            alarmData.sprite.material.map.dispose();
        }
        alarmData.sprite.material.dispose();

        // 从本地存储删除
        delete currentAlarms[plcId];
    }

    // 从故障管理器获取并移除模型
    const faultBox = getFaultBox(plcId);
    if (faultBox) {
        // 移除场景中的模型（如果有的话）
        if (faultBox.cube) scene.remove(faultBox.cube);
        if (faultBox.sprite) scene.remove(faultBox.sprite);

        // 从故障管理器注销
        unregisterFaultBox(plcId);
    }
}

// 计算从物体当前位置到目的位置的路径
const calculatePathToLocation = (nowLocation, realRoute) => {
    if (!realRoute || !realRoute.allPoints || realRoute.allPoints.length < 2) {
        return realRoute;
    }

    const { allPoints } = realRoute;
    let newPoints = [];

    // 计算点到线段的距离，判断点是否在线段上
    const isPointOnSegment = (point, segmentStart, segmentEnd, tolerance = 1) => {
        // 计算向量
        const v1 = { x: segmentEnd.x - segmentStart.x, y: segmentEnd.y - segmentStart.y, z: segmentEnd.z - segmentStart.z };
        const v2 = { x: point.x - segmentStart.x, y: point.y - segmentStart.y, z: point.z - segmentStart.z };

        // 计算点到线段起点的距离
        const distToStart = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);

        // 计算线段长度
        const segmentLength = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);

        // 如果点到起点的距离大于线段长度，不在线段上
        if (distToStart > segmentLength + tolerance) {
            return false;
        }

        // 计算点到线段的距离
        const crossProduct = {
            x: v1.y * v2.z - v1.z * v2.y,
            y: v1.z * v2.x - v1.x * v2.z,
            z: v1.x * v2.y - v1.y * v2.x
        };

        const distToSegment = Math.sqrt(
            crossProduct.x * crossProduct.x +
            crossProduct.y * crossProduct.y +
            crossProduct.z * crossProduct.z
        ) / segmentLength;

        // 如果点到线段的距离小于容差，认为在线段上
        return distToSegment <= tolerance;
    };

    // 遍历所有线段，找到包含nowLocation的线段
    for (let i = 0; i < allPoints.length - 1; i++) {
        const segmentStart = allPoints[i];
        const segmentEnd = allPoints[i + 1];

        if (isPointOnSegment(nowLocation, segmentStart, segmentEnd)) {
            // 生成剩余路径：当前位置 + 线段终点 + 后续所有点
            newPoints.push(nowLocation);
            newPoints.push(...allPoints.slice(i + 1));
            break;
        }
    }

    // 如果没有找到包含nowLocation的线段，使用原始路径
    if (newPoints.length === 0) {
        newPoints = [...allPoints];
    }

    // 将newPoints添加到realRoute中
    realRoute.newPoints = newPoints;

    // 处理lightElectrics数据，确保newPoints也有对应的lightElectrics属性
    if (allPoints.lightElectrics) {
        realRoute.newPoints.lightElectrics = [...allPoints.lightElectrics];
    }

    return realRoute;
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
    // 初始化lightElectrics数组属性
    allPoints.lightElectrics = [];

    if (startPoints.length > 0) {
        allPoints.push(...startPoints);
        if (startBranch.lightElectrics) {
            allPoints.lightElectrics.push(...startBranch.lightElectrics);
        }
    }
    if (mainPath.length > 0) {
        // 如果起点支线存在，去掉mainPath的第一个点（与startPoints的最后一个点重复）
        if (startPoints.length > 0) {
            allPoints.push(...mainPath.slice(1));
        } else {
            allPoints.push(...mainPath);
        }
        if (mainRoute.lightElectrics) {
            allPoints.lightElectrics.push(...mainRoute.lightElectrics);
        }
    }
    if (endPoints.length > 0) {
        // 去掉endPoints的第一个点（与mainPath的最后一个点重复）
        allPoints.push(...endPoints.slice(1));
        if (endBranch.lightElectrics) {
            allPoints.lightElectrics.push(...endBranch.lightElectrics);
        }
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
        const t = ((point.x - segmentStart.x) * dx + (point.y - segmentStart.y) * dy + (point.z - segmentStart.z) * dz) / (dx * dx + dy * dy + dz * dz);
        const clampedT = Math.max(0, Math.min(1, t));
        const closestPoint = {
            x: segmentStart.x + clampedT * dx,
            y: segmentStart.y + clampedT * dy,
            z: segmentStart.z + clampedT * dz
        };
        const dxClosest = point.x - closestPoint.x;
        const dyClosest = point.y - closestPoint.y;
        const dzClosest = point.z - closestPoint.z;
        return Math.sqrt(dxClosest * dxClosest + dyClosest * dyClosest + dzClosest * dzClosest);
    };

    // 找到startPoint所在的主线段
    let startSegmentIndex = -1;
    let closestStartDistance = Infinity;
    for (let i = 0; i < mainRoute.points.length - 1; i++) {
        const distance = pointToSegmentDistance(startPoint, mainRoute.points[i], mainRoute.points[i + 1]);
        if (distance < 2.0 && distance < closestStartDistance) {
            closestStartDistance = distance;
            startSegmentIndex = i;
        }
    }

    // 找到endPoint所在的主线段
    let endSegmentIndex = -1;
    let closestEndDistance = Infinity;
    for (let i = 0; i < mainRoute.points.length - 1; i++) {
        const distance = pointToSegmentDistance(endPoint, mainRoute.points[i], mainRoute.points[i + 1]);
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

// 命令队列管理器
const commandQueueManager = {
    // 命令队列
    queues: {
        OCCUPANCY: [],
        INBOUND: [],
        OUTBOUND: [],
        INCONVEY: [],
        ALARM: [],
        REALTIME_STATUS: [],
        GENERATEMODEL: []
    },
    // 是否正在处理
    isProcessing: false,
    // 批量大小
    batchSize: 100,
    // 处理间隔（毫秒）
    processingInterval: 100,

    // 添加命令到队列
    addCommand(cmd) {
        if (this.queues[cmd.taskType]) {
            this.queues[cmd.taskType].push(cmd);
        }
    },

    // 开始处理队列
    startProcessing() {
        if (this.isProcessing) {
            return;
        }

        this.isProcessing = true;
        this.processQueues();
    },

    // 处理队列
    async processQueues() {
        try {
            // 处理 OCCUPANCY 命令队列
            await this.processQueue("OCCUPANCY");

            // 处理其他命令队列
            const otherTaskTypes = ["INBOUND", "OUTBOUND", "INCONVEY", "ALARM", "REALTIME_STATUS", "GENERATEMODEL"];
            for (const taskType of otherTaskTypes) {
                await this.processQueue(taskType);
            }
        } catch (error) {
            console.error("处理命令队列时出错:", error);
        } finally {
            this.isProcessing = false;
            
            // 检查是否还有命令需要处理
            const hasCommands = Object.values(this.queues).some(queue => queue.length > 0);
            if (hasCommands) {
                // 延迟一段时间后再次处理
                setTimeout(() => this.startProcessing(), this.processingInterval);
            }
        }
    },

    // 处理单个队列
    async processQueue(taskType) {
        const queue = this.queues[taskType];
        if (!queue || queue.length === 0) {
            return;
        }

        // 批量处理命令
        while (queue.length > 0) {
            // 取出一批命令
            const batch = queue.splice(0, this.batchSize);
            
            if (taskType === "OCCUPANCY") {
                // 对于OCCUPANCY命令，批量处理
                await OCCUPANCY(batch);
            } else {
                // 对于其他命令，并行处理
                const promises = batch.map(cmd => {
                    switch (taskType) {
                        case "INBOUND":
                            return INBOUND(cmd);
                        case "OUTBOUND":
                            return OUTBOUND(cmd);
                        case "INCONVEY":
                            return INCONVEY(cmd);
                        case "ALARM":
                            return ALARM(cmd);
                        case "REALTIME_STATUS":
                            return REALTIME_STATUS(cmd);
                        case "GENERATEMODEL":
                            return GENERATEMODEL(cmd);  
                        default:
                            return Promise.resolve();
                    }
                });

                // 等待这批命令处理完成
                await Promise.all(promises);
            }
        }
    }
};

export const commandHandlers = {
    // 解析指令执行命令
    executeCommand: (commands) => {
        // 如果commands是数组，遍历处理每个命令
        const commandsList = Array.isArray(commands) ? commands : [commands];

        // 将命令添加到队列
        commandsList.forEach(cmd => {
            commandQueueManager.addCommand(cmd);
        });

        // 开始处理队列
        commandQueueManager.startProcessing();
    },

    // 停止处理队列
    stopProcessing: () => {
        commandQueueManager.isProcessing = false;
    },

    // 清空队列
    clearQueues: () => {
        Object.keys(commandQueueManager.queues).forEach(taskType => {
            commandQueueManager.queues[taskType] = [];
        });
    },

    // 获取队列状态
    getQueueStatus: () => {
        return Object.entries(commandQueueManager.queues).reduce((status, [taskType, queue]) => {
            status[taskType] = queue.length;
            return status;
        }, {});
    },

    // 停止指定容器的所有动画
    stopContainerAnimations: (containerId) => {
        // 查找与该容器相关的所有动画
        const animations = animationManager.findAnimationsByContext({ containerId: containerId });

        // 停止所有相关动画
        animations.forEach(anim => {
            animationManager.stopAnimation(anim.id);
        });
    },

    // 停止指定设备的所有动画
    stopEquipmentAnimations: (equipmentId) => {
        // 查找与该设备相关的所有动画
        const animations = animationManager.findAnimationsByContext({ equipmentId: equipmentId });

        // 停止所有相关动画
        animations.forEach(anim => {
            animationManager.stopAnimation(anim.id);
        });
    },

    // 暂停指定容器的所有动画
    pauseContainerAnimations: (containerId) => {
        // 查找与该容器相关的所有动画
        const animations = animationManager.findAnimationsByContext({ containerId: containerId });

        // 暂停所有相关动画
        animations.forEach(anim => {
            animationManager.pauseAnimation(anim.id);
        });
    },

    // 暂停指定设备的所有动画
    pauseEquipmentAnimations: (equipmentId) => {
        // 查找与该设备相关的所有动画
        const animations = animationManager.findAnimationsByContext({ equipmentId: equipmentId });

        // 暂停所有相关动画
        animations.forEach(anim => {
            animationManager.pauseAnimation(anim.id);
        });
    },

    // 恢复指定容器的所有动画
    resumeContainerAnimations: (containerId) => {
        // 查找与该容器相关的所有动画
        const animations = animationManager.findAnimationsByContext({ containerId: containerId });

        // 恢复所有相关动画
        animations.forEach(anim => {
            animationManager.resumeAnimation(anim.id);
        });
    },

    // 恢复指定设备的所有动画
    resumeEquipmentAnimations: (equipmentId) => {
        // 查找与该设备相关的所有动画
        const animations = animationManager.findAnimationsByContext({ equipmentId: equipmentId });

        // 恢复所有相关动画
        animations.forEach(anim => {
            animationManager.resumeAnimation(anim.id);
        });
    },

    // 堆垛机放货
    release: (equipmentId, x, y, row, z) => {
        const equipment = getDeviceById(equipmentId);

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `release_${equipmentId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { equipmentId: equipmentId });

        mainTimeline.add(equipment.gsapPlaceTo(row, x, y, z)); // 放到 y=6
        return mainTimeline;
    },

    // 堆垛机取货
    pickup: (equipmentId, containerId, x, y, row, z) => {
        const equipment = getDeviceById(equipmentId);

        const container = getContainer(containerId);

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `pickup_${equipmentId}_${containerId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { equipmentId: equipmentId, containerId: containerId });

        mainTimeline.add(equipment.gsapPickupFrom(x, y, container.group, row, z)); // 从 x=5, y=3 取货
        // mainTimeline.add(equipment.gsapMoveTo(15, 1.5), "+=0.5"); // 移动到 x=15
        // mainTimeline.add(equipment.gsapPlaceTo(15, 6), "+=0.5"); // 放到 y=6
        return mainTimeline;
    },

    // 基于层列排的堆垛机取货
    pickupByPosition: (equipmentId, aisloNo, containerId, level, column, row) => {
        const equipment = getDeviceById(equipmentId);
        const shelf = getShelfById(aisloNo);
        const container = getContainer(containerId);

        if (!equipment || !shelf || !container) {
            console.error('设备、货架或容器不存在');
            return;
        }

        // 获取库位世界坐标
        const storagePosition = shelf.getStorageWorldPosition(level, column, row);

        if (!storagePosition || !storagePosition.worldX) {
            console.error('无法获取库位世界坐标');
            return;
        }

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `pickupByPosition_${equipmentId}_${containerId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { equipmentId: equipmentId, containerId: containerId });

        // 传入完整的世界坐标信息，确保在旋转情况下也能准确取货
        mainTimeline.add(equipment.gsapPickupFrom(storagePosition.worldX, storagePosition.worldY, container.group, row, storagePosition.worldZ));

        // 更新库位状态为空
        shelf.updateStorageStatus(level, column, storagePosition.side, 'empty', null);
        return mainTimeline;
    },

    // 基于层列排的堆垛机放货
    releaseByPosition: (containerId, equipmentId, aisloNo, level, column, row) => {
        const equipment = getDeviceById(equipmentId);
        const shelf = getShelfById(aisloNo);

        if (!equipment || !shelf) {
            console.error('设备或货架不存在');
            throw error;
        }

        // 获取库位世界坐标
        const storagePosition = shelf.getStorageWorldPosition(level, column, row);

        if (!storagePosition || !storagePosition.worldX) {
            console.error('无法获取库位世界坐标');
            throw error;
        }

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `releaseByPosition_${equipmentId}_${containerId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { equipmentId: equipmentId, containerId: containerId });

        // 正确传入完整的世界坐标信息：排号、x坐标、y坐标、z坐标，确保在旋转情况下也能准确放货
        mainTimeline.add(equipment.gsapPlaceTo(row, storagePosition.worldX, storagePosition.worldY, storagePosition.worldZ));

        // 更新库位状态为占用
        shelf.updateStorageStatus(level, column, storagePosition.side, 'occupied', containerId);
        return mainTimeline;
    },

    // 输送线顶升移栽升起
    raiseConveyorLiftTransfer: (equipmentId, height) => {
        const equipment = getDeviceById(equipmentId);
        if (equipment && equipment.raiseLiftTransfer) {
            equipment.raiseLiftTransfer(height);
        } else {
            console.error('设备不存在或没有raiseLiftTransfer方法');
        }
    },

    // 输送线顶升移栽下降
    lowerConveyorLiftTransfer: (equipmentId) => {
        const equipment = getDeviceById(equipmentId);
        if (equipment && equipment.lowerLiftTransfer) {
            equipment.lowerLiftTransfer();
        } else {
            console.error('设备不存在或没有lowerLiftTransfer方法');
        }
    },

    // 新增容器
    addContainer: (containerType, containerId, taskId, position) => {
        if (!containerManager) {
            console.error('ContainerManager 未注入');
            return;
        }

        const containerPosition = position instanceof THREE.Vector3
            ? position
            : new THREE.Vector3().copy(position);

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `addContainer_${containerId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { containerId: containerId });

        if (containerType === 'turnoverBox') {
            mainTimeline.add(containerManager.addTurnBoxContainer(containerId, taskId, containerPosition));
        } else if (containerType === 'carton') {
            mainTimeline.add(containerManager.addCartonContainer(containerId, taskId, containerPosition));
        }

        return mainTimeline;
    },

    // 容器移动
    moveContainer: (containerId, x, z, baseDuration) => {

        const container = getContainer(containerId);

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `move_${containerId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { containerId: containerId });

        mainTimeline.add(container.gaspMoveTo(x, z, baseDuration));

        return mainTimeline;
    },

    // 检查位置是否被其他箱子阻挡 - 使用空间网格优化
    // direction参数：箱子的移动方向向量，格式为 {x, z}
    isPositionBlocked: (container, currentPosition, allContainers, direction = null) => {
        let containerLength, containerWidth, containerHeight;

        // 获取容器的真实尺寸，根据不同类型的箱子使用不同的属性名
        if (container.group.name === 'carton') {
            containerLength = container.cartonLength || 6.0;
            containerWidth = container.cartonWidth || 4.0;
            containerHeight = container.cartonHeight || 2.48;
        } else if (container.group.name === 'turnoverBox' || container.group.name === 'turnoverBox') {
            containerLength = container.boxLength || 6.0;
            containerWidth = container.boxWidth || 4.0;
            containerHeight = container.boxHeight || 2.48;
        } else {
            // 默认尺寸，处理其他类型的箱子
            containerLength = 6.0;
            containerWidth = 4.0;
            containerHeight = 2.48;
        }

        const safetyMargin = 1.5;

        const currentPos = currentPosition || container.group.position;

        // 如果没有移动方向，说明是静态检测，不需要检测碰撞
        if (!direction || (direction.x === 0 && direction.z === 0)) {
            return false;
        }

        // 计算容器的前进方向向量
        const forwardDirection = new THREE.Vector2(direction.x, direction.z).normalize();

        // 重新构建空间网格
        spatialGrid.clear();
        for (const c of allContainers) {
            if (c.containerId !== container.containerId) {
                spatialGrid.insert(c);
            }
        }

        // 添加幽灵箱子到空间网格进行检测
        const ghostBoxes = getAllGhostBoxes();
        for (const ghost of ghostBoxes) {
            // 不检查自己（如果自己是幽灵箱子）
            if (container.isGhost && ghost.containerId === container.containerId) {
                continue;
            }
            spatialGrid.insert(ghost);
        }

        // 只检测附近的箱子
        const nearbyContainers = spatialGrid.getNearby(container);

        for (const otherContainer of nearbyContainers) {
            // 获取其他箱子的位置
            const otherPos = otherContainer.group.position;

            // 计算Y轴距离，如果Y轴距离太远，不会发生碰撞
            const yDistance = Math.abs(otherPos.y - currentPos.y);
            if (yDistance > (containerHeight + safetyMargin) / 2) {
                continue;
            }

            // 计算其他箱子的尺寸，根据不同类型的箱子使用不同的属性名
            let otherLength, otherWidth, otherHeight;
            if (otherContainer.isGhost) {
                // 处理幽灵箱子，使用用户数据中的尺寸
                otherLength = otherContainer.group.userData?.length || 6.0;
                otherWidth = otherContainer.group.userData?.width || 4.0;
                otherHeight = otherContainer.group.userData?.height || 2.48;
            } else if (otherContainer.group.name === 'carton') {
                otherLength = otherContainer.cartonLength || 6.0;
                otherWidth = otherContainer.cartonWidth || 4.0;
                otherHeight = otherContainer.cartonHeight || 2.48;
            } else if (otherContainer.group.name === 'turnoverBox') {
                otherLength = otherContainer.boxLength || 6.0;
                otherWidth = otherContainer.boxWidth || 4.0;
                otherHeight = otherContainer.boxHeight || 2.48;
            } else {
                // 默认尺寸，处理其他类型的箱子
                otherLength = 6.0;
                otherWidth = 4.0;
                otherHeight = 2.48;
            }

            // 计算两个箱子中心之间的向量
            const deltaPos = new THREE.Vector2(
                otherPos.x - currentPos.x,
                otherPos.z - currentPos.z
            );

            // 计算移动方向上的投影距离
            const projectedDistance = deltaPos.dot(forwardDirection);

            // 如果投影距离为负，说明其他箱子在当前箱子的后方，不检测碰撞
            if (projectedDistance < 0) {
                continue;
            }

            // 计算垂直于移动方向的横向距离
            const perpendicularDirection = new THREE.Vector2(-forwardDirection.y, forwardDirection.x);
            const perpendicularDistance = Math.abs(deltaPos.dot(perpendicularDirection));

            // 计算移动方向上的最大允许距离
            // 只考虑当前箱子前方的空间，不考虑后方
            const maxProjectedDistance = (containerLength + otherLength) / 2 + safetyMargin;

            // 计算横向最大允许距离
            const maxPerpendicularDistance = (containerWidth + otherWidth) / 2 + safetyMargin;

            // 只有当两个箱子在移动方向上的投影重叠，且横向距离足够近时，才会发生碰撞
            if (projectedDistance < maxProjectedDistance && perpendicularDistance < maxPerpendicularDistance) {
                // 检查Y轴方向是否重叠
                const yOverlap = Math.abs(otherPos.y - currentPos.y) < (containerHeight + otherHeight) / 2 + safetyMargin;

                if (yOverlap) {
                    // 只在移动方向上有重叠且Y轴重叠时，才判定为碰撞
                    return true;
                }
            }
        }
        return false;
    },

    // 检查预测路径上是否有阻挡 - 使用空间网格优化
    isPathBlocked: (container, targetPosition, allContainers) => {
        const containerSize = container.group.userData || { length: 4, width: 3 };
        const containerLength = containerSize.length || 4;
        const containerWidth = containerSize.width || 3;

        const currentPos = container.group.position;
        const safetyMargin = 1.0;
        const checkDistance = Math.max(containerLength, containerWidth) + safetyMargin;

        const moveDirection = {
            x: Math.sign(targetPosition.x - currentPos.x),
            z: Math.sign(targetPosition.z - currentPos.z)
        };

        // 使用空间网格，只检测附近的箱子
        spatialGrid.clear();
        for (const c of allContainers) {
            if (c.containerId !== container.containerId) {
                spatialGrid.insert(c);
            }
        }

        // 添加幽灵箱子到空间网格进行检测
        const ghostBoxes = getAllGhostBoxes();
        for (const ghost of ghostBoxes) {
            if (container.isGhost && ghost.containerId === container.containerId) {
                continue;
            }
            spatialGrid.insert(ghost);
        }

        const nearbyContainers = spatialGrid.getNearby(container);

        for (const otherContainer of nearbyContainers) {
            const otherPos = otherContainer.group.position;
            const dx = otherPos.x - currentPos.x;
            const dz = otherPos.z - currentPos.z;

            const dxAbs = Math.abs(dx);
            const dzAbs = Math.abs(dz);
            const distance = Math.sqrt(dx * dx + dz * dz);

            // 获取其他箱子的尺寸
            let otherLength, otherWidth;
            if (otherContainer.isGhost) {
                // 处理幽灵箱子，使用用户数据中的尺寸
                otherLength = otherContainer.group.userData?.length || 4;
                otherWidth = otherContainer.group.userData?.width || 3;
            } else {
                const otherSize = otherContainer.group.userData || { length: 4, width: 3 };
                otherLength = otherSize.length || 4;
                otherWidth = otherSize.width || 3;
            }

            // 计算组合宽度和长度，考虑两个箱子的尺寸
            const combinedWidth = (containerWidth + otherWidth) / 2;
            const combinedLength = (containerLength + otherLength) / 2;

            const isXAligned = dxAbs < combinedWidth;
            const isZAligned = dzAbs < combinedLength;

            let isAhead = false;
            if (moveDirection.z !== 0 && dz * moveDirection.z > 0 && dzAbs < checkDistance) {
                isAhead = true;
            }
            if (moveDirection.x !== 0 && dx * moveDirection.x > 0 && dxAbs < checkDistance) {
                isAhead = true;
            }

            if (isAhead && (isXAligned || isZAligned || distance < checkDistance)) {
                return true;
            }
        }
        return false;
    },

    // 水平移动容器
    moveContainerHorizontal: (containerId, points, conveyor = null, baseDuration = 1) => {
        const container = getContainer(containerId);
        const allContainers = getAllContainers();

        const mainTimeline = gsap.timeline();

        // 生成唯一动画ID
        const animationId = `move_${containerId}_${Date.now()}`;

        // 将动画添加到管理器
        animationManager.addAnimation(animationId, mainTimeline, { containerId: containerId });

        // 存储容器编号与动画编号的映射关系
        containerAnimationMap.set(containerId, animationId);

        // 动画完成后移除映射关系
        mainTimeline.eventCallback("onComplete", () => {
            containerAnimationMap.delete(containerId);
        });

        // 动画停止后移除映射关系
        mainTimeline.eventCallback("onKill", () => {
            containerAnimationMap.delete(containerId);
        });

        // 设置动画时间的参数
        const minDuration = 0.5; // 最小动画持续时间
        const maxDuration = 9999; // 最大动画持续时间
        const speedFactor = 0.5; // 速度因子，用于调整动画速度,数值越大，速度越慢
        const liftTransferHeight = 0.5; // 顶升移栽高度，用于调整上升高度

        // 记录上一个匹配的输送线，用于后续执行下降动画
        let previousMatchedConveyor = null;
        let previousMatchedConveyor1 = null;
        let isBlocked = false;

        // 如果没有传入conveyor，从全局scene获取
        if (!conveyor && scene) {
            conveyor = Array.isArray(scene.children) ? scene.children.filter(child => child.name === 'rollerConveyor' && child.userData && child.userData.liftTransferFlag === true) : [];
        }

        // 确保points是数组且至少有两个点
        if (Array.isArray(points) && points.length >= 2) {
            // 遍历所有连续的点对
            for (let i = 0; i < points.length - 1; i++) {
                const currentPoint = points[i];
                const nextPoint = points[i + 1];

                // 计算x、y、z轴上的差值绝对值
                const dx = Math.abs(nextPoint.x - currentPoint.x);
                const dy = Math.abs(nextPoint.y - currentPoint.y);
                const dz = Math.abs(nextPoint.z - currentPoint.z);

                // 找出差值最大的轴
                const maxDiff = Math.max(dx, dy, dz);

                if (maxDiff < 0.6) {
                    continue;
                }

                // 根据差值大小动态计算动画持续时间
                // 差值越大，持续时间越长，模拟真实的输送线传输
                const dynamicDuration = Math.max(
                    minDuration,
                    Math.min(maxDuration, maxDiff * speedFactor + baseDuration)
                );

                let moveTimeline = gsap.timeline();

                let targetX = nextPoint.x;
                let targetZ = nextPoint.z;

                let xMoveTimeline = null;
                let zMoveTimeline = null;

                if (previousMatchedConveyor1) {
                    mainTimeline.add(previousMatchedConveyor1.__equipmentInstance.deactivateLiftTransfer(container, liftTransferHeight), "+=0.2");
                    previousMatchedConveyor1 = null;
                }

                // 计算当前移动段的前进方向
                let moveDirection = { x: 0, z: 0 };
                if (maxDiff === dx) {
                    moveDirection.x = Math.sign(nextPoint.x - currentPoint.x);
                    moveDirection.z = 0;
                    // 创建X轴移动动画
                    xMoveTimeline = container.gsapXMoveTo(targetX, dynamicDuration);
                    // 添加X轴移动的碰撞检测
                    xMoveTimeline.eventCallback("onUpdate", () => {
                        if (!isBlocked) {
                            const currentPos = container.group.position.clone();
                            const blocked = commandHandlers.isPositionBlocked(container, currentPos, allContainers, moveDirection);
                            if (blocked) {
                                isBlocked = true;
                                mainTimeline.pause();
                                waitIntervalId = setInterval(() => {
                                    const currentPos = container.group.position.clone();
                                    if (!commandHandlers.isPositionBlocked(container, currentPos, allContainers, moveDirection)) {
                                        isBlocked = false;
                                        clearInterval(waitIntervalId);
                                        mainTimeline.resume();
                                    }
                                }, 50);
                            }
                        }
                    });
                    moveTimeline.add(xMoveTimeline);
                } else if (maxDiff === dz) {
                    moveDirection.x = 0;
                    moveDirection.z = Math.sign(nextPoint.z - currentPoint.z);
                    // 创建Z轴移动动画
                    zMoveTimeline = container.gsapZMoveTo(targetZ, dynamicDuration);
                    // 添加Z轴移动的碰撞检测
                    zMoveTimeline.eventCallback("onUpdate", () => {
                        if (!isBlocked) {
                            const currentPos = container.group.position.clone();
                            const blocked = commandHandlers.isPositionBlocked(container, currentPos, allContainers, moveDirection);
                            if (blocked) {
                                isBlocked = true;
                                mainTimeline.pause();
                                waitIntervalId = setInterval(() => {
                                    const currentPos = container.group.position.clone();
                                    if (!commandHandlers.isPositionBlocked(container, currentPos, allContainers, moveDirection)) {
                                        isBlocked = false;
                                        clearInterval(waitIntervalId);
                                        mainTimeline.resume();
                                    }
                                }, 50);
                            }
                        }
                    });
                    moveTimeline.add(zMoveTimeline);
                } else {
                    moveDirection.x = Math.sign(nextPoint.x - currentPoint.x);
                    moveDirection.z = Math.sign(nextPoint.z - currentPoint.z);
                    // 创建综合移动动画
                    const gaspMoveAnim = container.gaspMoveTo(targetX, targetZ, dynamicDuration);
                    // 添加综合移动的碰撞检测
                    gaspMoveAnim.eventCallback("onUpdate", () => {
                        if (!isBlocked) {
                            const currentPos = container.group.position.clone();
                            const blocked = commandHandlers.isPositionBlocked(container, currentPos, allContainers, moveDirection);
                            if (blocked) {
                                isBlocked = true;
                                mainTimeline.pause();
                                waitIntervalId = setInterval(() => {
                                    const currentPos = container.group.position.clone();
                                    if (!commandHandlers.isPositionBlocked(container, currentPos, allContainers, moveDirection)) {
                                        isBlocked = false;
                                        clearInterval(waitIntervalId);
                                        mainTimeline.resume();
                                    }
                                }, 50);
                            }
                        }
                    });
                    moveTimeline.add(gaspMoveAnim);
                }

                if (previousMatchedConveyor) {
                    moveTimeline.add(gsap.to(container.group.position, {
                        y: container.group.position.y,
                        duration: 3,
                        ease: 'power1.inOut',
                        onUpdate: () => {
                            // 在下降过程中检测碰撞
                            const currentPos = container.group.position.clone();
                            const blocked = commandHandlers.isPositionBlocked(container, currentPos, allContainers, moveDirection);
                            if (blocked && !isBlocked) {
                                isBlocked = true;
                                mainTimeline.pause();
                                waitIntervalId = setInterval(() => {
                                    const currentPos = container.group.position.clone();
                                    if (!commandHandlers.isPositionBlocked(container, currentPos, allContainers, moveDirection)) {
                                        isBlocked = false;
                                        clearInterval(waitIntervalId);
                                        mainTimeline.resume();
                                    }
                                }, 50);
                            }
                        }
                    }), "<+=0.5");
                }

                mainTimeline.add(moveTimeline);

                if (previousMatchedConveyor) {
                    mainTimeline.add(previousMatchedConveyor.__equipmentInstance.deactivateLiftTransfer(null), "<+=2");
                }

                // 寻找容器下一个将要到达并且存在移栽的输送线
                let matchedConveyor = null;
                if (Array.isArray(conveyor)) {
                    matchedConveyor = conveyor.find(item => {
                        if (item && item.userData) {
                            return item.userData.liftTransferFlagUUid === nextPoint.uuid;
                        }
                        return false;
                    });
                } else if (conveyor && conveyor.userData) {
                    if (conveyor.userData.liftTransferFlagUUid === nextPoint.uuid) {
                        matchedConveyor = conveyor;
                    }
                }

                // 若找到且移栽需要先升起
                if (matchedConveyor && nextPoint.lift === true) {
                    // 若下一点需要顶升，则在上一个动画结束前4秒触发顶升
                    const liftTimeline = matchedConveyor.__equipmentInstance.activateLiftTransfer(null, false, liftTransferHeight);
                    mainTimeline.add(liftTimeline, `-=${dynamicDuration / 2}`);
                    previousMatchedConveyor1 = matchedConveyor;
                }

                // 若找到且移栽需要当料箱到达后升起
                if (matchedConveyor && nextPoint.lift !==true) {
                    const liftTimeline = matchedConveyor.__equipmentInstance.activateLiftTransfer(container, true, liftTransferHeight);
                    mainTimeline.add(liftTimeline);
                    // 在抬升过程中检测碰撞
                    liftTimeline.eventCallback("onUpdate", () => {
                        if (!isBlocked) {
                            const currentPos = container.group.position.clone();
                            const blocked = commandHandlers.isPositionBlocked(container, currentPos, allContainers);
                            if (blocked) {
                                isBlocked = true;
                                mainTimeline.pause();
                                waitIntervalId = setInterval(() => {
                                    const currentPos = container.group.position.clone();
                                    if (!commandHandlers.isPositionBlocked(container, currentPos, allContainers)) {
                                        isBlocked = false;
                                        clearInterval(waitIntervalId);
                                        mainTimeline.resume();
                                    }
                                }, 50);
                            }
                        }
                    });
                    previousMatchedConveyor = matchedConveyor;
                }

            }
        }

        let checkIntervalId = null;
        let waitIntervalId = null;

        mainTimeline.eventCallback("onStart", () => {
            const startTime = Date.now();
            const animationDuration = mainTimeline.duration();

            checkIntervalId = setInterval(() => {
                // const elapsed = (Date.now() - startTime) / 1000;
                const elapsed = mainTimeline.time();
                if (elapsed >= animationDuration) {
                    clearInterval(checkIntervalId);
                    return;
                }

                const currentPosition = container.group.position.clone();
                const isCurrentlyBlocked = commandHandlers.isPositionBlocked(container, currentPosition, allContainers);

                if (isCurrentlyBlocked && !mainTimeline.paused()) {
                    mainTimeline.pause();
                    waitIntervalId = setInterval(() => {
                        const currentPos = container.group.position.clone();
                        if (!commandHandlers.isPositionBlocked(container, currentPos, allContainers)) {
                            clearInterval(waitIntervalId);
                            mainTimeline.resume();
                        }
                    }, 50);
                }
            }, 10); // 提高检测频率到10毫秒
        });

        // // 在GSAP动画更新时进行碰撞检测
        // mainTimeline.eventCallback("onUpdate", () => {
        //     if (!mainTimeline.paused()) {
        //         const currentPosition = container.group.position.clone();
        //         const isCurrentlyBlocked = commandHandlers.isPositionBlocked(container, currentPosition, allContainers);

        //         if (isCurrentlyBlocked) {
        //             mainTimeline.pause();
        //             waitIntervalId = setInterval(() => {
        //                 const currentPos = container.group.position.clone();
        //                 if (!commandHandlers.isPositionBlocked(container, currentPos, allContainers)) {
        //                     clearInterval(waitIntervalId);
        //                     mainTimeline.resume();
        //                 }
        //             }, 50);
        //         }
        //     }
        // });

        mainTimeline.eventCallback("onComplete", () => {
            if (checkIntervalId) clearInterval(checkIntervalId);
            if (waitIntervalId) clearInterval(waitIntervalId);
        });

        return mainTimeline;
    },

    // 输送线顶升移栽升起
    raiseConveyorLiftTransfer: (equipmentId, y) => {
        const equipment = getDeviceById(equipmentId);

        const mainTimeline = gsap.timeline();

        mainTimeline.add(equipment.activateLiftTransfer(null, y));

        return mainTimeline;
    },

    // 输送线顶升移栽降下
    lowerConveyorLiftTransfer: (equipmentId) => {
        const equipment = getDeviceById(equipmentId);

        const mainTimeline = gsap.timeline();

        mainTimeline.add(equipment.deactivateLiftTransfer(null));

        return mainTimeline;
    },

    // 机械臂执行动作
    gsapSetPose: (equipmentId, actionId, containerId) => {
        const mainTimeline = gsap.timeline();
        const equipment = getDeviceById(equipmentId);
        const container = getContainer(containerId);
        const actionGroup = equipment.group.userData.actionGroup;
        // 根据actionId查询currentArmRecords中对应的值
        const currentArmRecords = actionGroup[actionId];
        const actionSequence = [];

        // 计算两个角度之间的差值（考虑最短路径）
        const calculateAngleDiff = (currentAngle, targetAngle) => {
            let diff = targetAngle - currentAngle;
            // 确保差值在 -180 到 180 之间（最短路径）
            while (diff > 180) diff -= 360;
            while (diff < -180) diff += 360;
            return Math.abs(diff);
        };

        // 计算动作的动画时长
        const calculateActionDuration = (currentAngles, targetPose) => {
            const joints = ['J1', 'J2', 'J3', 'J4', 'J5', 'J6'];
            let maxAngleDiff = 0;

            for (const joint of joints) {
                const currentAngle = currentAngles[`${joint}AxisAngle`] || 0;
                const targetAngle = targetPose[`${joint}AxisAngle`] || 0;
                const angleDiff = calculateAngleDiff(currentAngle, targetAngle);
                if (angleDiff > maxAngleDiff) {
                    maxAngleDiff = angleDiff;
                }
            }

            // 基础时长 0.5秒 + 每度 0.02秒，最长不超过 5 秒
            const duration = Math.min(0.5 + maxAngleDiff * 0.02, 5);
            return duration;
        };

        // 获取初始角度
        const currentAngles = equipment._axisAngles || {
            J1AxisAngle: 0, J2AxisAngle: 0, J3AxisAngle: 0,
            J4AxisAngle: 0, J5AxisAngle: 0, J6AxisAngle: 0
        };

        for (const record of currentArmRecords) {
            // 计算动态时长
            const duration = calculateActionDuration(currentAngles, {
                J1AxisAngle: record.J1AxisAngle,
                J2AxisAngle: record.J2AxisAngle,
                J3AxisAngle: record.J3AxisAngle,
                J4AxisAngle: record.J4AxisAngle,
                J5AxisAngle: record.J5AxisAngle,
                J6AxisAngle: record.J6AxisAngle
            });

            actionSequence.push({
                type: 'pose', pose: {
                    J1AxisAngle: record.J1AxisAngle,
                    J2AxisAngle: record.J2AxisAngle,
                    J3AxisAngle: record.J3AxisAngle,
                    J4AxisAngle: record.J4AxisAngle,
                    J5AxisAngle: record.J5AxisAngle,
                    J6AxisAngle: record.J6AxisAngle
                }, duration: duration, delay: record.delay || 0
            });

            // 更新当前角度，为下一个动作计算做准备
            currentAngles.J1AxisAngle = record.J1AxisAngle;
            currentAngles.J2AxisAngle = record.J2AxisAngle;
            currentAngles.J3AxisAngle = record.J3AxisAngle;
            currentAngles.J4AxisAngle = record.J4AxisAngle;
            currentAngles.J5AxisAngle = record.J5AxisAngle;
            currentAngles.J6AxisAngle = record.J6AxisAngle;
        }

        // 在第二个位置后插入attach动作
        if (actionSequence.length >= 2) {
            actionSequence.splice(3, 0, { type: 'attach', box: container.group, delay: 0.5 });
        }

        // 在倒数第二个位置前插入attach动作
        if (actionSequence.length >= 2) {
            const insertIndex = actionSequence.length - 3;
            actionSequence.splice(insertIndex, 0, { type: 'release', box: container.group, delay: 0.5 });
        }

        // 循环结束后一次性执行所有动作
        if (actionSequence.length > 0) {
            mainTimeline.add(equipment.gsapComplexAction(actionSequence));
        }

        return mainTimeline;
    }
}

// 导出containerManager，以便其他模块可以访问
export { containerManager };
