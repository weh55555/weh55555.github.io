const globalDeviceMap = new Map();

// 获取设备
export function getDeviceById(deviceId) {
    return globalDeviceMap.get(deviceId) || null;
}

// 获取全部设备
export function getAllDevices() {
    return Array.from(globalDeviceMap.values());
}


// 注册设备
export function registerDevice(equipmentId, device) {
    if (equipmentId && getDeviceById(equipmentId) === null) {
        globalDeviceMap.set(equipmentId, device);
        return true;
    }
    return false;
}

// 移除设备
export function unregisterDevice(deviceId) {
    globalDeviceMap.delete(deviceId);
}