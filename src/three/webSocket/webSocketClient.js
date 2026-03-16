// webSocket 客户端，只接收、执行
class WebSocketClient {
    constructor(url, handlers = {}) {
        this.url = url;
        this.handlers = handlers;// 指令名
        this.socket = null;
        this.reconnectInterval = 3000;// 重连间隔
        this.isManuallyClosed = false;// 是否手动关闭
        this.connect();
    }

    connect() {
        try{
            console.log(`正在连接 webSocket: ${this.url}`);
            this.socket = new WebSocket(this.url);

            this.socket.onopen = () => {
                console.log(` WebSocket 连接成功 `);
                this.isManuallyClosed = false;
            };
        } catch(error) {
            console.error(`连接 WebSocket 失败:`, error.message);
        }


        this.socket.onmessage = (event) => {
            try {
                const command = JSON.parse(event.data);

                // 执行对应处理器
                if(this.handlers[command.type]) {
                    this.handlers[command.type](command.payload);
                } else {
                    console.warn(` 未知指令类型: ${command.type} `);
                }

            } catch(error) {
                console.error(`解析指令失败:`, error.message, event.data);
            }
        };

        this.socket.onclose = (event) => {
            console.log(` WebSocket 连接关闭 (code: ${event.code}) `);
            if (!this.isManuallyClosed){
                console.log(`将在 ${this.reconnectInterval / 1000} 秒后重连...`);
            setTimeout(() => this.connect(), this.reconnectInterval);
            }
        }
    }

    close() {
        this.isManuallyClosed = true;
        if (this.socket) {
            this.socket.close();
            console.log('👋 WebSocket 已手动关闭');
        }
    }
}

export default WebSocketClient;