import * as THREE from 'three';
import { ElMessage } from 'element-plus';

export default class RouteMarker {
  constructor(scene, camera, renderer, draggableObjects, currentEquipment) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.draggableObjects = draggableObjects;
    this.currentEquipment = currentEquipment;
    this.isRouteMarking = false;
    this.routePoints = [];
    this.routeMarkers = [];
    this.routeLine = null;

    // 多条路线支持
    this.routes = [];
    this.currentRouteIndex = -1;
    this.currentRouteColor = '#00ffff'; // 默认路线颜色
    this.routeType = 'main'; // 默认主线
    this.currentBranchParentIndex = -1; // 支线所属的主线索引
    this.currentBranchParentName = -1; // 支线所属的主线名称

    // 光电相关属性
    this.isLightElectricMarking = false;
    this.lightElectrics = []; // 存储所有光电
    this.lightElectricMarkers = []; // 当前标注的光电标记
    this.lightElectricIdCounter = 1; // 光电ID计数器，从1开始

    // 修改点相关属性
    this.isModifyingPoint = false;
    this.modifyingPointIndex = -1;

    // 事件系统
    this.events = {};

    // 监听鼠标点击事件
    this.mouse = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this.clickHandler = this.handleClick.bind(this);

    // 消息提示系统
    this.messageSystem = {
      showMessage: (message, type = 'info') => {
        ElMessage({ message: message, type: type });
      }
    };
  }

  // 设置路线类型
  setRouteType(type) {
    this.routeType = type;
    if (type === 'branch') {
      // 如果是支线模式，需要选择主线作为父路线
      if (this.routes.length === 0) {
        this.messageSystem.showMessage('请先创建主线，再创建支线', 'warning');
      } else {
        this.messageSystem.showMessage('请选择支线汇入的主线', 'info');
      }
    } else {
      this.currentBranchParentIndex = -1;
      this.currentBranchParentName = -1;
    }
  }

  // 事件系统方法
  on(event, callback) {
    if (!this.events[event]) {
      this.events[event] = [];
    }
    this.events[event].push(callback);
  }

  off(event, callback) {
    if (this.events[event]) {
      this.events[event] = this.events[event].filter(cb => cb !== callback);
    }
  }

  emit(event, ...args) {
    if (this.events[event]) {
      this.events[event].forEach(callback => callback(...args));
    }
  }

  // 处理点击事件
  handleClick(event) {
    if (!this.isRouteMarking && !this.isLightElectricMarking && !this.isModifyingPoint) return;

    // 获取点击位置的归一化设备坐标(NDC)
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    // 更新射线投射器
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // 检查是否点击到了可拖拽对象（输送线）
    const intersects = this.raycaster.intersectObjects(this.draggableObjects, true);

    if (intersects.length > 0) {
      // 获取第一个交点
      const intersect = intersects[0];
      const point = intersect.point;

      // 光电标注模式
      if (this.isLightElectricMarking) {
        // 检查是否选择了输送线
        if (this.currentEquipment == null || this.currentEquipment.equipmentType !== 'CONVEYOR') {
          ElMessage({
            message: '请选择输送线作为标注点',
            type: 'warning'
          });
          return;
        }

        // 添加光电点
        const roundedPoint = new THREE.Vector3(
          parseFloat(point.x.toFixed(2)),
          parseFloat(point.y.toFixed(2)),
          parseFloat(point.z.toFixed(2))
        );
        this.addLightElectricPoint(roundedPoint);
        return;
      }

      // 修改点模式
      if (this.isModifyingPoint) {
        // 检查是否选择了输送线
        if (this.currentEquipment == null || this.currentEquipment.equipmentType !== 'CONVEYOR') {
          ElMessage({
            message: '请选择输送线作为标注点',
            type: 'warning'
          });
          return;
        }

        // 修改标注点
        const roundedPoint = new THREE.Vector3(
          parseFloat(point.x.toFixed(2)),
          parseFloat(point.y.toFixed(2)),
          parseFloat(point.z.toFixed(2))
        );

        // 检查liftTransferFlag，如果为TRUE则保存uuid
        let uuid = null;
        if (this.currentEquipment && this.currentEquipment.liftTransferFlag === true) {
          uuid = this.currentEquipment.group.userData.liftTransferFlagUUid;
        }
        
        this.modifyRoutePoint(roundedPoint, uuid);
        return;
      }

      // 路线标注模式
      if (this.isRouteMarking && !this.isModifyingPoint) {
        // 检查是否选择了输送线
        if (this.currentEquipment == null || this.currentEquipment.equipmentType !== 'CONVEYOR') {
          ElMessage({
            message: '请选择输送线作为标注点',
            type: 'warning'
          });
          return;
        }

        // 检查是否允许添加标志点
        // 如果已经保存了路线（currentRouteIndex >= 0）且没有正在编辑的路线点（routePoints.length === 0），则不允许添加
        if (this.currentRouteIndex >= 0 && this.routePoints.length === 0) {
          this.messageSystem.showMessage('请点击"新建路线"开始新的标注', 'warning');
          return;
        }

        // 支线模式下先选择父路线
        if (this.routeType === 'branch' && this.currentBranchParentName === -1) {
          // 查找点击的标记点属于哪个主线
          for (let i = 0; i < this.routes.length; i++) {
            const route = this.routes[i];
            if (route.markers.includes(intersect.object)) {
              this.currentBranchParentIndex = i;
              this.currentBranchParentName = route.name;
              this.messageSystem.showMessage(`已选择主线 "${route.name}" 作为支线父路线`, 'success');
              return;
            }
          }
          this.messageSystem.showMessage('请点击主线的标记点来选择父路线', 'warning');
          return;
        }

        // 添加标注点
        const roundedPoint = new THREE.Vector3(
          parseFloat(point.x.toFixed(2)),
          parseFloat(point.y.toFixed(2)),
          parseFloat(point.z.toFixed(2))
        );

        // 检查liftTransferFlag，如果为TRUE则保存uuid
        let uuid = null;
        if (this.currentEquipment && this.currentEquipment.liftTransferFlag === true) {
          uuid = this.currentEquipment.group.userData.liftTransferFlagUUid;
        }
        
        this.addRoutePoint(roundedPoint, uuid);
      }
    } else {
      if (this.isLightElectricMarking) {
        this.messageSystem.showMessage('请点击输送线添加光电点', 'warning');
      } else if (this.isModifyingPoint) {
        this.messageSystem.showMessage('请点击输送线修改标注点', 'warning');
      } else if (this.routeType === 'branch' && this.currentBranchParentIndex === -1) {
        this.messageSystem.showMessage('请点击主线的标记点来选择父路线', 'warning');
      } else {
        this.messageSystem.showMessage('请点击输送线添加标注点', 'warning');
      }
    }
  }

  // 切换光电标注模式
  toggleLightElectricMarking() {
    this.isLightElectricMarking = !this.isLightElectricMarking;

    if (this.isLightElectricMarking) {
      // 开始光电标注，添加点击事件监听
      if (this.currentRouteIndex === -1) {
        this.messageSystem.showMessage('请先选择一条路线', 'warning');
        this.isLightElectricMarking = false;
        return false;
      }
      this.renderer.domElement.addEventListener('click', this.clickHandler);
      this.messageSystem.showMessage('开始光电标注，点击输送线添加光电点', 'info');
    } else {
      // 退出光电标注，清除光电标记
      this.clearLightElectric();
      // 只有在既不是路线标注模式也不是光电标注模式时，才移除点击事件监听器
      if (!this.isRouteMarking) {
        this.renderer.domElement.removeEventListener('click', this.clickHandler);
      }
      this.messageSystem.showMessage('已退出光电标注', 'info');
    }

    return this.isLightElectricMarking;
  }

  // 添加光电点
  addLightElectricPoint(point) {
    // 校验：判断光电点是否位于所选线路的线段之间
    if (!this.isPointOnRouteSegments(point)) {
      this.messageSystem.showMessage('光电点必须位于所选线路的线段之间', 'warning');
      return;
    }

    // 创建透明正方体作为光电标记
    const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
    const cubeMaterial = new THREE.MeshBasicMaterial({
      color: 0x00ff00,
      transparent: true,
      opacity: 0.5
    });
    const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
    cube.position.copy(point);

    // 添加到场景
    this.scene.add(cube);

    // 生成光电ID（三位数字，不足补零）
    const lightElectricId = String(this.lightElectricIdCounter).padStart(3, '0');
    this.lightElectricIdCounter++;

    // 创建文字纹理
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.width = 128;
    canvas.height = 32;
    context.fillStyle = 'rgba(0, 0, 0, 0.8)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'white';
    context.font = '24px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(`${lightElectricId}`, canvas.width / 2, canvas.height / 2);

    // 创建Sprite纹理
    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    // 创建Sprite
    const spriteMaterial = new THREE.SpriteMaterial({
      map: texture,
      transparent: true
    });
    const sprite = new THREE.Sprite(spriteMaterial);
    sprite.position.set(point.x, point.y + 1, point.z); // 放在正方体上方
    sprite.scale.set(2, 0.5, 1); // 设置大小
    this.scene.add(sprite);

    // 保存标记和点
    this.lightElectricMarkers.push(cube);
    this.lightElectricMarkers.push(sprite);

    // 创建光电数据
    const lightElectricData = {
      id: lightElectricId,
      position: point.clone(),
      routeIndex: this.currentRouteIndex
    };

    // 保存光电数据
    this.lightElectrics.push(lightElectricData);

    // 触发事件
    this.emit('light-electric-added', lightElectricData);
    this.messageSystem.showMessage(`已添加光电 ${lightElectricId}`, 'success');
  }

  // 清除当前光电标记
  clearLightElectric() {
    // 移除所有光电标记
    this.lightElectricMarkers.forEach(marker => {
      this.scene.remove(marker);
    });
    this.lightElectricMarkers = [];
  }

  // 撤销上一个光电点
  undoLastLightElectric() {
    if (this.lightElectricMarkers.length === 0 || this.lightElectrics.length === 0) {
      this.messageSystem.showMessage('没有可撤销的光电点', 'warning');
      return false;
    }

    // 移除最后一个光电的两个标记：文字提示（Sprite）和3D模型（Cube）
    // 注意：添加时的顺序是先添加Cube，再添加Sprite，所以弹出顺序相反
    const spriteMarker = this.lightElectricMarkers.pop();
    this.scene.remove(spriteMarker);
    
    const cubeMarker = this.lightElectricMarkers.pop();
    this.scene.remove(cubeMarker);

    // 移除最后一个光电数据
    const lastLightElectric = this.lightElectrics.pop();

    // 减少ID计数器，确保下次添加时ID编号连续
    this.lightElectricIdCounter--;

    // 触发事件
    this.emit('light-electric-removed', lastLightElectric);
    this.messageSystem.showMessage(`已撤销光电 ${lastLightElectric.id}`, 'success');

    return true;
  }

  // 校验光电点是否位于所选线路的线段之间
  isPointOnRouteSegments(point) {
    // 获取当前选择的路线
    if (this.currentRouteIndex === -1 || this.routes.length === 0) {
      return false;
    }
    
    const route = this.routes[this.currentRouteIndex];
    const routePoints = route.points;
    
    // 如果路线点少于2个，无法形成线段
    if (routePoints.length < 2) {
      return false;
    }
    
    // 遍历路线中的每条线段
    for (let i = 1; i < routePoints.length; i++) {
      const startPoint = routePoints[i - 1].point;
      const endPoint = routePoints[i].point;
      
      // 计算线段在三个轴上的差值
      const diffX = Math.abs(endPoint.x - startPoint.x);
      const diffY = Math.abs(endPoint.y - startPoint.y);
      const diffZ = Math.abs(endPoint.z - startPoint.z);
      
      // 找出差值最大的轴
      let maxDiffAxis = 'x';
      let maxDiff = diffX;
      
      if (diffY > maxDiff) {
        maxDiffAxis = 'y';
        maxDiff = diffY;
      }
      
      if (diffZ > maxDiff) {
        maxDiffAxis = 'z';
        maxDiff = diffZ;
      }
      
      // 计算光电点在该轴上的投影是否在线段范围内
      let isOnSegment = false;
      
      switch (maxDiffAxis) {
        case 'x':
          // 检查x轴投影是否在线段范围内，同时检查y和z轴是否接近线段
          const minX = Math.min(startPoint.x, endPoint.x);
          const maxX = Math.max(startPoint.x, endPoint.x);
          const minY = Math.min(startPoint.y, endPoint.y);
          const maxY = Math.max(startPoint.y, endPoint.y);
          const minZ = Math.min(startPoint.z, endPoint.z);
          const maxZ = Math.max(startPoint.z, endPoint.z);
          
          // 允许一定的误差范围（1个单位）
          if (point.x >= minX && point.x <= maxX && 
              point.y >= minY - 1 && point.y <= maxY + 1 && 
              point.z >= minZ - 1 && point.z <= maxZ + 1) {
            isOnSegment = true;
          }
          break;
          
        case 'y':
          // 检查y轴投影是否在线段范围内，同时检查x和z轴是否接近线段
          const minXy = Math.min(startPoint.x, endPoint.x);
          const maxXy = Math.max(startPoint.x, endPoint.x);
          const minYy = Math.min(startPoint.y, endPoint.y);
          const maxYy = Math.max(startPoint.y, endPoint.y);
          const minZy = Math.min(startPoint.z, endPoint.z);
          const maxZy = Math.max(startPoint.z, endPoint.z);
          
          // 允许一定的误差范围（1个单位）
          if (point.y >= minYy && point.y <= maxYy && 
              point.x >= minXy - 1 && point.x <= maxXy + 1 && 
              point.z >= minZy - 1 && point.z <= maxZy + 1) {
            isOnSegment = true;
          }
          break;
          
        case 'z':
          // 检查z轴投影是否在线段范围内，同时检查x和y轴是否接近线段
          const minXz = Math.min(startPoint.x, endPoint.x);
          const maxXz = Math.max(startPoint.x, endPoint.x);
          const minYz = Math.min(startPoint.y, endPoint.y);
          const maxYz = Math.max(startPoint.y, endPoint.y);
          const minZz = Math.min(startPoint.z, endPoint.z);
          const maxZz = Math.max(startPoint.z, endPoint.z);
          
          // 允许一定的误差范围（1个单位）
          if (point.z >= minZz && point.z <= maxZz && 
              point.x >= minXz - 1 && point.x <= maxXz + 1 && 
              point.y >= minYz - 1 && point.y <= maxYz + 1) {
            isOnSegment = true;
          }
          break;
      }
      
      // 如果光电点在任何一条线段范围内，返回true
      if (isOnSegment) {
        return true;
      }
    }
    
    // 如果光电点不在任何线段范围内，返回false
    return false;
  }

  // 获取所有光电数据
  getAllLightElectrics() {
    return this.lightElectrics;
  }

  // 根据路线索引获取光电数据
  getLightElectricsByRouteIndex(routeIndex) {
    return this.lightElectrics.filter(le => le.routeIndex === routeIndex);
  }

  // 修改光电ID
  updateLightElectricId(oldId, newId) {
    // 检查新ID是否已经存在
    const idExists = this.lightElectrics.some(le => le.id === newId);
    if (idExists) {
      this.messageSystem.showMessage(`光电ID ${newId} 已存在`, 'warning');
      return false;
    }

    // 查找并修改光电ID
    const lightElectricIndex = this.lightElectrics.findIndex(le => le.id === oldId);
    if (lightElectricIndex === -1) {
      this.messageSystem.showMessage(`未找到ID为 ${oldId} 的光电点`, 'warning');
      return false;
    }

    // 先查找当前路线中显示的光电标记（使用旧ID）
    const routeLightElectrics = this.getLightElectricsByRouteIndex(this.currentRouteIndex);
    const currentLightElectricIndex = routeLightElectrics.findIndex(le => le.id === oldId);

    // 修改光电ID
    this.lightElectrics[lightElectricIndex].id = newId;

    // 更新对应的Sprite文字
    if (currentLightElectricIndex !== -1) {
      // 每个光电点有两个标记：cube和sprite，所以索引是currentLightElectricIndex * 2 + 1
      const spriteIndex = currentLightElectricIndex * 2 + 1;
      if (this.lightElectricMarkers[spriteIndex] && this.lightElectricMarkers[spriteIndex] instanceof THREE.Sprite) {
        const sprite = this.lightElectricMarkers[spriteIndex];
        
        // 创建新的文字纹理
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 128;
        canvas.height = 32;
        context.fillStyle = 'rgba(0, 0, 0, 0.8)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = 'white';
        context.font = '24px Arial';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(`${newId}`, canvas.width / 2, canvas.height / 2);

        // 更新Sprite纹理
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        sprite.material.map = texture;
        sprite.material.needsUpdate = true;
      }
    } else {
      // 如果没有找到当前显示的标记，刷新当前路线的光电显示
      this.showLightElectricsForRoute(this.currentRouteIndex);
    }

    // 触发事件
    this.emit('light-electric-updated', this.lightElectrics[lightElectricIndex]);
    this.messageSystem.showMessage(`光电ID已从 ${oldId} 修改为 ${newId}`, 'success');

    return true;
  }

  // 添加路线点
  addRoutePoint(point, uuid = null) {
    // 创建路线标记
    const markerGeometry = new THREE.SphereGeometry(0.3, 16, 16);
    const markerMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const marker = new THREE.Mesh(markerGeometry, markerMaterial);
    marker.position.copy(point);

    // 添加到场景
    this.scene.add(marker);

    // 保存标记和点（包含uuid信息）
    this.routeMarkers.push(marker);
    this.routePoints.push({
      point: point.clone(),
      uuid: uuid,
      lift: false
    });

    // 更新路线线
    this.updateRouteLine();

    // 触发事件，包含uuid信息
    this.emit('point-added', point, uuid);
  }

  // 修改路线点
  modifyRoutePoint(point, uuid = null) {
    if (this.isModifyingPoint && this.modifyingPointIndex >= 0) {
      // 检查是修改当前编辑的路线还是已保存的路线
      if (this.currentRouteIndex >= 0 && this.routes.length > this.currentRouteIndex) {
        // 修改已保存的路线
        const route = this.routes[this.currentRouteIndex];
        if (this.modifyingPointIndex < route.points.length) {
          // 保留原有的lift标记
          const existingLift = route.points[this.modifyingPointIndex].lift;
          // 更新路线点数据
          route.points[this.modifyingPointIndex] = {
            point: point.clone(),
            uuid: uuid,
            lift: existingLift
          };

          // 更新3D标记位置
          if (route.markers && route.markers[this.modifyingPointIndex]) {
            route.markers[this.modifyingPointIndex].position.copy(point);
          }

          // 更新路线线
          if (route.line) {
            const pointCoordinates = route.points.map(item => item.point);
            route.line.geometry.setFromPoints(pointCoordinates);
          }

          // 触发事件，包含uuid信息
          this.emit('point-modified', this.modifyingPointIndex, point, uuid);

          // 重置修改状态
          this.isModifyingPoint = false;
          this.modifyingPointIndex = -1;

          this.messageSystem.showMessage('标注点已修改', 'success');
        } else {
          this.messageSystem.showMessage('无效的标注点索引', 'warning');
          this.isModifyingPoint = false;
          this.modifyingPointIndex = -1;
        }
      } else if (this.modifyingPointIndex < this.routePoints.length) {
        // 修改当前编辑的路线
        // 更新路线点数据
        this.routePoints[this.modifyingPointIndex] = {
          point: point.clone(),
          uuid: uuid
        };

        // 更新3D标记位置
        if (this.routeMarkers[this.modifyingPointIndex]) {
          this.routeMarkers[this.modifyingPointIndex].position.copy(point);
        }

        // 更新路线线
        this.updateRouteLine();

        // 触发事件，包含uuid信息
        this.emit('point-modified', this.modifyingPointIndex, point, uuid);

        // 重置修改状态
        this.isModifyingPoint = false;
        this.modifyingPointIndex = -1;

        this.messageSystem.showMessage('标注点已修改', 'success');
      } else {
        this.messageSystem.showMessage('无效的标注点索引', 'warning');
        this.isModifyingPoint = false;
        this.modifyingPointIndex = -1;
      }
    }
  }

  // 开始修改路线点
  startModifyPoint(index) {
    if (index >= 0) {
      // 检查是修改当前编辑的路线还是已保存的路线
      if (this.currentRouteIndex >= 0 && this.routes.length > this.currentRouteIndex) {
        // 修改已保存的路线
        const route = this.routes[this.currentRouteIndex];
        if (index < route.points.length) {
          this.isModifyingPoint = true;
          this.modifyingPointIndex = index;
          
          // 高亮显示要修改的点
          this.highlightPointForSavedRoute(this.currentRouteIndex, index);
        } else {
          this.messageSystem.showMessage('无效的标注点索引', 'warning');
        }
      } else if (index < this.routePoints.length) {
        // 修改当前编辑的路线
        this.isModifyingPoint = true;
        this.modifyingPointIndex = index;
        
        // 高亮显示要修改的点
        this.highlightPoint(index);
      } else {
        this.messageSystem.showMessage('无效的标注点索引', 'warning');
      }
    } else {
      this.messageSystem.showMessage('无效的标注点索引', 'warning');
    }
  }

  // 高亮显示点
  highlightPoint(index) {
    // 重置所有点的颜色
    this.routeMarkers.forEach(marker => {
      if (marker.material) {
        marker.material.color.set(0xff0000); // 恢复默认红色
      }
    });

    // 高亮显示选中的点
    if (index >= 0 && index < this.routeMarkers.length) {
      const marker = this.routeMarkers[index];
      if (marker.material) {
        marker.material.color.set(0x00ff00); // 设置为绿色
      }
    }
  }

  // 高亮显示已保存路线中的点
  highlightPointForSavedRoute(routeIndex, pointIndex) {
    // 重置所有路线的点颜色
    this.routes.forEach(route => {
      if (route.markers) {
        route.markers.forEach(marker => {
          if (marker.material) {
            marker.material.color.set(0xff0000); // 恢复默认红色
          }
        });
      }
    });

    // 高亮显示选中的点
    if (routeIndex >= 0 && routeIndex < this.routes.length) {
      const route = this.routes[routeIndex];
      if (route.markers && pointIndex < route.markers.length) {
        const marker = route.markers[pointIndex];
        if (marker.material) {
          marker.material.color.set(0x00ff00); // 设置为绿色
        }
      }
    }
  }

  // 添加方向箭头
  addDirectionArrow(route) {
    if (route.points.length < 2) return;

    // 起点箭头
    const startPoint = route.points[0].point;
    const startArrow = this.createArrow(startPoint, route.points[1].point, route.color);
    this.scene.add(startArrow);
    route.markers.push(startArrow);

    // 终点箭头
    const endPoint = route.points[route.points.length - 1].point;
    const prevPoint = route.points[route.points.length - 2].point;
    const endArrow = this.createArrow(endPoint, prevPoint, route.color);
    this.scene.add(endArrow);
    route.markers.push(endArrow);
  }

  // 创建箭头
  createArrow(position, target, color) {
    const direction = new THREE.Vector3().subVectors(target, position).normalize();
    const arrowHelper = new THREE.ArrowHelper(direction, position, 1, color, 0.5, 0.3);
    return arrowHelper;
  }

  // 更新路线线
  updateRouteLine() {
    // 如果路线点少于2个，不显示路线线
    if (this.routePoints.length < 2) {
      if (this.routeLine) {
        this.scene.remove(this.routeLine);
        this.routeLine = null;
      }
      return;
    }

    // 提取所有点坐标
    const pointCoordinates = this.routePoints.map(item => item.point);

    // 创建路线线几何体
    const lineGeometry = new THREE.BufferGeometry().setFromPoints(pointCoordinates);

    // 创建路线线材质
    const lineMaterial = new THREE.LineBasicMaterial({
      color: this.currentRouteColor,
      linewidth: 10
    });

    // 如果已有路线线，先移除
    if (this.routeLine) {
      this.scene.remove(this.routeLine);
    }

    // 创建新的路线线
    this.routeLine = new THREE.Line(lineGeometry, lineMaterial);
    this.scene.add(this.routeLine);
  }

  // 开始新路线
  startNewRoute() {
    // 清除当前路线点和标记
    this.clearRoute();

    // 重置当前路线颜色为默认值
    this.currentRouteColor = '#00ffff';

    // 重置当前路线索引为-1，表示开始新的路线标注
    this.currentRouteIndex = -1;

    // 设置路线标注状态为true，确保可以添加新标注点
    this.isRouteMarking = true;
  }

  // 保存当前路线
  saveCurrentRoute(name, color) {
    if (this.routePoints.length < 2) {
      this.messageSystem.showMessage('路线点不足，无法保存', 'warning');
      return false;
    }

    // 保存路线信息
    const route = {
      name: name,
      points: [...this.routePoints],
      markers: [...this.routeMarkers],
      line: this.routeLine,
      color: color,
      length: this.calculateRouteLength(),
      routeType: this.routeType,
      parentName: this.routeType === 'branch' ? this.currentBranchParentName : -1
    };

    if (this.currentRouteIndex >= 0) {
      // 更新现有路线
      // 先移除旧路线的标记点和线
      const oldRoute = this.routes[this.currentRouteIndex];
      oldRoute.markers.forEach(marker => this.scene.remove(marker));
      if (oldRoute.line) {
        this.scene.remove(oldRoute.line);
      }

      // 更新路线数据
      this.routes[this.currentRouteIndex] = route;
    } else {
      // 保存新路线
      this.routes.push(route);
      this.currentRouteIndex = this.routes.length - 1;
    }

    // 添加方向箭头
    this.addDirectionArrow(route);

    this.updateRouteColor(this.routes.length - 1, color);

    // 重置当前路线
    this.routePoints = [];
    this.routeMarkers = [];
    this.routeLine = null;
    this.currentRouteColor = '#00ffff';
    this.currentBranchParentIndex = -1;
    this.currentBranchParentName = -1;

    return true;
  }

  // 保存光电数据前的校验
  validateLightElectricsForCurrentRoute() {
    // 获取当前路线
    if (this.currentRouteIndex === -1 || this.routes.length === 0) {
      this.messageSystem.showMessage('请先选择一条路线', 'warning');
      return false;
    }

    const route = this.routes[this.currentRouteIndex];
    
    // 遍历所有光电点，检查是否都位于当前路线的线段之间
    for (const lightElectric of this.lightElectrics) {
      // 只有当光电点的routeIndex与当前路线索引匹配时，才需要检查
      if (lightElectric.routeIndex === this.currentRouteIndex) {
        if (!this.isPointOnRouteSegments(lightElectric.position)) {
          this.messageSystem.showMessage(`光电 ${lightElectric.id} 不在当前路线的线段之间，保存失败`, 'error');
          return false;
        }
      }
    }

    return true;
  }

  // 显示特定路线的光电
  showLightElectricsForRoute(index) {
    // 隐藏所有现有光电标记
    this.lightElectricMarkers.forEach(marker => {
      this.scene.remove(marker);
    });
    this.lightElectricMarkers = [];

    // 只显示当前路线的光电
    const routeLightElectrics = this.getLightElectricsByRouteIndex(index);
    routeLightElectrics.forEach(lightElectric => {
      // 创建光电模型
      const cubeGeometry = new THREE.BoxGeometry(1, 1, 1);
      const cubeMaterial = new THREE.MeshBasicMaterial({
        color: 0x00ff00,
        transparent: true,
        opacity: 0.5
      });
      const cube = new THREE.Mesh(cubeGeometry, cubeMaterial);
      cube.position.copy(lightElectric.position);
      this.scene.add(cube);

      // 创建文字纹理
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.width = 128;
      canvas.height = 32;
      context.fillStyle = 'rgba(0, 0, 0, 0.8)';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.fillStyle = 'white';
      context.font = '24px Arial';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(`${lightElectric.id}`, canvas.width / 2, canvas.height / 2);

      // 创建Sprite纹理
      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;

      // 创建Sprite
      const spriteMaterial = new THREE.SpriteMaterial({
        map: texture,
        transparent: true
      });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.position.set(lightElectric.position.x, lightElectric.position.y + 1, lightElectric.position.z);
      sprite.scale.set(2, 0.5, 1);
      this.scene.add(sprite);

      // 保存标记
      this.lightElectricMarkers.push(cube);
      this.lightElectricMarkers.push(sprite);
    });
  }

  // 加载路线
  loadRoute(index) {
    if (index < 0 || index >= this.routes.length) {
      this.messageSystem.showMessage('无效的路线索引', 'error');
      return false;
    }

    // 保存当前正在编辑的路线
    if (this.routePoints.length > 1 && this.currentRouteIndex === -1) {
      this.finishRoute();
    }

    // 清除当前路线
    this.clearRoute();

    // 隐藏所有路线和光电
    this.hideAllRoutes();

    // 显示选中的路线
    const route = this.routes[index];
    route.markers.forEach(marker => this.scene.add(marker));
    if (route.line) {
      this.scene.add(route.line);
    }

    // 如果是支线，同时显示对应的主线
    if (route.routeType === 'branch' && route.parentName) {
      const mainRoute = this.routes.find(r => r.name === route.parentName);
      if (mainRoute) {
        mainRoute.markers.forEach(marker => this.scene.add(marker));
        if (mainRoute.line) {
          this.scene.add(mainRoute.line);
        }
      }
    }

    // 更新当前路线索引
    this.currentRouteIndex = index;

    // 显示当前路线的光电
    this.showLightElectricsForRoute(index);

    return true;
  }

  // 隐藏所有路线和光电
  hideAllRoutes() {
    // 隐藏所有路线
    this.routes.forEach(route => {
      route.markers.forEach(marker => this.scene.remove(marker));
      if (route.line) {
        this.scene.remove(route.line);
      }
    });
    
    // 隐藏所有光电
    this.lightElectricMarkers.forEach(marker => {
      this.scene.remove(marker);
    });
  }

  // 显示指定路线
  showRoute(index) {
    if (index < 0 || index >= this.routes.length) {
      this.messageSystem.showMessage('无效的路线索引', 'error');
      return false;
    }

    const route = this.routes[index];
    route.markers.forEach(marker => this.scene.add(marker));
    if (route.line) {
      this.scene.add(route.line);
    }
    console.log("加载成功")
    return true;
  }

  // 删除路线
  deleteRoute(index) {
    if (index < 0 || index >= this.routes.length) {
      this.messageSystem.showMessage('无效的路线索引', 'error');
      return false;
    }

    // 获取要删除的路线
    const route = this.routes[index];

    // 从场景中移除路线的标记点和线
    route.markers.forEach(marker => this.scene.remove(marker));
    if (route.line) {
      this.scene.remove(route.line);
    }

    // 从路线数组中删除
    this.routes.splice(index, 1);

    // 如果删除的是当前选中的路线，重置当前路线索引
    if (this.currentRouteIndex === index) {
      this.currentRouteIndex = -1;
      this.clearRoute();
    } else if (this.currentRouteIndex > index) {
      // 如果删除的路线在当前选中路线之前，调整当前路线索引
      this.currentRouteIndex--;
    }

    this.messageSystem.showMessage(`路线 "${route.name}" 已删除`, 'success');
    return true;
  }

  // 更新路线颜色
  updateRouteColor(index, color) {
    if (index < 0 || index >= this.routes.length) {
      this.messageSystem.showMessage('无效的路线索引', 'error');
      return false;
    }

    const route = this.routes[index];
    route.color = color;

    // 更新路线线的颜色
    if (route.line) {
      route.line.material.color.set(color);
    }

    return true;
  }

  // 撤销上一个标记点
  undoLastPoint() {
    if (this.routePoints.length === 0) {
      this.messageSystem.showMessage('没有可撤销的路线点', 'warning');
      return;
    }

    // 移除最后一个标记点
    const lastMarker = this.routeMarkers.pop();
    if (lastMarker) {
      this.scene.remove(lastMarker);
    }

    // 移除最后一个点
    this.routePoints.pop();

    // 更新路线线
    this.updateRouteLine();

    // 触发事件
    this.emit('point-removed');

    this.messageSystem.showMessage('已撤销上一个路线点');
  }

  // 清除路线
  clearRoute() {
    // 移除所有标记点
    this.routeMarkers.forEach(marker => {
      this.scene.remove(marker);
    });

    // 移除路线线
    if (this.routeLine) {
      this.scene.remove(this.routeLine);
      this.routeLine = null;
    }

    // 清空路线点
    this.routePoints = [];
    this.routeMarkers = [];
  }

  // 完成路线
  finishRoute() {
    if (this.routePoints.length < 2) {
      this.messageSystem.showMessage('路线点不足，无法完成标注', 'warning');
      return null;
    }

    // 支线模式下检查终点是否与主线相交
    if (this.routeType === 'branch' && this.currentBranchParentIndex !== -1) {
      const parentRoute = this.routes[this.currentBranchParentIndex];
      const firstPoint = this.routePoints[0].point;
      const lastPoint = this.routePoints[this.routePoints.length - 1].point;
      
      // 检查支线的起点或终点是否与主线的任意线段相交（而不仅仅是点）
      let intersects = false;
      for (let i = 1; i < parentRoute.points.length; i++) {
        const startPoint = parentRoute.points[i - 1].point;
        const endPoint = parentRoute.points[i].point;
        
        // 计算起点到线段的最短距离
        const startDistance = this.pointToLineDistance(firstPoint, startPoint, endPoint);
        // 计算终点到线段的最短距离
        const endDistance = this.pointToLineDistance(lastPoint, startPoint, endPoint);
        
        // 只要起点或终点距离主线线段小于2个单位，就认为相交
        if (startDistance < 2.0 || endDistance < 2.0) { // 允许2个单位的误差
          intersects = true;
          break;
        }
      }
      
      if (!intersects) {
        this.messageSystem.showMessage('支线起点或终点未与主线相交，请调整位置（允许2个单位误差）', 'warning');
        return null;
      }
    }

    // 计算路线长度
    const length = this.calculateRouteLength();

    // 构建路线数据
    const routeData = {
      points: [...this.routePoints],
      length: parseFloat(length.toFixed(2)),
      color: this.currentRouteColor,
      type: this.routeType,
      parentIndex: this.currentBranchParentName
    };

    // 触发路线完成事件
    this.emit('route-finished', routeData);

    this.messageSystem.showMessage(`路线标注完成，共 ${this.routePoints.length} 个点，长度为 ${length.toFixed(2)} 单位`);

    return routeData;
  }

  // 计算路线长度
  calculateRouteLength() {
    let length = 0;
    for (let i = 1; i < this.routePoints.length; i++) {
      length += this.routePoints[i].point.distanceTo(this.routePoints[i - 1].point);
    }
    return parseFloat(length.toFixed(2));
  }

  // 计算点到线段的最短距离
  pointToLineDistance(point, lineStart, lineEnd) {
    const v = lineEnd.clone().sub(lineStart);
    const w = point.clone().sub(lineStart);
    const c1 = w.dot(v);
    if (c1 <= 0) return w.length();
    const c2 = v.dot(v);
    if (c2 <= c1) return point.distanceTo(lineEnd);
    const b = c1 / c2;
    const pb = lineStart.clone().add(v.multiplyScalar(b));
    return point.distanceTo(pb);
  }

  // 切换路线标注模式
  toggleRouteMarking() {
    this.isRouteMarking = !this.isRouteMarking;

    if (this.isRouteMarking) {
      // 开始路线标注，添加点击事件监听
      this.renderer.domElement.addEventListener('click', this.clickHandler);
    } else if (!this.isLightElectricMarking) {
      // 只有在既不是路线标注模式也不是光电标注模式时，才移除点击事件监听器
      this.renderer.domElement.removeEventListener('click', this.clickHandler);
    }

    return this.isRouteMarking;
  }

  // 更新所有路线
  updateAllRoutes(newRoutes) {
    // 清除现有所有路线
    this.hideAllRoutes();
    this.routes = [];
    
    // 清除现有所有光电
    this.clearLightElectric();
    this.lightElectrics = [];

    // 添加新路线
    newRoutes.forEach((route, routeIndex) => {
      // 对路线点进行四舍五入到两位小数
      const roundedPoints = route.points.map(item => {
        // 检查item是否包含point属性（新结构）或直接是Vector3对象（旧结构）
        if (item.point) {
          // 新结构：包含point和uuid
          return {
            point: new THREE.Vector3(
              parseFloat(item.point.x.toFixed(2)),
              parseFloat(item.point.y.toFixed(2)),
              parseFloat(item.point.z.toFixed(2))
            ),
            uuid: item.uuid,
            lift: item.lift
          };
        } else {
          // 旧结构：直接是Vector3对象
          return {
            point: new THREE.Vector3(
              parseFloat(item.x.toFixed(2)),
              parseFloat(item.y.toFixed(2)),
              parseFloat(item.z.toFixed(2))
            ),
            uuid: null,
            lift: item.lift
          };
        }
      });

      // 创建标记点
      const markers = roundedPoints.map(item => {
        const markerGeometry = new THREE.SphereGeometry(0.3, 16, 16);
        const markerMaterial = new THREE.MeshBasicMaterial({ color: 0xff0000 });
        const marker = new THREE.Mesh(markerGeometry, markerMaterial);
        marker.position.copy(item.point);
        return marker;
      });

      // 创建路线线
      const pointCoordinates = roundedPoints.map(item => item.point);
      const lineGeometry = new THREE.BufferGeometry().setFromPoints(pointCoordinates);
      const lineMaterial = new THREE.LineBasicMaterial({
        color: route.color,
        linewidth: 2
      });
      const line = new THREE.Line(lineGeometry, lineMaterial);

      // 保存路线
      const newRoute = {
        name: route.name,
        points: roundedPoints,
        markers: markers,
        line: line,
        color: route.color,
        length: parseFloat(route.length.toFixed(2))
      };
      this.routes.push(newRoute);
      
      // 保存路线的光电数据到内存中，不自动显示
      if (route.lightElectrics) {
        route.lightElectrics.forEach(lightElectric => {
          // 设置正确的路线索引
          const updatedLightElectric = {
            ...lightElectric,
            routeIndex: routeIndex // 使用当前路线在数组中的索引作为routeIndex
          };
          
          // 保存光电数据到内存中
          this.lightElectrics.push(updatedLightElectric);
          
          // 更新ID计数器
          const idNumber = parseInt(lightElectric.id);
          if (idNumber >= this.lightElectricIdCounter) {
            this.lightElectricIdCounter = idNumber + 1;
          }
        });
      }
    });

    // 显示所有路线
    this.routes.forEach(route => {
      route.markers.forEach(marker => this.scene.add(marker));
      if (route.line) {
        this.scene.add(route.line);
      }
    });
  }

  // 销毁实例
  destroy() {
    // 移除事件监听
    this.renderer.domElement.removeEventListener('click', this.clickHandler);

    // 清除所有路线
    this.clearRoute();
    this.clearLightElectric();

    // 清除所有保存的路线
    this.routes.forEach(route => {
      route.markers.forEach(marker => this.scene.remove(marker));
      if (route.line) {
        this.scene.remove(route.line);
      }
    });
    this.routes = [];

    // 清除所有光电
    this.lightElectrics.forEach(lightElectric => {
      // 清除光电数据，实际标记在添加时已通过clearLightElectric清除
    });
    this.lightElectrics = [];

    // 清除事件
    this.events = {};
  }

}