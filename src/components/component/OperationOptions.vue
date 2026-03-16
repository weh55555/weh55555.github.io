<template>
    <div class="operation-options">
        <div class="form-container">
            <el-form :model="form" label-width="120px">
                <el-form-item label="WebSocket通讯">
                    <el-switch 
                        v-model="form.wsEnabled" 
                        active-text="开启"
                        inactive-text="关闭"
                        @change="handleWsToggle"
                    />
                </el-form-item>
                
                <el-divider />
                
                <el-form-item label="自动旋转">
                    <el-checkbox v-model="form.autoRotate">启用自动旋转</el-checkbox>
                </el-form-item>
                
                <el-form-item label="旋转速度" v-if="form.autoRotate">
                    <el-slider 
                        v-model="form.rotateSpeed" 
                        :min="0.5" 
                        :max="10" 
                        :step="0.5"
                        show-input
                    />
                </el-form-item>
                
                <el-form-item label="定时刷新">
                    <el-checkbox v-model="form.autoRefresh">启用定时刷新</el-checkbox>
                </el-form-item>
                
                <el-form-item label="刷新间隔" v-if="form.autoRefresh">
                    <el-input-number 
                        v-model="form.refreshInterval" 
                        :min="1" 
                        :max="60" 
                        controls-position="right"
                    />
                    <span class="unit">分钟</span>
                </el-form-item>
                
                <el-form-item label="自动刷新时段" v-if="form.autoRefresh">
                    <el-time-picker
                        v-model="form.startTime"
                        placeholder="开始时间"
                        format="HH:mm"
                        value-format="HH:mm"
                    />
                    <span class="time-separator">至</span>
                    <el-time-picker
                        v-model="form.endTime"
                        placeholder="结束时间"
                        format="HH:mm"
                        value-format="HH:mm"
                    />
                </el-form-item>
                
                <el-form-item>
                    <el-button type="primary" @click="handleApply">应用</el-button>
                    <el-button @click="handleReset">重置</el-button>
                </el-form-item>
            </el-form>
        </div>
    </div>
</template>

<script setup>
import { ref, reactive } from 'vue'

const form = reactive({
    wsEnabled: false,
    autoRotate: false,
    rotateSpeed: 2,
    autoRefresh: false,
    refreshInterval: 5,
    startTime: '08:00',
    endTime: '18:00'
})

const handleWsToggle = (value) => {
    window.dispatchEvent(new CustomEvent('toggleWebSocket', { 
        detail: {
            enabled: value
        }
    }))
}

const handleApply = () => {
    console.log('应用设置:', form)
    if (form.autoRotate) {
        window.dispatchEvent(new CustomEvent('enableAutoRotate', { 
            detail: {
                speed: form.rotateSpeed
            }
        }))
    } else {
        window.dispatchEvent(new CustomEvent('disableAutoRotate'))
    }
    
    if (form.autoRefresh) {
        window.dispatchEvent(new CustomEvent('enableAutoRefresh', { 
            detail: {
                interval: form.refreshInterval * 60 * 1000,
                startTime: form.startTime,
                endTime: form.endTime
            }
        }))
    } else {
        window.dispatchEvent(new CustomEvent('disableAutoRefresh'))
    }
}

const handleReset = () => {
    handleWsToggle(false)
    form.autoRotate = false
    form.rotateSpeed = 2
    form.autoRefresh = false
    form.refreshInterval = 5
    form.startTime = '08:00'
    form.endTime = '18:00'
}
</script>

<style>
.operation-options .el-button--primary {
    background-color: #cd3e3a !important;
    border-color: #cd3e3a !important;
}

.operation-options .el-button--primary:hover {
    background-color: #b53532 !important;
    border-color: #b53532 !important;
}

.operation-options .el-button--primary:focus,
.operation-options .el-button--primary:active {
    background-color: #cd3e3a !important;
    border-color: #cd3e3a !important;
}

.operation-options .el-button--default {
    background-color: #f8f8f8 !important;
    border-color: #e0e0e0 !important;
    color: #333 !important;
}

.operation-options .el-button--default:hover {
    background-color: #e0e0e0 !important;
    border-color: #d0d0d0 !important;
    color: #333 !important;
}
</style>

<style scoped>
.operation-options {
    padding: 20px;
    height: 100%;
    background-color: #f5f7fa;
}

.form-container {
    background: white;
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.unit {
    margin-left: 8px;
    color: #606266;
}

.time-separator {
    margin: 0 10px;
    color: #606266;
}

:deep(.el-form-item) {
    margin-bottom: 20px;
}

:deep(.el-divider) {
    margin: 20px 0;
}

:deep(.el-checkbox) {
    margin-right: 10px;
}

:deep(.el-input-number) {
    width: 120px;
}

:deep(.el-time-picker) {
    width: 150px !important;
}
</style>
