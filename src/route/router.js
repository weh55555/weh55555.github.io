import { createWebHistory, createRouter } from 'vue-router'

const routes = [
  // {
  //   path: '/',
  //   component: () => import('@/home.vue'),
  // },

  {
    path: '/three.js',
    component: () => import('@/home.vue'),
  },

  //  立方体
  {
    path: '/cube',
    component: () => import('../components/cube.vue'),
    name: "cube"
  },

  // 护栏
  {
    path: '/guardrail',
    component: () => import('../components/guardrail.vue'),
    name: "guardrail"
  },

  // 周转箱
  {
    path: '/turnoverBox',
    component: () => import('../components/turnoverBox.vue'),
    name: "turnoverBox"
  },

  // 堆垛机
  {
    path: '/stackerMachine',
    component: () => import('../components/stackerMachine.vue'),
    name: "stackerMachine"
  },

  // 提升式堆垛机
  {
    path: '/liftingStacker',
    component: () => import('../components/liftingStacker.vue'),
    name: "liftingStacker"
  },

  // 立库货架
  {
    path: '/shelves',
    component: () => import('../components/shelves.vue'),
    name: 'shelves'
  },

  // 滚筒输送线
  {
    path: '/rollerConveyor',
    component: () => import('../components/rollerConveyor.vue'),
    name: 'rollerConveyor'
  },

  // 拐弯滚筒输送线
  {
    path: '/curvedRollerConveyor',
    component: () => import('../components/curvedRollerConveyor.vue'),
    name: 'curvedRollerConveyor'
  },

  // 机械臂
  {
    path: '/roboticArm',
    component: () => import('../components/roboticArm.vue'),
    name: 'roboticArm'
  },

  // 2号仓库
  {
    path: '/three.js/warehouse02',
    component: () => import('../components/warehouse02.vue'),
    name: 'warehouse02'
  },

  // 设备监控
  {
    path: '/equipmentMonitor',
    component: () => import('../components/equipmentMonitor.vue'),
    name: 'equipmentMonitor'
  },

  // 物理引擎示例
  {
    path: '/physics-example',
    component: () => import('../components/PhysicsExample.vue'),
    name: 'physicsExample'
  },

]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router