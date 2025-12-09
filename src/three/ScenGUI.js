import * as dat from "dat.gui";

export default class SceneGUI {
  constructor(targets = { cube: null }, options = {}) {
    // 配置默认参数
    const defaults = {
      width: 300,
      autoPlace: true,
      closed: false,
      preset: 'default'
    };

    this.config = {
      animationSpeed: options.animationSpeed || 0.01,
      ...defaults,
      ...options
    };

    // 初始化目标对象
    this.targets = {
      cube: targets.cube || null,
      camera: targets.camera || null,
      light: targets.light || null,
      machine: targets.machine || null,
      liftingStacker: targets.liftingStacker || null,
      shelve: targets.shelve || null,
      rollerConveyor: targets.rollerConveyor || null,
      curvedRollerConveyor: targets.curvedRollerConveyor || null,
      roboticArm: targets.roboticArm || null,
      customParams: targets.params || {} // 通用参数对象
    };

    this.gui = null;
    this.init();
  }

  init() {
    // 销毁旧实例
    if (this.gui) this.destroy();

    // 创建GUI实例
    this.gui = new dat.GUI({
      width: this.config.width,
      autoPlace: this.config.autoPlace,
      closed: this.config.closed
    });

    // 添加控件
    if (this.targets.cube) {
      this._addCubeControls();
    }
    if (this.targets.camera) {
      this._addCameraControls();
    }
    // 增加堆垛机控制模块
    if (this.targets.machine) {
      this._addStackerMachineControls();
    }
    // 增加立库库位控制模块
    if (this.targets.shelve) {
      this._addShelvesMachineControls();
    }
    // 增加滚筒输送线控制模块
    if (this.targets.rollerConveyor) {
      this._addRollerConveyorControls();
    }
    // 增加拐弯滚筒输送线控制模块
    if (this.targets.curvedRollerConveyor) {
      this._addCurvedRollerConveyorControls();
    }

    // 新增通用参数绑定
    if (Object.keys(this.targets.customParams).length > 0) {
      this._addCustomControls();
    }

    // // 添加全局控制
    // this._addGlobalControls();

    // // 增加性能监控
    // this._addPerformanceMonitor();

    // 加载预设
    this._applyPreset(this.config.preset);

    // 事件监听
    window.addEventListener('resize', () => this._handleResize());
  }

  // 立方体控制
  _addCubeControls() {
    const cube = this.targets.cube;
    const cubeFolder = this.gui.addFolder('Cube');

    // 位置控制
    const posFolder = cubeFolder.addFolder('Position');
    posFolder.add(cube.position, 'x', -10, 10, 0.1).name('X');
    posFolder.add(cube.position, 'y', -10, 10, 0.1).name('Y');
    posFolder.add(cube.position, 'z', -10, 10, 0.1).name('Z');

    // 缩放控制
    const scaleFolder = cubeFolder.addFolder('Scale');
    scaleFolder.add(cube.scale, 'x', 0.1, 5, 0.1).name('X');
    scaleFolder.add(cube.scale, 'y', 0.1, 5, 0.1).name('Y');
    scaleFolder.add(cube.scale, 'z', 0.1, 5, 0.1).name('Z');

    // 旋转控制（弧度制）
    const rotFolder = cubeFolder.addFolder('Rotation');
    rotFolder.add(cube.rotation, 'x', -Math.PI, Math.PI, 0.01).name('X');
    rotFolder.add(cube.rotation, 'y', -Math.PI, Math.PI, 0.01).name('Y');
    rotFolder.add(cube.rotation, 'z', -Math.PI, Math.PI, 0.01).name('Z');

    // 材质属性
    if (cube.material) {
      const matFolder = cubeFolder.addFolder('Material');
      matFolder.addColor(cube.material, 'color').name('Color');
      matFolder.add(cube.material, 'wireframe').name('Wireframe');
      matFolder.add(cube.material, 'opacity', 0, 1, 0.1).name('Opacity');
    }

    cubeFolder.open();
  }

  // 相机控制
  _addCameraControls() {
    const camera = this.targets.camera;
    const camFolder = this.gui.addFolder('Camera');

    camFolder.add(camera.position, 'z', 1, 20, 0.1).name('Distance');
    camFolder.add(camera, 'fov', 30, 120, 1).name('FOV').onChange(() => {
      camera.updateProjectionMatrix();
    });

    camFolder.open();
  }

  // 全局控制
  _addGlobalControls() {
    const globalFolder = this.gui.addFolder('Global');

    // 动画速度
    globalFolder.add(this.config, 'animationSpeed', 0, 0.1, 0.001)
      .name('Anim Speed')
      .onChange(v => console.log('Speed updated:', v));

    // 预设选择
    globalFolder.add(this.config, 'preset', ['default', 'topView', 'sideView'])
      .name('Preset')
      .onChange(v => this._applyPreset(v));

    // 重置按钮
    globalFolder.add({
      reset: () => this._resetAll()
    }, 'reset').name('Reset All');

    globalFolder.open();
  }

  // 应用预设
  _applyPreset(preset) {
    switch (preset) {
      case 'topView':
        if (this.targets.camera) {
          this.targets.camera.position.set(0, 10, 0);
          this.targets.camera.lookAt(0, 0, 0);
        }
        break;
      case 'sideView':
        if (this.targets.camera) {
          this.targets.camera.position.set(10, 0, 0);
          this.targets.camera.lookAt(0, 0, 0);
        }
        break;
      default:
      // 默认不修改
    }
  }

  // 重置所有参数
  _resetAll() {
    if (this.targets.cube) {
      this.targets.cube.position.set(0, 0, 0);
      this.targets.cube.scale.set(1, 1, 1);
      this.targets.cube.rotation.set(0, 0, 0);
    }
    this.config.animationSpeed = 0.01;
    this.gui.updateDisplay();
  }

  // 窗口变化处理
  _handleResize() {
    if (this.gui) {
      this.gui.width = Math.min(300, window.innerWidth * 0.3);
    }
  }

  // 销毁方法
  destroy() {
    if (this.gui) {
      this.gui.destroy();
      this.gui = null;
    }
  }

  // 显示/隐藏切换
  toggle() {
    if (this.gui) {
      this.gui.closed = !this.gui.closed;
    }
  }

  // 增加灯光控制
  _addLightControls() {
    if (!this.targets.light) return;

    const lightFolder = this.gui.addFolder('Light');
    lightFolder.addColor(this.targets.light, 'color').name('Color');
    lightFolder.add(this.targets.light, 'intensity', 0, 2, 0.1);
    lightFolder.open();
  }

  // 性能监控
  _addPerformanceMonitor() {
    const perfFolder = this.gui.addFolder('Performance');
    perfFolder.add({ fps: 60 }, 'fps').listen();
    let frameCount = 0;

    setInterval(() => {
      perfFolder.__controllers[0].setValue(frameCount);
      frameCount = 0;
    }, 1000);

    return () => frameCount++;
  }

  // ========== 新增通用参数绑定方法 ==========
  _addCustomControls() {
    const params = this.targets.customParams;
    const customFolder = this.gui.addFolder('自定义参数');

    // 自动绑定所有数值型参数
    Object.entries(params).forEach(([key, value]) => {
      if (typeof value === 'number') {
        customFolder.add(params, key)
          .name(key)
          .onChange(() => {
            if (this.targets.machine) {
              this.targets.machine.update();
            }
            if (this.targets.shelve) {
              this.targets.shelve.update();
            }
          });
      }
    });

    customFolder.open();
  }

  // 销毁
  _refreshControls() {
    this.destroy();
    this.init();
  }

  // ========== 堆垛机设备控制方法 ==========
  _addStackerMachineControls() {
    const machine = this.targets.machine;
    const machineFolder = this.gui.addFolder('堆垛机控制');

    // 绑定堆垛机数量
    machineFolder.add(machine.params, 'stackerNum', 1, 20, 1)
      .name('堆垛机数量')
      .onChange(v => machine.update());

    // 堆垛机间距
    machineFolder.add(machine.params, "stackerInterval", 5, 25, 1)
      .name('堆垛机间距')
      .onChange(v => machine.update());

    const liftCtrl = machineFolder.add(machine.params, 'liftHeight', -1.8, 5.5, 0.1)
      .name('货叉升降高度')
      .onChange(v => machine.update());

    // 绑定货叉位置参数
    machineFolder.add(machine.params, 'armPosition', -2, 2, 0.1)
      .name('货叉位置')
      .onChange(v => machine.update());

    // 绑定堆垛机高度参数
    machineFolder.add(machine, 'stackerHeight', 10, 60, 1)
      .name('堆垛机高度')
      .onChange(v => {
        // 计算最大允许升降高度（示例：总高的80%）
        const maxLift = v - 4.5;

        // 动态更新升降高度范围
        liftCtrl.__min = -1.8;
        liftCtrl.__max = maxLift;
        liftCtrl.object.liftHeight = 0;
        liftCtrl.updateDisplay();

        machine.update()
      });

    // 更新导轨长度 
    machineFolder.add(machine.params, 'railLength', 15, 50, 1)
      .name('导轨长度')
      .onChange(v => {

        // 动态更新堆垛机可移动的水平位置
        positionCtrl.__min = 2.5 - v / 2;
        positionCtrl.__max = -2.5 + v / 2;
        positionCtrl.updateDisplay();

        machine.update()
      });

    // 三维方向控制
    const directionFolder = machineFolder.addFolder('三维定位');

    // 世界坐标位置控制
    directionFolder.add(machine.params.position, 'x', -50, 50, 0.1)
      .name('X轴位置')
      .onChange(v => this._updateStackerPosition(machine));

    directionFolder.add(machine.params.position, 'y', 0, 50, 0.1)
      .name('Y轴位置')
      .onChange(v => this._updateStackerPosition(machine));

    directionFolder.add(machine.params.position, 'z', -50, 50, 0.1)
      .name('Z轴位置')
      .onChange(v => this._updateStackerPosition(machine));

    // 新增锁定/解锁按钮
    machineFolder.add({
      toggleLock: () => {
        if (machine.isPositionLocked) {
          machine.unlockPosition();
        } else {
          machine.lockPosition();
        }
        positionCtrl.updateDisplay();
      }
    }, 'toggleLock').name('锁定/解锁位置');

    // 位置控制
    const positionCtrl = machineFolder.add(machine.params, 'stackerPosition',
      -machine.params.railLength / 2,
      machine.params.railLength / 2,
      0.1
    ).name('水平位置(m)').onChange(v => {
      if (!machine.isPositionLocked) {
        machine.lockPosition(); // 移动位置时自动锁定
      }
      machine.update();
    });

    // 旋转控制
    machineFolder.add(machine.params, 'rotation', 0, 360, 1)
      .name('旋转角度(°)')
      .onChange(v => {
        if (machine.isPositionLocked) {
          // 位置锁定后只在局部坐标系旋转
          // machine.machineGroup.rotation.y = THREE.MathUtils.degToRad(v);
        } else {
          machine.update();
        }
      });

    // 绑定运动速度参数
    machineFolder.add(machine.params, 'speed', 0.01, 0.2, 0.001)
      .name('运动速度');

    // 添加安全开关
    // machineFolder.add(machine.safety, 'emergencyStop')
    //   .name('急停开关');
    // 操作模式切换
    const modeControl = machineFolder.add(machine.params, 'operationMode', [
      'only one', 'all'
    ]).name('操作模式')
      .onChange(v =>
        this._showOperationMode(machine.params.operationMode)
      );

    machineFolder.open();
  }

  // 位置更新逻辑
  _updateStackerPosition(machine) {
    machine.rootGroup.position.copy(machine.params.position);
    machine.update();
  }

  _showOperationMode(mode) {
    const machine = this.targets.machine;
    const machineFolder = this.gui.__folders['堆垛机控制'];// 获取主控制文件夹

    if (mode === 'only one') {
      // 创建专属子文件夹
      this._operationModeFolder = machineFolder.addFolder('单机精控');

      this._operationModeFolder.add(machine.params, 'stackerSerialNumber', 0, machine.params.stackerNum - 1, 1)
        .name('设备序号')
        .onChange(v => {
          // this._focusDevice(v)
          machine.focusDevice(v)
        })

    } else if (mode === 'all') {
      // 清理旧模式控件
      if (this._operationModeFolder) {
        machineFolder.removeFolder(this._operationModeFolder);
      }
    }

    this.gui.updateDisplay();
  }

  // 新增辅助方法
  _focusDevice(index) {
    const machine = this.targets.machine;
    // 实现设备聚焦逻辑（需要StackerMachine类支持）
    if (machine.focusDevice) {
      machine.focusDevice(index);
      // 同步参数显示
      machine.params.position.copy(machine.getDevicePosition(index));
      this.gui.updateDisplay();
    }
  }

  // ========== 立库库位控制方法 ==========
  _addShelvesMachineControls() {
    const shelve = this.targets.shelve;
    const machineFolder = this.gui.addFolder('立库库位');

    machineFolder.add(shelve, 'storageHeight', 3, 10, 1)
      .name('库位高度')
      .onChange(v => shelve.update());

    machineFolder.add(shelve, 'storageLength', 2, 10, 1)
      .name('库位长度')
      .onChange(v => shelve.update());

    machineFolder.add(shelve, 'storageWidth', 2, 10, 1)
      .name('库位深度')
      .onChange(v => shelve.update());

    machineFolder.add(shelve, 'storageLevel', 5, 20, 1)
      .name('库位层数')
      .onChange(v => shelve.update());

    machineFolder.add(shelve.params, 'shelvesDepth', 1, 20, 1)
      .name('库位列数')
      .onChange(v => shelve.update());

    machineFolder.add(shelve.params, 'rowNum', 1, 20, 1)
      .name('库位排数')
      .onChange(v => shelve.update());

    machineFolder.add(shelve.params, 'interval', 5, 25, 1)
      .name('库位排间距')
      .onChange(v => shelve.update());

    machineFolder.add(shelve.params, 'aisleInterval', 5, 25, 1)
      .name('巷道间距')
      .onChange(v => shelve.update());

    machineFolder.open();
  }

  //========== 滚筒输送线控制方法 ==========
  _addRollerConveyorControls() {
    const rollerConveyor = this.targets.rollerConveyor;
    const machineFolder = this.gui.addFolder('滚筒输送线');

    machineFolder.add(rollerConveyor, 'conveyorLength', 5, 24, 1)
      .name('输送线长度')
      .onChange(v => rollerConveyor.update());

    machineFolder.add(rollerConveyor, 'conveyorWidth', 2, 8, 1)
      .name('输送线宽度')
      .onChange(v => rollerConveyor.update());

    machineFolder.add(rollerConveyor, 'conveyorHeight', 2, 8, 1)
      .name('输送线高度')
      .onChange(v => rollerConveyor.update());

    machineFolder.add(rollerConveyor, 'drumRadius', 0.2, 0.5, 0.1)
      .name('滚筒半径')
      .onChange(v => rollerConveyor.update());

    machineFolder.add(rollerConveyor, 'drumSpeed', 0, 0.2, 0.01)
      .name('滚筒转速')
      .onChange(v => rollerConveyor.update());

    machineFolder.add(rollerConveyor, 'liftTransferNum', 2, 5, 1)
      .name('移栽数量')
      .onChange(v => rollerConveyor.update());

    machineFolder.add(rollerConveyor, 'liftTransferSequence', 0, 20, 1)
      .name('移栽序列')
      .onChange(v => rollerConveyor.update());

    // machineFolder.addColor(rollerConveyor.colors, 'drum')
    //   .name('滚筒颜色')
    //   .onChange(() => rollerConveyor.updateMaterial());

    machineFolder.open();
  }

  //========== 拐弯滚筒输送线控制方法 ==========
  _addCurvedRollerConveyorControls() {
    const curvedRollerConveyor = this.targets.curvedRollerConveyor;
    const machineFolder = this.gui.addFolder('滚筒输送线');

    machineFolder.add(curvedRollerConveyor, 'curveRadius', 5, 24, 1)
      .name('转弯半径')
      .onChange(v => curvedRollerConveyor.update());

    machineFolder.add(curvedRollerConveyor, 'angle', 20, 360, 1)
      .name('转弯角度')
      .onChange(v => curvedRollerConveyor.update());

    machineFolder.add(curvedRollerConveyor, 'conveyorWidth', 2, 8, 1)
      .name('输送线宽度')
      .onChange(v => curvedRollerConveyor.update());

    machineFolder.add(curvedRollerConveyor, 'conveyorHeight', 2, 8, 1)
      .name('输送线高度')
      .onChange(v => curvedRollerConveyor.update());

    machineFolder.add(curvedRollerConveyor, 'drumRadius', 0.2, 0.5, 0.1)
      .name('滚筒半径')
      .onChange(v => curvedRollerConveyor.update());

    // machineFolder.add(curvedRollerConveyor, 'drumSpeed', 0, 0.2, 0.01)
    //   .name('滚筒转速')
    //   .onChange(v => curvedRollerConveyor.update());

    // machineFolder.addColor(rollerConveyor.colors, 'drum')
    //   .name('滚筒颜色')
    //   .onChange(() => rollerConveyor.updateMaterial());

    machineFolder.open();
  }

}