import './assets/main.css'

import { createApp} from 'vue'
import App from './App.vue'
import router from '../src/route/router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css';
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import webSocketClient from './three/webSocket/webSocketClient';
import { commandHandlers } from './three/webSocket/handlers'

// const wsClient = new webSocketClient('ws://your-server/ws/control', commandHandlers);

// // Vue 卸载时关闭
// window.wsClient = wsClient;

const app = createApp(App);
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}
app.use(ElementPlus);
app.use(router);
app.mount('#app')