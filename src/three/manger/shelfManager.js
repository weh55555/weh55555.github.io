// 将所有货架存入一个 Map
const globalShelfMap = new Map(); // shelfId => shelfInstance

export function getShelfById(aisleNo) {
    return globalShelfMap.get(aisleNo) || null;
}

// 注册设备
export function registerShelf(shelf) {
    if (shelf.aisleNo) {
        if (globalShelfMap.has(shelf.aisleNo)) {
            throw new Error(`巷道号 ${shelf.aisleNo} 已经被注册`);
        }
        globalShelfMap.set(shelf.aisleNo, shelf);
        return true;
    }
    return new Error(`巷道号 ${shelf.aisleNo} 为空`);
}

// 卸载设备时移除
export function unregisterShelf(aisleNo) {
    globalShelfMap.delete(aisleNo);
}

// 获取所有货架的键（aisleNo）
export function getAllShelfKeys() {
    // 将 Map 的 keys 迭代器转换为数组并返回
    return Array.from(globalShelfMap.keys());
}

// 卸载所有设备
export function unregisterAllShelves() {    
    // 清空globalShelfMap
    globalShelfMap.clear();
}
