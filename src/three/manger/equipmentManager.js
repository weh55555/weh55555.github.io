// 把所有设备存入一个 Map 或数组
const globalDeviceMap = new Map(); // deviceId => deviceInstance

// 在 loadShelfFromJSON 中，加载设备后注册：
// globalDeviceMap.set(device.equipmentId, device);

export function getDeviceById(deviceId) {
    return globalDeviceMap.get(deviceId) || null;
}

// 可选：注册设备（在 loadShelfFromJSON 创建设备后调用）
export function registerDevice(device) {
    if (device.equipmentId) {
        globalDeviceMap.set(device.equipmentId, device);
        console.log("注册设备", globalDeviceMap);
    }
}

// 可选：卸载设备时移除
export function unregisterDevice(deviceId) {
    globalDeviceMap.delete(deviceId);
    console.log("卸载设备", globalDeviceMap);
}