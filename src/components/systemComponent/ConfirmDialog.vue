<template>
    <div v-if="visible" class="dialog-overlay">
        <div class="dialog">
            <div class="dialog-header">
                <h4>{{ title }}</h4>
            </div>
            <div class="dialog-content">
                {{ message }}
                <input 
                    v-if="showInput && inputType !== 'select'" 
                    type="text" 
                    v-model="localInputValue" 
                    :placeholder="inputPlaceholder" 
                    class="dialog-input"
                    @keyup.enter="handleConfirm"
                    ref="inputRef"
                />
                <select 
                    v-else-if="showInput && inputType === 'select'" 
                    v-model="localInputValue" 
                    class="dialog-input"
                    @change="handleConfirm"
                    ref="inputRef"
                >
                    <option 
                        v-for="option in inputOptions" 
                        :key="option.value" 
                        :value="option.value"
                    >
                        {{ option.label }}
                    </option>
                </select>
                <div v-if="inputError" class="input-error">{{ inputError }}</div>
            </div>
            <div class="dialog-footer">
                <button class="btn btn-default" @click="handleCancel">取消</button>
                <button class="btn btn-primary" @click="handleConfirm">确定</button>
            </div>
        </div>
    </div>
</template>

<script setup>
import { defineProps, defineEmits, ref, watch } from 'vue';

const props = defineProps({
    visible: {
        type: Boolean,
        default: false
    },
    title: {
        type: String,
        default: ''
    },
    message: {
        type: String,
        default: ''
    },
    showInput: {
        type: Boolean,
        default: false
    },
    inputValue: {
        type: String,
        default: ''
    },
    inputPlaceholder: {
        type: String,
        default: ''
    },
    inputPattern: {
        type: String,
        default: ''
    },
    inputErrorMessage: {
        type: String,
        default: ''
    },
    inputType: {
        type: String,
        default: 'text'
    },
    inputOptions: {
        type: Array,
        default: () => []
    }
});

const emit = defineEmits(['confirm', 'cancel', 'update:inputValue']);

const inputRef = ref(null);
const localInputValue = ref(props.inputValue);
const inputError = ref('');

// 监听props.inputValue的变化
watch(() => props.inputValue, (newValue) => {
    localInputValue.value = newValue;
});

// 监听visible的变化，当对话框显示时聚焦输入框
watch(() => props.visible, (newValue) => {
    if (newValue && props.showInput) {
        setTimeout(() => {
            inputRef.value?.focus();
        }, 100);
    }
    // 重置错误信息
    inputError.value = '';
});

const handleConfirm = () => {
    // 验证输入
    if (props.showInput) {
        if (props.inputPattern) {
            const pattern = new RegExp(props.inputPattern);
            if (!pattern.test(localInputValue.value)) {
                inputError.value = props.inputErrorMessage || '输入格式不正确';
                return;
            }
        }
        emit('confirm', localInputValue.value);
    } else {
        emit('confirm');
    }
};

const handleCancel = () => {
    emit('cancel');
};
</script>

<style scoped>
.dialog-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
    /* 主题色变量 */
    --primary-color: #cd3e3a;
    --primary-hover: #b53532;
    --success-color: #67c23a;
    --success-hover: #5daf34;
    --danger-color: #f56c6c;
    --danger-hover: #e74c4c;
    --warning-color: #e6a23c;
    --info-color: #909399;
    --light-bg: #f8f8f8;
    --border-color: #e0e0e0;
    --text-primary: #333;
    --text-secondary: #666;
    --text-light: #999;
    --border-radius: 6px;
    --box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    --transition: all 0.2s ease;
}

.dialog {
    background-color: white;
    border-radius: 8px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
    width: 400px;
    max-width: 90%;
}

.dialog-header {
    padding: 16px;
    border-bottom: 1px solid #e8e8e8;
}

.dialog-header h4 {
    margin: 0;
    font-size: 16px;
    font-weight: 500;
}

.dialog-content {
    padding: 20px 16px;
    min-height: 40px;
}

.dialog-input {
    width: 100%;
    padding: 8px 12px;
    margin-top: 12px;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    font-size: 14px;
    transition: var(--transition);
}

.dialog-input:focus {
    outline: none;
    border-color: var(--primary-color);
    box-shadow: 0 0 0 2px rgba(205, 62, 58, 0.2);
}

.input-error {
    color: var(--danger-color);
    font-size: 12px;
    margin-top: 8px;
}

.dialog-footer {
    padding: 16px;
    border-top: 1px solid #e8e8e8;
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}

.btn {
    padding: 8px 16px;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    cursor: pointer;
    font-size: 14px;
    transition: var(--transition);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.btn:active {
    transform: translateY(0);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.btn-default {
    background-color: var(--light-bg);
    color: var(--text-primary);
    border: 1px solid var(--border-color);
}

.btn-default:hover {
    background-color: #e0e0e0;
}

.btn-primary {
    background-color: var(--primary-color);
    color: white;
    border-color: var(--primary-color);
}

.btn-primary:hover {
    background-color: var(--primary-hover);
    border-color: var(--primary-hover);
}
</style>