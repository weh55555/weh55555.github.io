import './assets/main.css'

import { createApp} from 'vue'
import App from './App.vue'
import router from '../src/route/router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css';
import webSocketClient from './three/webSocket/webSocketClient';
import { commandHandlers } from './three/webSocket/handlers'

// const wsClient = new webSocketClient('ws://your-server/ws/control', commandHandlers);

// // Vue 卸载时关闭
// window.wsClient = wsClient;

const app = createApp(App);
app.use(ElementPlus);
app.use(router);
app.mount('#app')