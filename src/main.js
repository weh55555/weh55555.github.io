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

// 初始化WebSocket连接，连接到WCS系统
const wsClient = new WebSocketClient('ws://localhost:8080/ws/EquipmentControl', commandHandlers);

// Vue 卸载时关闭
window.wsClient = wsClient;

const app = createApp(App);
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

// 注册FontAwesomeIcon组件
app.component('font-awesome-icon', FontAwesomeIcon);
app.use(ElementPlus);
app.use(router);
app.mount('#app')