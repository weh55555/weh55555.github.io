<template>
    <div v-if="show" class="message" :class="type">
        <span>{{ text }}</span>
        <button class="btn-close" @click="handleClose">×</button>
    </div>
</template>

<script setup>
import { defineProps, defineEmits, onMounted } from 'vue';

const props = defineProps({
    show: {
        type: Boolean,
        default: false
    },
    text: {
        type: String,
        default: ''
    },
    type: {
        type: String,
        default: 'info',
        validator: (value) => {
            return ['info', 'success', 'warning', 'error'].includes(value);
        }
    },
    duration: {
        type: Number,
        default: 3000
    }
});

const emit = defineEmits(['close']);

let timer = null;

const handleClose = () => {
    clearTimeout(timer);
    emit('close');
};

onMounted(() => {
    if (props.show && props.duration > 0) {
        timer = setTimeout(() => {
            emit('close');
        }, props.duration);
    }
});

// 监听show变化，重新设置定时器
import { watch } from 'vue';

watch(() => props.show, (newVal) => {
    if (newVal && props.duration > 0) {
        clearTimeout(timer);
        timer = setTimeout(() => {
            emit('close');
        }, props.duration);
    }
});
</script>

<style scoped>
.message {
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 12px 20px;
    border-radius: var(--border-radius);
    box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    z-index: 1001;
    min-width: 200px;
    max-width: 400px;
    animation: slideIn 0.3s ease;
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

.message.info {
    background-color: var(--info-color);
    color: white;
}

.message.success {
    background-color: var(--success-color);
    color: white;
}

.message.warning {
    background-color: var(--warning-color);
    color: white;
}

.message.error {
    background-color: var(--danger-color);
    color: white;
}

.btn-close {
    background: none;
    border: none;
    color: white;
    font-size: 18px;
    cursor: pointer;
    padding: 0;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--transition);
}

.btn-close:hover {
    opacity: 0.8;
    transform: rotate(90deg);
}

@keyframes slideIn {
    from {
        transform: translateX(100%);
        opacity: 0;
    }
    to {
        transform: translateX(0);
        opacity: 1;
    }
}
</style>