// 将所有货架存入一个 Map
const globalShelfMap = new Map(); // shelfId => shelfInstance

export function getShelfById(aisleNo) {
    return globalShelfMap.get(aisleNo) || null;
}

// 注册设备
export function registerShelf(shelf) {
    if (shelf.aisleNo) {
        globalShelfMap.set(shelf.aisleNo, shelf);
        // console.log("注册货架",globalShelfMap)
    }
}

// 卸载设备时移除
export function unregisterShelf(aisleNo) {
    globalShelfMap.delete(aisleNo);
    // console.log("卸载货架",globalShelfMap);
}

// 获取所有货架的键（aisleNo）
export function getAllShelfKeys() {
    // 将 Map 的 keys 迭代器转换为数组并返回
    return Array.from(globalShelfMap.keys());
}