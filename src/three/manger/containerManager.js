// 容器管理器
import * as THREE from 'three';
import TurnoverBox from '../equipment/turnoverBox';

const containers = new Map();// 用 Map 管理，便于按 ID 查找

class ContainerManager {
    constructor(scene, physics) {
        this.scene = scene;
        this.physics = physics;
    }

    addContainer(containerId, taskId, position = new THREE.Vector3(0, 0, 0), rotation = 90) {
        const container = new TurnoverBox(this.scene, this.physics);
        container.setPhysics(this.physics);
        container.initPhysics();
        container.containerId = containerId;
        container.taskId = taskId;
        container.group.position.copy(position);

        container.group.rotation.y = Math.PI * (rotation / 180);

        // this.scene.add(container);
        containers.set(containerId, container);

        return container;
    }

    removeContainer(id) {
        const container = containers.get(id);
        if (container) {
            this.scene.remove(container);
            containers.delete(id);
        }
    }
}

export default ContainerManager;
export function getContainer(id) {
    return containers.get(id);
}

// 可选：注册设备（在 loadShelfFromJSON 创建设备后调用）
export function registerDevice(device) {
    containers.set(device.equipmentId, device);
    console.log("注册设备", containers);
}