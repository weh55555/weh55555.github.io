<template>
    <div class="data-maintenance">
        <!-- 子header样式，参照main.vue -->
        <div class="subheader">
            <div class="subheader-content">
                <div class="subheader-content-settings">
                    <font-awesome-icon :icon="['fa-solid', 'fa-layer-group']" />
                    <div class="subheader-content-settings-text">
                        库位组
                    </div>
                </div>
                <div class="subheader-content-settings">
                    <font-awesome-icon :icon="['fa-solid', 'fa-map-marker-alt']" />
                    <div class="subheader-content-settings-text">
                        区域
                    </div>
                </div>
            </div>
        </div>
        
        <div class="main-content">
            <h3>数据维护</h3>
            <p>这是数据维护页面，用于管理库位组和区域等数据。</p>
        </div>
    </div>
</template>

<script setup>
// 可以在这里添加组件的逻辑和方法
</script>

<style scoped>
/* 子header样式，参照main.vue */
.subheader {
    padding: 0 15px;
    background-color: #f8f8f8;
    border-bottom: 1px solid #e0e0e0;
    position: relative;
    width: 100%;
    height: 8%;
    display: flex;
    align-items: center;
    justify-content: flex-start;
}

/* 子header内容样式 */
.subheader-content {
    color: #333;
    font-size: 14px;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 20px;
    width: 100%;
}

.subheader-content-settings {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    cursor: pointer;
    padding: 8px 12px;
    border-radius: 4px;
    transition: background-color 0.2s ease;
    text-align: center;
}

/* 悬停效果，参照main.vue的subheader-content-settings:hover */
.subheader-content-settings:hover {
    background-color: #e0e0e0;
}

/* 选中状态，参照main.vue的subheader-content-settings.active */
.subheader-content-settings.active {
    background-color: #cd3e3a;
    color: white;
    border-color: #cd3e3a;
    box-shadow: 0 4px 8px rgba(205, 62, 58, 0.3);
}

/* 选中状态下的文字颜色 */
.subheader-content-settings.active .subheader-content-settings-text {
    color: white;
}

.subheader-content-settings-text {
    font-size: 14px;
    font-weight: 500;
    color: #333;
}

/* 主内容区域 */
.main-content {
    padding: 20px;
    background-color: #ffffff;
    min-height: calc(100% - 8%);
}

/* 标题样式 */
.main-content h3 {
    margin-bottom: 20px;
    font-size: 1.5rem;
    font-weight: 600;
    color: #333;
}

/* 段落样式 */
.main-content p {
    font-size: 14px;
    color: #666;
    line-height: 1.6;
}
</style>