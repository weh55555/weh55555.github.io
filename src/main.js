import './assets/main.css'

import { createApp} from 'vue'
import App from './App.vue'
import router from '../src/route/router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css';
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import WebSocketClient from './three/webSocket/webSocketClient';
import { commandHandlers } from './three/webSocket/handlers'

// 引入Font Awesome图标库
import { library } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { fas } from '@fortawesome/free-solid-svg-icons'

// 添加所有solid图标到库中
library.add(fas)

// WebSocket连接控制
let wsClient = null;
let wsEnabled = false;

// 初始化WebSocket连接
function initWebSocket() {
    if (wsClient) return;
    wsClient = new WebSocketClient('ws://localhost:8080/ws/EquipmentControl', commandHandlers);
    window.wsClient = wsClient;
}

// 监听WebSocket开关事件
window.addEventListener('toggleWebSocket', (event) => {
    wsEnabled = event.detail.enabled;
    if (wsEnabled) {
        initWebSocket();
    } else if (wsClient) {
        wsClient.close();
        wsClient = null;
        window.wsClient = null;
    }
});

// 初始不自动连接WebSocket，由用户手动控制
// 如需初始连接，取消注释下面一行
// wsEnabled = true; initWebSocket();

const app = createApp(App);
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 注册FontAwesomeIcon组件
app.component('font-awesome-icon', FontAwesomeIcon);
app.use(ElementPlus);
app.use(router);
app.mount('#app')