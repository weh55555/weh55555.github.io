import * as THREE from 'three';

const faultBoxes = new Map();

// 获取特定故障盒子
export function getFaultBox(faultId) {
    return faultBoxes.get(faultId);
}

// 获取所有故障盒子
export function getAllFalutBox() {
    return Array.from(faultBoxes.values());
}

// 注销所有故障盒子
export function unregisterAllFaultBox() {
    faultBoxes.clear();
}

// 注册故障盒子
export function registerFaultBox(faultId, faultBox) {
    faultBoxes.set(faultId, faultBox);
}

// 注销故障盒子
export function unregisterFaultBox(faultId) {
    faultBoxes.delete(faultId);
}