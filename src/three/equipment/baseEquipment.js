export class BaseEquipment {
    constructor(config = {}) {
        this.equipmentId = config.equipmentId || `equipment-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.equipmentName = config.equipmentName || null;
        this.equipmentType = config.equipmentType || null;
        this._isAlarming = config._isAlarming || false;
        this._isSelected = config._isSelected || false;
        this._blinkIntervalId = config._blinkIntervalId || null;
    }

    // 父类通用方法
    getStatus() {
        return this.status;
    }

    setStatus(newStatus) {
        this.status = newStatus;
    }

    getEquipmentInfo() {
        return {
            id: this.equipmentId,
            name: this.name,
            status: this.status,
            createdAt: this.createdAt
        };
    }
}