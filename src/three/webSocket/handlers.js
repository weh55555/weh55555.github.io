import * as THREE from "three";
import gsap from 'gsap';
import { getDeviceById } from "../manger/equipmentManager";
import { getContainer, getAllContainers, getAllGhostBoxes } from "../manger/containerManager";
import { getShelfById } from "../manger/shelfManager";

let containerManager = null;

export const setContainerManager = (cm) => {
    containerManager = cm;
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

export const commandHandlers = {
    // 堆垛机放货
    release: (equipmentId, x, y, row, z) => {
        const equipment = getDeviceById(equipmentId);

        const mainTimeline = gsap.timeline();

        mainTimeline.add(equipment.gsapPlaceTo(row, x, y, z)); // 放到 y=6
        return mainTimeline;
    },

    // 堆垛机取货
    pickup: (equipmentId, containerId, x, y, row, z) => {
        const equipment = getDeviceById(equipmentId);

        const container = getContainer(containerId);

        const mainTimeline = gsap.timeline();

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
        // 正确传入完整的世界坐标信息：排号、x坐标、y坐标、z坐标，确保在旋转情况下也能准确放货
        mainTimeline.add(equipment.gsapPlaceTo(row, storagePosition.worldX, storagePosition.worldY, storagePosition.worldZ));
        
        // 更新库位状态为占用
        shelf.updateStorageStatus(level, column, storagePosition.side, 'occupied', containerId);
        return mainTimeline;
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

        mainTimeline.add(container.gaspMoveTo(x, z, baseDuration));

        return mainTimeline;
    },

    // 检查位置是否被其他箱子阻挡 - 使用空间网格优化
    // direction参数：箱子的移动方向向量，格式为 {x, z}
    isPositionBlocked: (container, currentPosition, allContainers, direction = null) => {
        let containerLength, containerWidth, containerHeight;
        
        // 获取容器的真实尺寸，根据不同类型的箱子使用不同的属性名
        if(container.group.name === 'carton'){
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
            } else if(otherContainer.group.name === 'carton'){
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
    moveContainerHorizontal: (containerId, points, conveyor, baseDuration = 1) => {
        const container = getContainer(containerId);
        const allContainers = getAllContainers();

        const mainTimeline = gsap.timeline();
        
        // 设置动画时间的参数
        const minDuration = 0.5; // 最小动画持续时间
        const maxDuration = 9999; // 最大动画持续时间
        const speedFactor = 0.2; // 速度因子，用于调整动画速度
        const liftTransferHeight = 0.5; // 顶升移栽高度，用于调整上升高度

        // 记录上一个匹配的输送线，用于后续执行下降动画
        let previousMatchedConveyor = null;
        let isBlocked = false;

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

                if (maxDiff < 0.5) {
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
                        y: container.group.position.y - liftTransferHeight,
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
                
                if (matchedConveyor) {
                    const liftTimeline = matchedConveyor.__equipmentInstance.activateLiftTransfer(container, liftTransferHeight);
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
                }
                
                previousMatchedConveyor = matchedConveyor;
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
        
        // 在GSAP动画更新时进行碰撞检测
        mainTimeline.eventCallback("onUpdate", () => {
            if (!mainTimeline.paused()) {
                const currentPosition = container.group.position.clone();
                const isCurrentlyBlocked = commandHandlers.isPositionBlocked(container, currentPosition, allContainers);
                
                if (isCurrentlyBlocked) {
                    mainTimeline.pause();
                    waitIntervalId = setInterval(() => {
                        const currentPos = container.group.position.clone();
                        if (!commandHandlers.isPositionBlocked(container, currentPos, allContainers)) {
                            clearInterval(waitIntervalId);
                            mainTimeline.resume();
                        }
                    }, 50);
                }
            }
        });
        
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

    // 设备报警
}