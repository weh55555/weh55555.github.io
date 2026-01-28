import { createWebHistory, createWebHashHistory, createRouter } from 'vue-router'

// 获取环境变量中的基础路径
// const baseUrl = import.meta.env.VITE_APP_BASE_URL || '/E10BizWeb/threejs/';

const routes = [
  // {
  //   path: '/',
  //   component: () => import('@/home.vue'),
  // },

  {
    path: '/',
    // component: () => import('@/home.vue'),
    component: () => import('@/components/warehouse02.vue'),
  },

  //  立方体
  {
    path: '/cube',
    component: () => import('@/components/modelTest/cube.vue'),
    name: "cube"
  },

  // 护栏
  {
    path: '/guardrail',
    component: () => import('@/components/modelTest/guardrail.vue'),
    name: "guardrail"
  },

  // 周转箱
  {
    path: '/turnoverBox',
    component: () => import('@/components/modelTest/turnoverBox.vue'),
    name: "turnoverBox"
  },

  // 堆垛机
  {
    path: '/stackerMachine',
    component: () => import('@/components/modelTest/stackerMachine.vue'),
    name: "stackerMachine"
  },

  // 提升式堆垛机
  {
    path: '/liftingStacker',
    component: () => import('@/components/modelTest/liftingStacker.vue'),
    name: "liftingStacker"
  },

  // 立库货架
  {
    path: '/shelves',
    component: () => import('@/components/modelTest/shelves.vue'),
    name: 'shelves'
  },

  // 托盘式货架
  {
    path: '/palletShelf',
    component: () => import('@/components/modelTest/palletShelf.vue'),
    name: 'palletShelf'
  },

  // 隔板式货架
  {
    path: '/partitionShelf',
    component: () => import('@/components/modelTest/parititionShelf.vue'),
    name: 'partitionShelf'
  },
  
  // 滚筒输送线
  {
    path: '/rollerConveyor',
    component: () => import('@/components/modelTest/rollerConveyor.vue'), 
    name: 'rollerConveyor'
  },

  // 拐弯滚筒输送线
  {
    path: '/curvedRollerConveyor',
    component: () => import('@/components/modelTest/curvedRollerConveyor.vue'),
    name: 'curvedRollerConveyor'
  },

  // 机械臂
  {
    path: '/roboticArm',
    component: () => import('@/components/modelTest/roboticArm.vue'),
    name: 'roboticArm'
  },

  // 2号仓库
  {
    path: '/warehouse02',
    component: () => import('@/components/warehouse02.vue'),
    name: 'warehouse02'
  },

  // 设备监控
  {
    path: '/equipmentMonitor',  
    component: () => import('@/components/equipmentMonitor.vue'),
    name: 'equipmentMonitor'
  },

  // 物理引擎示例
  {
    path: '/physics-example',
    component: () => import('@/components/modelTest/PhysicsExample.vue'),
    name: 'physicsExample'
  },
  // 主界面
  {
    path: '/main',
    component: () => import('@/components/main.vue'),
    name: 'main'
  },

]

const router = createRouter({
  history: createWebHashHistory('/E10BizWeb/threejs/'),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // 路由切换时滚动到顶部
    if (savedPosition) {
      return savedPosition;
    } else {
      return { top: 0 };
    }
  }
})

// 导航守卫 - 设置页面标题
router.beforeEach((to, from, next) => {
  if (to.meta.title) {
    document.title = `${to.meta.title} - 3D 演示`;
  }
  next();
});

export default router