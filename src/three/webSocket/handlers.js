import * as THREE from "three";
import gsap from 'gsap';
import { getDeviceById } from "../manger/equipmentManager";
import { getContainer } from "../manger/containerManager";
import { getShelfById } from "../manger/shelfManager";

let containerManager = null;

export const setContainerManager = (cm) => {
    containerManager = cm;
};

export const commandHandlers = {
    // 堆垛机取货
    release: (equipmentId, x, y, row, z) => {
        const equipment = getDeviceById(equipmentId);

        const mainTimeline = gsap.timeline();

        mainTimeline.add(equipment.gsapPlaceTo(row, x, y, z)); // 放到 y=6
    },

    // 堆垛机放货
    pickup: (equipmentId, containerId, x, y, row, z) => {
        const equipment = getDeviceById(equipmentId);
        console.log(equipment);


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
        return mainTimeline;
    },

    // 基于层列排的堆垛机放货
    releaseByPosition: (equipmentId, aisloNo, level, column, row) => {
        const equipment = getDeviceById(equipmentId);
        const shelf = getShelfById(aisloNo);

        if (!equipment || !shelf) {
            console.error('设备或货架不存在');
            return;
        }

        // 获取库位世界坐标
        const storagePosition = shelf.getStorageWorldPosition(level, column, row);
        
        if (!storagePosition || !storagePosition.worldX) {
            console.error('无法获取库位世界坐标');
            return;
        }

        const mainTimeline = gsap.timeline();
        // 正确传入完整的世界坐标信息：排号、x坐标、y坐标、z坐标，确保在旋转情况下也能准确放货
        mainTimeline.add(equipment.gsapPlaceTo(row, storagePosition.worldX, storagePosition.worldY, storagePosition.worldZ));
        
        // 更新库位状态为占用
        shelf.updateStorageStatus(level, column, storagePosition.side, 'occupied');
        return mainTimeline;
    },

    // 新增容器
    addContainer: (containerId, taskid, position) => {
        if (!containerManager) {
            console.error('ContainerManager 未注入');
            return;
        }

        const containerPosition = position instanceof THREE.Vector3
            ? position
            : new THREE.Vector3().copy(position);

        const mainTimeline = gsap.timeline();

        mainTimeline.add(containerManager.addContainer(containerId, taskid, containerPosition));
        return mainTimeline;
    },

    // 容器移动
    moveContainer: (containerId, x, z, baseDuration) => {

        const container = getContainer(containerId);

        const mainTimeline = gsap.timeline();

        mainTimeline.add(container.gaspMoveTo(x, z, baseDuration));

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

    // 设备报警
}