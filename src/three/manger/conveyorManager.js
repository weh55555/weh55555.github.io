import * as THREE from 'three';

/**
 * 输送线管理器，用于管理多个输送线之间的料箱流转
 */
export class ConveyorManager {
    constructor() {
        this.conveyors = []; // 所有输送线
        this.transferZones = []; // 输送线交接区域
        this.turnoverBoxes = []; // 所有料箱
    }

    /**
     * 添加输送线
     * @param {Object} conveyor - 输送线对象
     */
    addConveyor(conveyor) {
        if (!this.conveyors.includes(conveyor)) {
            this.conveyors.push(conveyor);
            // 为输送线分配唯一ID
            if (!conveyor.id) {
                conveyor.id = `conveyor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            }
            // 创建输送线的起始和结束交接区域
            this._createTransferZonesForConveyor(conveyor);
        }
    }

    /**
     * 移除输送线
     * @param {Object} conveyor - 输送线对象
     */
    removeConveyor(conveyor) {
        const index = this.conveyors.indexOf(conveyor);
        if (index > -1) {
            this.conveyors.splice(index, 1);
            // 移除相关的交接区域
            this.transferZones = this.transferZones.filter(zone => zone.conveyor !== conveyor);
        }
    }

    /**
     * 添加周转箱
     * @param {Object} turnoverBox - 周转箱对象
     */
    addTurnoverBox(turnoverBox) {
        if (!this.turnoverBoxes.includes(turnoverBox)) {
            this.turnoverBoxes.push(turnoverBox);
            // 设置料箱的输送线管理器
            turnoverBox.setConveyorManager(this);
        }
    }

    /**
     * 移除周转箱
     * @param {Object} turnoverBox - 周转箱对象
     */
    removeTurnoverBox(turnoverBox) {
        const index = this.turnoverBoxes.indexOf(turnoverBox);
        if (index > -1) {
            this.turnoverBoxes.splice(index, 1);
            // 清除料箱的输送线管理器
            turnoverBox.setConveyorManager(null);
        }
    }

    /**
     * 创建输送线的交接区域
     * @param {Object} conveyor - 输送线对象
     */
    _createTransferZonesForConveyor(conveyor) {
        // 获取输送线的世界坐标和尺寸
        const conveyorPos = new THREE.Vector3();
        const conveyorQuat = new THREE.Quaternion();
        const conveyorScale = new THREE.Vector3();
        conveyor.group.matrixWorld.decompose(conveyorPos, conveyorQuat, conveyorScale);

        // 计算输送线的起始和结束位置
        const startPos = new THREE.Vector3(0, 0, -conveyor.conveyorLength / 2);
        const endPos = new THREE.Vector3(0, 0, conveyor.conveyorLength / 2);

        // 将局部坐标转换为世界坐标
        startPos.applyQuaternion(conveyorQuat).add(conveyorPos);
        endPos.applyQuaternion(conveyorQuat).add(conveyorPos);

        // 创建起始和结束交接区域
        this.transferZones.push({
            type: 'start',
            conveyor: conveyor,
            position: startPos,
            width: conveyor.conveyorWidth,
            length: 0.5, // 交接区域长度
            height: conveyor.conveyorHeight
        });

        this.transferZones.push({
            type: 'end',
            conveyor: conveyor,
            position: endPos,
            width: conveyor.conveyorWidth,
            length: 0.5, // 交接区域长度
            height: conveyor.conveyorHeight
        });
    }

    /**
     * 查找料箱当前所在的输送线
     * @param {Object} turnoverBox - 周转箱对象
     * @returns {Object|null} - 料箱所在的输送线，如果没有则返回null
     */
    findCurrentConveyor(turnoverBox) {
        // 获取料箱的世界坐标
        const boxPos = turnoverBox.calculateWorldPosition();

        // 检查每个输送线
        for (const conveyor of this.conveyors) {
            // 将料箱的世界坐标转换为输送线的局部坐标
            const localPos = new THREE.Vector3();
            localPos.copy(boxPos);
            localPos.applyMatrix4(conveyor.group.matrixWorldInverse);

            // 检查料箱是否在输送线范围内
            const isWithinWidth = Math.abs(localPos.x) <= conveyor.conveyorWidth / 2;
            const isWithinLength = Math.abs(localPos.z) <= conveyor.conveyorLength / 2;
            const isWithinHeight = Math.abs(localPos.y - (conveyor.conveyorHeight + conveyor.drumRadius)) <= turnoverBox.boxHeight / 2;

            if (isWithinWidth && isWithinLength && isWithinHeight) {
                return conveyor;
            }
        }

        return null;
    }

    /**
     * 查找料箱将要进入的下一条输送线
     * @param {Object} turnoverBox - 周转箱对象
     * @param {Object} currentConveyor - 当前输送线
     * @returns {Object|null} - 下一条输送线，如果没有则返回null
     */
    findNextConveyor(turnoverBox, currentConveyor) {
        if (!currentConveyor) return null;

        // 获取料箱的世界坐标
        const boxPos = turnoverBox.calculateWorldPosition();

        // 获取当前输送线的结束位置
        const endPos = new THREE.Vector3(0, 0, currentConveyor.conveyorLength / 2);
        endPos.applyMatrix4(currentConveyor.group.matrixWorld);

        // 查找距离当前输送线结束位置最近的其他输送线的起始位置
        let closestConveyor = null;
        let minDistance = Infinity;

        for (const conveyor of this.conveyors) {
            if (conveyor === currentConveyor) continue;

            // 获取其他输送线的起始位置
            const startPos = new THREE.Vector3(0, 0, -conveyor.conveyorLength / 2);
            startPos.applyMatrix4(conveyor.group.matrixWorld);

            // 计算距离
            const distance = endPos.distanceTo(startPos);

            // 如果距离小于阈值，认为是下一条输送线
            if (distance < 0.5 && distance < minDistance) {
                minDistance = distance;
                closestConveyor = conveyor;
            }
        }

        return closestConveyor;
    }

    /**
     * 检查料箱是否在交接区域
     * @param {Object} turnoverBox - 周转箱对象
     * @returns {Object|null} - 交接区域信息，如果没有则返回null
     */
    isTurnoverBoxInTransferZone(turnoverBox) {
        // 获取料箱的世界坐标
        const boxPos = turnoverBox.calculateWorldPosition();

        // 检查每个交接区域
        for (const zone of this.transferZones) {
            // 计算料箱与交接区域的距离
            const distance = boxPos.distanceTo(zone.position);

            // 如果距离小于阈值，认为在交接区域
            if (distance <= 0.2) {
                return zone;
            }
        }

        return null;
    }

    /**
     * 更新所有输送线和料箱的状态
     * @param {number} deltaTime - 时间增量
     */
    update(deltaTime) {
        // 更新所有料箱的状态
        for (const turnoverBox of this.turnoverBoxes) {
            turnoverBox.update(deltaTime);
        }

        // 更新所有输送线的状态
        for (const conveyor of this.conveyors) {
            if (conveyor.update) {
                conveyor.update(this.turnoverBoxes);
            }
        }
    }

    /**
     * 清除所有输送线和料箱
     */
    clear() {
        // 移除所有料箱
        for (const turnoverBox of this.turnoverBoxes) {
            this.removeTurnoverBox(turnoverBox);
        }

        // 移除所有输送线
        for (const conveyor of this.conveyors) {
            this.removeConveyor(conveyor);
        }
    }
}
