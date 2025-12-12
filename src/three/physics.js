// 封装物理引擎 (Cannon.js)
import * as THREE from 'three';
import * as CANNON from 'cannon-es';

function isFunction(val) {
  return typeof val === "function";
}

class Physics {
  constructor(option = {}) {
    this.world = null;
    // this.clock = null; // 移除未使用的时钟变量
    this.timeStep = option.timeStep || 1/60;
    
    // 处理重力参数，如果是THREE.Vector3或普通对象，转换为CANNON.Vec3
    if (option.gravity) {
      if (option.gravity instanceof THREE.Vector3) {
        this.gravity = new CANNON.Vec3(option.gravity.x, option.gravity.y, option.gravity.z);
      } else if (option.gravity instanceof CANNON.Vec3) {
        this.gravity = option.gravity;
      } else {
        this.gravity = new CANNON.Vec3(option.gravity.x || 0, option.gravity.y || -9.82, option.gravity.z || 0);
      }
    } else {
      this.gravity = new CANNON.Vec3(0, -9.82, 0);
    }
    
    this.bodies = new Map(); // 存储物理体，key为Three.js对象或唯一ID
    this.constraints = new Map(); // 存储约束
    
    // 碰撞事件回调
    this.collisionCallbacks = [];
    
    // 动画相关
    this.animationFrameId = null;
    this.updateCallback = null;
    
    // 物理对象与Three.js对象的映射
    this.threeObjectToBody = new WeakMap();
    this.bodyToThreeObject = new WeakMap();
    
    // 维护一个额外的数组来存储所有的映射关系，以便遍历
    this.bodyThreePairs = [];
    
    this.init();
  }
  
  init() {
    // 创建物理世界
    this.world = new CANNON.World();
    this.world.gravity.set(this.gravity.x, this.gravity.y, this.gravity.z);
    
    // 设置默认的碰撞检测算法
    this.world.broadphase = new CANNON.NaiveBroadphase();
    this.world.solver.iterations = 10;
    
    // 移除未使用的时钟
    // this.clock = new THREE.Clock();
    
    // 监听碰撞事件
    this.setupCollisionEvents();
  }
  
  setupCollisionEvents() {
    this.world.addEventListener('collide', (event) => {
      this.collisionCallbacks.forEach(callback => {
        if (isFunction(callback)) {
          callback(event);
        }
      });
    });
  }
  
  // 添加碰撞事件回调
  onCollision(callback) {
    if (isFunction(callback) && !this.collisionCallbacks.includes(callback)) {
      this.collisionCallbacks.push(callback);
    }
    return this;
  }
  
  // 移除碰撞事件回调
  offCollision(callback) {
    const index = this.collisionCallbacks.indexOf(callback);
    if (index > -1) {
      this.collisionCallbacks.splice(index, 1);
    }
    return this;
  }
  
  // 创建物理体
  createBody(shape, bodyOptions = {}) {
    const body = new CANNON.Body(bodyOptions);
    body.addShape(shape);
    return body;
  }
  
  // 添加物理体到世界
  addBody(body, threeObject = null) {
    if (!(body instanceof CANNON.Body)) {
      console.error('添加到物理世界的必须是CANNON.Body实例');
      return false;
    }
    
    this.world.addBody(body);
    const bodyId = body.id || Symbol('body');
    this.bodies.set(bodyId, body);
    
    // 如果提供了Three.js对象，建立映射关系
    if (threeObject) {
      this.threeObjectToBody.set(threeObject, body);
      this.bodyToThreeObject.set(body, threeObject);
      
      // 注释掉同步初始位置和旋转，避免覆盖手动设置的位置
      // this.syncThreeToBody(threeObject, body);
      
      // 添加到映射数组，以便遍历
      this.bodyThreePairs.push({ body, threeObject });
    }
    
    return body;
  }
  
  // 从世界中移除物理体
  removeBody(body) {
    if (!(body instanceof CANNON.Body)) {
      console.error('移除的必须是CANNON.Body实例');
      return false;
    }
    
    const threeObject = this.bodyToThreeObject.get(body);
    if (threeObject) {
      this.threeObjectToBody.delete(threeObject);
      this.bodyToThreeObject.delete(body);
      
      // 从映射数组中移除
      const index = this.bodyThreePairs.findIndex(pair => pair.body === body);
      if (index !== -1) {
        this.bodyThreePairs.splice(index, 1);
      }
    }
    
    const bodyId = body.id || Symbol('body');
    this.bodies.delete(bodyId);
    this.world.removeBody(body);
    
    return true;
  }
  
  // 添加约束
  addConstraint(constraint) {
    if (!(constraint instanceof CANNON.Constraint)) {
      console.error('添加的必须是CANNON.Constraint实例');
      return false;
    }
    
    this.world.addConstraint(constraint);
    const constraintId = constraint.id || Symbol('constraint');
    this.constraints.set(constraintId, constraint);
    
    return constraint;
  }
  
  // 移除约束
  removeConstraint(constraint) {
    if (!(constraint instanceof CANNON.Constraint)) {
      console.error('移除的必须是CANNON.Constraint实例');
      return false;
    }
    
    const constraintId = constraint.id || Symbol('constraint');
    this.constraints.delete(constraintId);
    this.world.removeConstraint(constraint);
    
    return true;
  }
  
  // 同步Three.js对象到物理体
  syncThreeToBody(threeObject, body) {
    if (threeObject && body) {
      // 确保更新矩阵世界
      threeObject.updateMatrixWorld(true);
      
      // 使用世界坐标同步位置
      const worldPosition = threeObject.getWorldPosition(new THREE.Vector3());
      body.position.copy(worldPosition);
      
      // 使用世界坐标同步旋转
      if (threeObject.quaternion) {
        const worldQuaternion = threeObject.getWorldQuaternion(new THREE.Quaternion());
        body.quaternion.copy(worldQuaternion);
      }
    }
  }
  
  // 同步物理体到Three.js对象
  syncBodyToThree(body, threeObject) {
    if (body && threeObject) {
      // 同步位置
      threeObject.position.copy(body.position);
      
      // 同步旋转
      if (body.quaternion && threeObject.quaternion) {
        threeObject.quaternion.copy(body.quaternion);
      }
    }
  }
  
  // 同步所有物理体到Three.js对象
  syncAllBodiesToThree() {
    // 使用bodyThreePairs数组来遍历所有映射关系，避免依赖WeakMap.forEach
    this.bodyThreePairs.forEach(pair => {
      this.syncBodyToThree(pair.body, pair.threeObject);
    });
  }
  
  // 获取Three.js对象对应的物理体
  getBodyFromThreeObject(threeObject) {
    return this.threeObjectToBody.get(threeObject);
  }
  
  // 获取物理体对应的Three.js对象
  getThreeObjectFromBody(body) {
    return this.bodyToThreeObject.get(body);
  }
  
  // 启动物理模拟循环
  start(updateCallback = null) {
    if (this.animationFrameId) return;
    
    this.updateCallback = updateCallback;
    
    const loop = () => {
      // 更新物理世界
      this.update();
      
      // 执行回调
      if (isFunction(this.updateCallback)) {
        this.updateCallback();
      }
      
      this.animationFrameId = requestAnimationFrame(loop);
    };
    
    this.animationFrameId = requestAnimationFrame(loop);
  }
  
  // 停止物理模拟循环
  stop() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }
  
  // 更新物理世界
  update() {
    // 使用固定时间步长更新物理世界
    this.world.step(this.timeStep);
    
    // 同步所有物理体到Three.js对象
    this.syncAllBodiesToThree();
  }
  
  // 设置重力
  setGravity(x, y, z) {
    this.gravity.set(x, y, z);
    if (this.world) {
      this.world.gravity.copy(this.gravity);
    }
    return this;
  }
  
  // 获取重力
  getGravity() {
    return this.gravity.clone();
  }
  
  // 设置时间步长
  setTimeStep(timeStep) {
    this.timeStep = timeStep;
    return this;
  }
  
  // 获取时间步长
  getTimeStep() {
    return this.timeStep;
  }
  
  // 创建常用形状的物理体
  createBoxBody(halfExtents, options = {}) {
    const shape = new CANNON.Box(new CANNON.Vec3(halfExtents.x, halfExtents.y, halfExtents.z));
    return this.createBody(shape, options);
  }
  
  createSphereBody(radius, options = {}) {
    const shape = new CANNON.Sphere(radius);
    return this.createBody(shape, options);
  }
  
  createCylinderBody(radiusTop, radiusBottom, height, numSegments, options = {}) {
    const shape = new CANNON.Cylinder(radiusTop, radiusBottom, height, numSegments);
    return this.createBody(shape, options);
  }
  
  createPlaneBody(options = {}) {
    const shape = new CANNON.Plane();
    return this.createBody(shape, options);
  }
  
  // 销毁物理引擎
  dispose() {
    this.stop();
    
    // 移除所有约束
    this.constraints.forEach(constraint => {
      this.world.removeConstraint(constraint);
    });
    this.constraints.clear();
    
    // 移除所有物理体
    this.bodies.forEach(body => {
      this.world.removeBody(body);
    });
    this.bodies.clear();
    
    // 清空映射
    this.threeObjectToBody.clear();
    this.bodyToThreeObject.clear();
    
    // 清空回调
    this.collisionCallbacks = [];
    this.updateCallback = null;
    
    // 销毁世界
    if (this.world) {
      // Cannon.js没有提供直接的dispose方法，我们只能将其设为null
      this.world = null;
    }
  }
}

export default Physics;
