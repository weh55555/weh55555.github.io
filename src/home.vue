<template>
  <button @click="toCube">正方体</button>
  <br>
  <button @click="toArtifact">工具</button>
  <br>
  <button @click="toTurnoverBox">周转箱</button>
  <br>
  <button @click="toStackerMachine">堆垛机</button>
  <br>
  <button @click="toLiftingStacker">提升式堆垛机</button>
  <br>
  <button @click="toShelves">单深位立库货架</button>
  <br>
  <button @click="toCombo">堆垛机和立库货架组合</button>
  <br>
  <button @click="toRollerConveyor">滚筒输送线</button>
  <br>
  <button @click="toCurvedRollerConveyor">拐弯滚筒输送线</button>
  <br>
  <button @click="toRoboticArm">机械臂</button>
  <br>
  <button @click="toWarehouse01">1号仓库</button>
  <br>
  <button @click="toWarehouse02">监控方案设计</button>
  <br>
  <button @click="toEquipmentMonitor">设备监控界面</button>
</template>

<script setup>
import { useRouter } from 'vue-router'
const router = useRouter()

const toCube = () => {
  router.push('/cube');
}
function toArtifact() {
  router.push('/artifact');
}
function toTurnoverBox() {
  router.push('/turnoverBox');
}
function toStackerMachine() {
  router.push('/stackerMachine');
}
function toShelves() {
  router.push('/shelves');
}
function toCombo() {
  router.push('/Combo');
}
function toRollerConveyor() {
  router.push('/rollerConveyor');
}
function toCurvedRollerConveyor() {
  router.push('/curvedRollerConveyor');
}
function toWarehouse01() {
  router.push('/warehouse01');
}
function toWarehouse02() {
  router.push('/three.js/warehouse02');
}
function toLiftingStacker() {
  router.push('/liftingStacker');
}
function toRoboticArm() {
  router.push('/roboticArm');
}
function toEquipmentMonitor() {
  router.push('/equipmentMonitor');
}
</script>

<style scoped></style>
