<template>
    <div class="splitter-container">
        <!-- 外层水平分割器，分为两列 -->
        <el-splitter layout="horizontal" lazy>

            <!-- 第一列，包含一个垂直分割器，分为两行 -->
            <el-splitter-panel size="20%" :min="200">
                <el-splitter layout="vertical" lazy>


                    <!-- 第一行 -->
                    <el-splitter-panel size="50%">
                        <div class="demo-panel">
                            <el-tree style="max-width: 600px" :data="data" node-key="id" @node-click="handleNodeClick"
                                draggable @node-drag-start="onDragStart" />
                        </div>
                    </el-splitter-panel>



                    <!-- 第二行 -->
                    <el-splitter-panel>
                        <div class="demo-panel">
                            <div class="globalSetting" v-show="visible.globalSetting">
                                <div>
                                    <h2>全局设置</h2>
                                </div>
                                <div>
                                    <span class="demonstration">开发者模式</span>
                                    <el-switch v-model="view.lock" @change="lockView" />
                                </div>
                                <span class="demonstration">视角控制</span>
                                <div>
                                    <el-button type="primary" text size="small" @click="setTopView()">俯视视角</el-button>
                                    <el-button type="primary" text size="small"
                                        @click="toggleFirstPersonView()">第一人称视角</el-button>
                                    <el-button type="primary" text size="small"
                                        @click="openObjectFollowing()">跟随视角</el-button>
                                </div>
                                <div>
                                    <span class="demonstration">保存场景</span>
                                    <el-button type="primary" text size="small" @click="openBox()">保存</el-button>
                                </div>
                                <div>
                                    <span class="demonstration">导入场景</span>
                                    <input type="file" @change="loadScene($event.target.files[0])" />
                                </div>
                                <div>
                                    <el-button type="primary" text size="small"
                                        @click="popOver.storageDialogVisible = true">入库动画</el-button>
                                    <el-button type="primary" text size="small"
                                        @click="popOver.outStorageDialogVisible = true">出库动画</el-button>
                                </div>
                            </div>
                            <div class="setting" v-show="visible.view">
                                <span class="demonstration">视角解锁</span>
                                <div>
                                    <el-switch v-model="view.lock" @change="lockView" />
                                </div>
                                <span class="demonstration">微调步长</span>
                                <div>
                                    <el-slider v-model="view.step" :min="0" :max="10" :step="0.5" show-input
                                        size="small" />
                                </div>
                            </div>
                            <div class="setting" v-show="visible.environment">
                                <div>
                                    <span class="demonstration">背景颜色</span>
                                    <el-color-picker v-model="environment.backgroundColor" :predefine="predefineColors"
                                        color-format="hex" @change="changeBackgroundColor" />
                                </div>
                                <div>
                                    <span class="demonstration">地面颜色</span>
                                    <el-color-picker v-model="environment.groundColor" :predefine="predefineColors"
                                        @change="changeGroundColor" />
                                </div>
                                <div>
                                    <span class="demonstration">地面长度</span>
                                    <el-input-number v-model="environment.groundLength" :step="5" :min="1" :max="500"
                                        size="small" @change="changeGroundSize" />
                                </div>
                                <div>
                                    <span class="demonstration">地面宽度</span>
                                    <el-input-number v-model="environment.groundWidth" :step="5" :min="1" :max="500"
                                        size="small" @change="changeGroundSize" />
                                </div>
                                <div>
                                    <span class="demonstration">网格细分</span>
                                    <el-input-number v-model="environment.gridDivisions" :step="10" :min="10" :max="500"
                                        size="small" @change="changeGridDivisions" />
                                </div>
                                <div>
                                    <span class="demonstration">坐标轴辅助工具</span>
                                    <el-switch v-model="environment.axesHelper" @change="changeAxesHelper" />
                                </div>
                                <div>
                                    <span class="demonstration">网格辅助工具</span>
                                    <el-switch v-model="environment.gridHelper" @change="changeGridHelper" />
                                </div>

                                <!-- 灯光控制设置 -->
                                <div>
                                    <h3>灯光设置</h3>
                                </div>

                                <!-- 方向光设置 -->
                                <div class="light-section">
                                    <h4>方向光</h4>
                                    <div class="form-item">
                                        <span class="demonstration">位置 X:</span>
                                        <el-slider v-model="environment.lights.directionalLight.position.x" :min="-50"
                                            :max="50" :step="0.5" @change="updateLightSettings" />
                                        <span>{{ environment.lights.directionalLight.position.x }}</span>
                                    </div>
                                    <div class="form-item">
                                        <span class="demonstration">位置 Y:</span>
                                        <el-slider v-model="environment.lights.directionalLight.position.y" :min="-50"
                                            :max="50" :step="0.5" @change="updateLightSettings" />
                                        <span>{{ environment.lights.directionalLight.position.y }}</span>
                                    </div>
                                    <div class="form-item">
                                        <span class="demonstration">位置 Z:</span>
                                        <el-slider v-model="environment.lights.directionalLight.position.z" :min="-50"
                                            :max="50" :step="0.5" @change="updateLightSettings" />
                                        <span>{{ environment.lights.directionalLight.position.z }}</span>
                                    </div>
                                    <div class="form-item">
                                        <span class="demonstration">强度:</span>
                                        <el-slider v-model="environment.lights.directionalLight.intensity" :min="0"
                                            :max="3" :step="0.1" @change="updateLightSettings" />
                                        <span>{{ environment.lights.directionalLight.intensity }}</span>
                                    </div>
                                    <div class="form-item">
                                        <span class="demonstration">颜色:</span>
                                        <el-color-picker v-model="environment.lights.directionalLight.color"
                                            @change="updateLightSettings" />
                                    </div>
                                </div>

                                <!-- 环境光设置 -->
                                <div class="light-section">
                                    <h4>环境光</h4>
                                    <div class="form-item">
                                        <span class="demonstration">强度:</span>
                                        <el-slider v-model="environment.lights.ambientLight.intensity" :min="0" :max="2"
                                            :step="0.1" @change="updateLightSettings" />
                                        <span>{{ environment.lights.ambientLight.intensity }}</span>
                                    </div>
                                    <div class="form-item">
                                        <span class="demonstration">颜色:</span>
                                        <el-color-picker v-model="environment.lights.ambientLight.color"
                                            @change="updateLightSettings" />
                                    </div>
                                </div>
                            </div>
                            <div class="container" v-show="visible.turnoverBox">
                                <div>
                                    <h2>周转箱</h2>
                                </div>
                                <span class="demonstration">周转箱高度</span>
                                <div>
                                    <el-slider v-model="turnoverBox.height" :min="1" :max="6" :step="0.5" show-input
                                        size="small" @input="changeTurnoverBoxHeight" />
                                </div>
                                <span class="demonstration">周转箱长度</span>
                                <div>
                                    <el-slider v-model="turnoverBox.length" :min="1" :max="10" :step="0.5" show-input
                                        size="small" @input="changeTurnoverBoxLength" />
                                </div>
                                <span class="demonstration">周转箱宽度</span>
                                <div>
                                    <el-slider v-model="turnoverBox.width" :min="1" :max="10" :step="0.5" show-input
                                        size="small" @input="changeTurnoverBoxWidth" />
                                </div>
                                <span class="demonstration">周转箱角度</span>
                                <div>
                                    <el-slider v-model="turnoverBox.angle" :min="0" :max="360" :step="90" show-input
                                        size="small" @input="changeTurnoverBoxAngle" />
                                </div>
                                <span class="demonstration">周转箱颜色</span>
                                <div>
                                    <el-color-picker v-model="turnoverBox.color" :predefine="predefineColors"
                                        color-format="hex" @change="changeTurnoverBoxColor" />
                                </div>
                            </div>
                            <div class="container" v-show="visible.pallet">
                                <h2>托盘</h2>
                                <span class="demonstration">托盘长度</span>
                                <div>
                                    <el-slider v-model="pallet.length" :min="1" :max="20" :step="0.5" show-input
                                        size="small" @input="changePalletLength" />
                                </div>
                                <span class="demonstration">托盘宽度</span>
                                <div>
                                    <el-slider v-model="pallet.width" :min="1" :max="20" :step="0.5" show-input
                                        size="small" @input="changePalletWidth" />
                                </div>
                                <span class="demonstration">托盘高度</span>
                                <div>
                                    <el-slider v-model="pallet.height" :min="1" :max="2" :step="0.1" show-input
                                        size="small" @input="changePalletHeight" />
                                </div>
                                <span class="demonstration">托盘角度</span>
                                <div>
                                    <el-slider v-model="pallet.angle" :min="0" :max="360" :step="1" show-input
                                        size="small" @input="changePalletAngle" />
                                </div>
                                <span class="demonstration">托盘材质</span>
                                <el-select v-model="pallet.material" placeholder="Select" style="width: 120px" @change="changePalletMaterial" >
                                    <el-option v-for="item in pallet.options" :key="item.value" :label="item.label"
                                        :value="item.label" />
                                </el-select>
                            </div>
                            <div class="equipment" v-show="visible.liftingStacker">
                                <div>
                                    <h2>提升式堆垛机</h2>
                                </div>
                                <span class="demonstration">堆垛机高度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.height" :min="5" :max="50" :step="1" show-input
                                        size="small" @input="changeLiftingStackerHeight" />
                                </div>
                                <span class="demonstration">导轨长度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.length" :min="5" :max="30" :step="1" show-input
                                        size="small" @input="changeLiftingStackerLength" />
                                </div>
                                <span class="demonstration">载货台长度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.platformLength" :min="5" :max="8" :step="0.5"
                                        show-input size="small" @input="changeLiftingStackerPlatformLength" />
                                </div>
                                <span class="demonstration">载货台宽度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.platformWidth" :min="0.01" :max="0.2"
                                        :step="0.01" show-input size="small"
                                        @input="changeLiftingStackerPlatformWidth" />
                                </div>
                                <span class="demonstration">货叉伸缩长度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.forkExtensionLength" :min="0" :max="5"
                                        :step="0.1" show-input size="small"
                                        @input="changeLiftingStackerForkExtensionLength" />
                                </div>
                                <span class="demonstration">堆垛机角度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.stackerAngle" :min="0" :max="360" :step="1"
                                        show-input size="small" @input="changeLiftingStackerStackerAngle" />
                                </div>

                            </div>
                            <div class="equipment" v-show="visible.singleDeepshelf">
                                <div>
                                    <h2>单深位货架</h2>
                                </div>
                                <span class="demonstration">库位高度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.height" :min="3" :max="10" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfHeight" />
                                </div>
                                <span class="demonstration">库位长度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.length" :min="2" :max="10" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfLength" />
                                </div>
                                <span class="demonstration">库位宽度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.width" :min="2" :max="10" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfWidth" />
                                </div>
                                <span class="demonstration">库位层数</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.level" :min="1" :max="20" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfLevel" />
                                </div>
                                <span class="demonstration">库位列数</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.column" :min="1" :max="25" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfColumn" />
                                </div>
                                <span class="demonstration">库位深度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.depth" :min="1" :max="25" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfDepth" />
                                </div>
                                <span class="demonstration">巷道间距</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.aisleInterval" :min="1" :max="25" :step="1"
                                        show-input size="small" @input="changeSingleDeepShelfAisleInterval" />
                                </div>
                                <span class="demonstration">库位角度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.singleDeepShelfAngle" :min="0" :max="360"
                                        :step="90" show-input size="small" @input="changeSingleDeepShelfAngle" />
                                </div>
                            </div>
                            <div class="equipment" v-show="visible.rollerConveyor">
                                <div>
                                    <h2>滚筒输送线</h2>
                                </div>
                                <div>
                                    <span class="demonstration">显示输送线支架</span>
                                    <el-switch v-model="rollerConveyor.brackets" @change="showBrackets" />
                                </div>
                                <div>
                                    <span class="demonstration">显示输送线顶升移栽</span>
                                    <el-switch v-model="rollerConveyor.liftTransferFlag" @change="showLiftTransfer" />
                                </div>
                                <span class="demonstration" v-show="rollerConveyor.liftTransferFlag">顶升移栽数量</span>
                                <div v-show="rollerConveyor.liftTransferFlag">
                                    <el-slider v-model="rollerConveyor.liftTransferNum" :min="2" :max="5" :step="1" show-input
                                        size="small" @input="changeRollerConveyorLiftTransferNum" />
                                </div>
                                <span class="demonstration" v-show="rollerConveyor.liftTransferFlag" >顶升移栽位置</span>
                                <div v-show="rollerConveyor.liftTransferFlag">
                                    <el-slider v-model="rollerConveyor.liftTransferSequence" :min="0" :max="20" :step="1" show-input
                                        size="small" @input="changeRollerConveyorLiftTransferSequence" />
                                </div>
                                <span class="demonstration">输送线长度</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.length" :min="4" :max="24" :step="1" show-input
                                        size="small" @input="changeRollerConveyorLength" />
                                </div>
                                <span class="demonstration">输送线宽度</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.width" :min="2" :max="8" :step="1" show-input
                                        size="small" @input="changeRollerConveyorWidth" />
                                </div>
                                <span class="demonstration">输送线高度</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.height" :min="2" :max="8" :step="1" show-input
                                        size="small" @input="changeRollerConveyorHeight" />
                                </div>
                                <span class="demonstration">输送线角度</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.angle" :min="0" :max="360" :step="1" show-input
                                        size="small" @input="changeRollerConveyorAngle" />
                                </div>
                                <span class="demonstration">滚筒半径</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.drumRadius" :min="0.2" :max="0.5" :step="0.02"
                                        show-input size="small" @input="changeRollerConveyorDrumRadius" />
                                </div>
                                <span class="demonstration">护栏颜色</span>
                                <div>
                                    <el-color-picker v-model="rollerConveyor.guardrailColor" :predefine="predefineColors"
                                        color-format="hex" @change="changeRollerConveyorGuardrailColor" />
                                </div>
                                <div>
                                    <span class="demonstration">输送线护栏</span>
                                    <el-button type="primary" text size="small"
                                        @click="showChangeGuardrailView">修改</el-button>
                                    <el-button type="warning" text size="small"
                                        @click="undoGuardrailProperty">撤销</el-button>
                                </div>
                                <div v-show="guardrailProperty.showView">
                                    <el-form-item size="small" label="护栏">
                                        <el-select v-model="guardrailProperty.direction" clearable multiple
                                            placeholder="请选择修改输送线哪边的护栏">
                                            <el-option label="左" value="left" />
                                            <el-option label="右" value="right" />
                                        </el-select>
                                    </el-form-item>

                                    <div class="row">
                                        <span class="demonstration">中间往左</span>
                                        <el-input-number v-model="guardrailProperty.left" :min="-12" :max="12"
                                            :step="0.5" size="small" step-strictly />
                                    </div>

                                    <div class="row">
                                        <span class="demonstration">中间往右</span>
                                        <el-input-number v-model="guardrailProperty.right" :min="-12" :max="12"
                                            :step="0.5" size="small" step-strictly />
                                    </div>

                                    <div class="row">
                                        <el-button type="primary" text size="small"
                                            @click="changeGuardrailProperty">确定修改</el-button>
                                    </div>
                                </div>
                            </div>
                            <div class="equipment" v-show="visible.curvedRollerConveyor">
                                <h2>滚筒输送线(拐弯)</h2>
                                <span class="demonstration">转弯半径</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.curveRadius" :min="4" :max="24" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorCurveRadius" />
                                </div>
                                <span class="demonstration">转弯角度</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.curveAngle" :min="20" :max="360" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorCurveAngle" />
                                </div>
                                <span class="demonstration">输送线宽度</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.width" :min="2" :max="8" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorWidth" />
                                </div>
                                <span class="demonstration">输送线高度</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.height" :min="2" :max="8" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorHeight" />
                                </div>
                                <span class="demonstration">输送线角度</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.angle" :min="0" :max="360" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorAngle" />
                                </div>
                                <span class="demonstration">滚筒半径</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.drumRadius" :min="0.2" :max="0.5"
                                        :step="0.02" show-input size="small"
                                        @input="changeCurvedRollerConveyorDrumRadius" />
                                </div>
                                <span class="demonstration">护栏颜色</span>
                                <div>
                                    <el-color-picker v-model="curvedRollerConveyor.guardrailColor" :predefine="predefineColors"
                                        color-format="hex" @change="changeCurvedRollerConveyorGuardrailColor" />
                                </div>
                            </div>
                            <div class="equipment" v-show="visible.roboticArm">
                                <h2>机械臂</h2>
                                <span class="demonstration">基座高度</span>
                                <div>
                                    <el-slider v-model="roboticArm.baseHeight" :min="1.2" :max="5" :step="0.1"
                                        show-input size="small" @input="changeRoboticArm()" />
                                </div>
                                <span class="demonstration">大臂长度</span>
                                <div>
                                    <el-slider v-model="roboticArm.upperArmsFrustumBottomWidth" :min="4" :max="8"
                                        :step="0.1" show-input size="small" @input="changeRoboticArm()" />
                                </div>
                                <span class="demonstration">小臂长度</span>
                                <div>
                                    <el-slider v-model="roboticArm.lowerArmHeight" :min="3" :max="5" :step="0.1"
                                        show-input size="small" @input="changeRoboticArm()" />
                                </div>
                                <span class="demonstration">末端执行器长度</span>
                                <div>
                                    <el-slider v-model="roboticArm.endEffectorHeight" :min="3" :max="5" :step="0.1"
                                        show-input size="small" @input="changeRoboticArm()" />
                                </div>
                            </div>
                        </div>
                    </el-splitter-panel>
                </el-splitter>
            </el-splitter-panel>




            <!-- 第二列 -->
            <el-splitter-panel>
                <div class="demo-panel">
                    <div class="canvas-container" @drop="onDrop" @dragover.prevent>
                        <canvas id="c"></canvas>
                    </div>
                </div>
            </el-splitter-panel>
        </el-splitter>
    </div>

    <!-- 右键操作 -->
    <el-popover id="context-menu" :visible="popOver.contextMenuVisible" trigger="manual"
        :virtual-ref="popOver.virtualRef" virtual-triggering popper-class="custom-context-menu">
        <p>菜单</p>
        <div style="text-align: right; margin: 0">
            <el-button size="small" type="danger" text @click="removeEquipment">移除</el-button>
            <el-button size="small" type="primary" @click="copyEquipment">复制</el-button>
            <el-button size="small" type="primary" @click="openEquipmentDetailDialogForm">详情</el-button>
        </div>
    </el-popover>


    <!-- 入库动画弹出框 -->
    <el-dialog v-model="popOver.storageDialogVisible" title="入库动画" width="500">
        <template #footer>
            <div class="dialog-footer">
                <div class="form-item">
                    <span class="form-label">巷道编号：</span>
                    <el-input v-model="popOver.aisleNo" style="width: 200px" placeholder="请输入巷道编号" />
                </div>
                <div class="form-item">
                    <span class="form-label">层：</span>
                    <el-input v-model="popOver.layer" style="width: 200px" placeholder="请输入层" />
                </div>
                <div class="form-item">
                    <span class="form-label">列：</span>
                    <el-input v-model="popOver.column" style="width: 200px" placeholder="请输入列" />
                </div>
                <div class="form-item">
                    <span class="form-label">排：</span>
                    <el-input v-model="popOver.row" style="width: 200px" placeholder="请输入排" />
                </div>
                <div style="margin-top: 15px; display: flex; justify-content: flex-end;">
                    <el-button @click="dialogVisible = false">取消</el-button>
                    <el-button type="primary" @click="storageDialog()">
                        确定
                    </el-button>
                </div>
            </div>
        </template>
    </el-dialog>

    <!-- 出库动画弹出框 -->
    <el-dialog v-model="popOver.outStorageDialogVisible" title="出库动画" width="500">
        <template #footer>
            <div class="dialog-footer">
                <div class="form-item">
                    <span class="form-label">巷道编号：</span>
                    <el-input v-model="popOver.aisleNo" style="width: 200px" placeholder="请输入巷道编号" />
                </div>
                <div class="form-item">
                    <span class="form-label">层：</span>
                    <el-input v-model="popOver.layer" style="width: 200px" placeholder="请输入层" />
                </div>
                <div class="form-item">
                    <span class="form-label">列：</span>
                    <el-input v-model="popOver.column" style="width: 200px" placeholder="请输入列" />
                </div>
                <div class="form-item">
                    <span class="form-label">排：</span>
                    <el-input v-model="popOver.row" style="width: 200px" placeholder="请输入排" />
                </div>
                <div style="margin-top: 15px; display: flex; justify-content: flex-end;">
                    <el-button @click="dialogVisible = false">取消</el-button>
                    <el-button type="primary" @click="outStorageDialog()">
                        确定
                    </el-button>
                </div>
            </div>
        </template>
    </el-dialog>

    <!-- 设备对话框管理器 -->
    <EquipmentDialogManager :equipment-type="dialogEquipmentType" :equipment-data="dialogEquipmentData"
        :visible="dialogVisible" @update:visible="dialogVisible = $event" />
</template>

<script setup>
import { onMounted, ref, reactive, shallowRef, markRaw } from 'vue';
import { DragControls } from 'three/examples/jsm/controls/DragControls';
import { ElNotification, ElMessageBox, ElMessage, ElSlider, ElColorPicker } from 'element-plus';
import * as THREE from 'three';
import Utils from "../three/utils";
import Renderer from "../three/renderer";
import Physics from '../three/physics';
import LiftingStacker from '@/three/equipment/liftingStacker';
import SingleDeepShelf from '@/three/equipment/ASRSShelf';
import RollerConveyor from '@/three/equipment/rollerConveyor';
import CurvedRollerConveyor from '@/three/equipment/curvedRollerConveyor';
import TurnoverBox from '@/three/equipment/turnoverBox';
import Pallet from '@/three/equipment/pallet';
import ContainerManager from '@/three/manger/containerManager';
import RoboticArm from '@/three/equipment/roboticArm';
import { setContainerManager } from '@/three/webSocket/handlers';
import { getDeviceById, unregisterDevice } from '@/three/manger/equipmentManager';
import { getShelfById, unregisterShelf } from '@/three/manger/shelfManager';
import { commandHandlers } from '@/three/webSocket/handlers';
import EquipmentDialogManager from './dialog/EquipmentDialogManager.vue';
const data = [
    {
        label: '基础设置',
        children: [
            { label: '视角设置', type: "view", isLeaf: true, },
            { label: '环境设置', type: "environment", isLeaf: true, }
        ],
    },
    {
        label: '设备列表',
        children: [
            {
                label: '容器',
                children: [
                    { label: '周转箱', type: 'turnoverBox', isLeaf: true },
                    { label: '托盘', type: 'pallet', isLeaf: true },
                ]
            },
            {
                label: '堆垛机',
                children: [
                    { label: '提升式堆垛机', type: 'liftingStacker', isLeaf: true },
                ],
            },
            {
                label: '立库库位',
                children: [
                    { label: '立库货架', type: 'singleDeepShelf', isLeaf: true },
                ],
            },
            {
                label: '输送线',
                children: [
                    { label: '滚筒输送线', type: 'rollerConveyor', isLeaf: true },
                    { label: '滚筒输送线(拐弯)', type: 'curvedRollerConveyor', isLeaf: true },
                ],
            },
            {
                label: '机械臂',
                children: [
                    { label: '机械臂', type: 'roboticArm', isLeaf: true },
                ],
            },
        ],
    }
];
const equipmentList = [
    { name: '提升式堆垛机', type: 'liftingStacker', icon: '/assets/icons/stacker.png' },
    { name: '单深位库位', type: 'singleDeepShelf', icon: '/assets/icons/singleDeepShelf.png' },
    { name: '输送线', type: 'rollerConveyor', icon: '/assets/icons/rollerConveyor.png' },
    { name: '拐弯输送线', type: 'curvedRollerConveyor', icon: '/assets/icons/curvedRollerConveyor.png' },
];
// 对话框相关状态
const dialogVisible = ref(false);
const dialogEquipmentType = ref('');
const view = reactive({
    lock: true,
    viewModel: null,
    step: 0.5,
});

// 灯光控制函数
const updateLightSettings = () => {
    if (utils && utils.updateLights) {
        utils.updateLights(environment.lights);
    }
};

const getLightSettings = () => {
    if (utils && utils.getLightSettings) {
        const currentSettings = utils.getLightSettings();
        if (currentSettings) {
            Object.assign(environment.lights, currentSettings);
        }
    }
};
const environment = reactive({
    backgroundColor: '#9dd7eb',
    groundColor: '#dddddd',
    groundLength: 100,
    groundWidth: 100,
    gridDivisions: 100,
    axesHelper: true,
    gridHelper: true,
    // 灯光控制相关配置
    lights: {
        directionalLight: {
            position: { x: 10, y: 10, z: 10 },
            intensity: 1.0,
            color: '#ffffff'
        },
        ambientLight: {
            intensity: 0.5,
            color: '#ffffff'
        },
        showLights: true
    }
})
const turnoverBox = reactive({
    width: 0,// 周转箱宽度
    height: 0,// 周转箱高度
    length: 0,// 周转箱长度
    color: '#ffffff',// 周转箱颜色
    angle: 0,// 周转箱角度
})
const pallet = reactive({
    width: 15,// 托盘宽度
    length: 15,// 托盘长度
    height: 1.5,// 托盘高度
    angle: 0,// 托盘角度
    material: '木托盘',// 托盘材质
    options: [
        { value: 'wood', label: '木托盘' },
        { value: 'plastic', label: '塑料托盘' },
    ],
})
const liftingStacker = reactive({
    height: 10,// 堆垛机初始高度
    length: 15,// 导轨长度
    platformLength: 5,// 载货台长度
    platformWidth: 0.1,// 载货台宽度
    forkExtensionLength: 0,// 货叉伸缩长度
    stackerAngle: 0,// 堆垛机在y轴的角度
});
const singleDeepShelf = reactive({
    height: 6,// 高度
    length: 4,// 长度
    width: 10,// 深度
    level: 12,// 层数
    column: 1,// 列数
    depth: 1,// 深度
    aisleInterval: 15,// 巷道间距
    singleDeepShelfAngle: 0,// 单深位库位角度
});
const rollerConveyor = reactive({
    guardrailColor: '#6cbd97',// 护栏颜色
    length: 16,
    width: 4,
    height: 4,
    drumRadius: 0.4,
    angle: 0,
    liftTransferNum: 4,
    liftTransferSequence: 0,
    brackets: true,
    liftTransferFlag: false,
});
const curvedRollerConveyor = reactive({
    curveRadius: 16,
    curveAngle: 20,
    width: 4,
    height: 4,
    drumRadius: 0.4,
    angle: 0,
    conveyorAngle: 0,
});
const roboticArm = reactive({
    baseHeight: 2.1,
    upperArmsFrustumBottomWidth: 4.2,
    lowerArmHeight: 3.0,
    endEffectorHeight: 3.9,
});
const visible = reactive({
    globalSetting: true,
    view: false,
    environment: false,
    turnoverBox: false,
    pallet: false,
    liftingStacker: false,
    singleDeepshelf: false,
    rollerConveyor: false,
    curvedRollerConveyor: false,
    roboticArm: false,
});
const predefineColors = ref([
    '#ffffff',
    '#f0f0f0',// 白色
    '#0d0d15',// 深色
    '#9dd7eb',// 浅蓝色
]);
const popOver = reactive({
    contextMenuVisible: false,
    storageDialogVisible: false,
    outStorageDialogVisible: false,
    virtualRef: null,// 新增，用于存储虚拟引用
    lastClickEvent: null,// 可选：存储上次点击的event,用于在popover外点击时关闭
    aisleNo: null,
    layer: null,
    column: null,
    row: null,
});
const guardrailProperty = reactive({
    showView: false,
    direction: null,
    left: 0,
    right: 0,
});
// 点位拾取调试工具的状态
const pointPickerDebug = reactive({
    enabled: false, // 是否启用
    displayElement: null, // 用于显示坐标的 DOM 元素
    mouseMoveListener: null, // 存储监听器函数，便于移除
});
// 设备序列化配置表
const EQUIPMENT_SERIALIZERS = {
    singleDeepShelf: {
        paramKeys: [
            'storageLength', 'storageWidth', 'storageHeight',
            'storageLevel', 'rowNum', 'shelvesColumn', 'shelvesDepth','aisleInterval',
        ]
    },
    rollerConveyor: {
        paramKeys: [
            'conveyorLength', 'conveyorWidth', 'conveyorHeight',
            'drumRadius', 'drumSpeed', 'conveyorAngle', 'isShowBrackets',
            'liftTransferFlag', 'liftTransferNum', 'liftTransferSequence',
            'guardrailColor'
        ],
        // 特殊处理：附加隐藏护栏范围
        extraData: (child) => ({
            hiddenGuardrailRanges: child.__equipmentInstance?.getHiddenGuardrailRanges()
        })
    },
    curvedRollerConveyor: {
        paramKeys: [
            'conveyorLength', 'conveyorWidth', 'conveyorHeight',
            'drumRadius', 'drumSpeed', 'curveRadius', 'angle', 'conveyorAngle',
            'guardrailColor'
        ]
    },
    liftingStacker: {
        paramKeys: [
            'stackerHeight', 'railLength', 'railRadium',
            'forkExtensionLength', 'platformLength', 'platformWidth', 'stackerAngle'
        ]
    },
    roboticArm: {
        paramKeys: [
            'baseHeight', 'upperArmsFrustumBottomWidth', 'lowerArmHeight', 'endEffectorHeight'
        ]
    },
};
// 使用shallowRef只监听顶层属性变化
const dialogEquipmentData = shallowRef({});

let scene, camera, renderer, utils, dragControls, currentEquipment, selectedMesh, globalClickListener, physics;

const draggableObjects = [];

const onDragStart = (item, event) => {
    event.dataTransfer.setData('equipmentType', item.data.type);
};

const onDrop = (event) => {
    const equipmentType = event.dataTransfer.getData('equipmentType');

    // 修正鼠标位置计算
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );

    // 使用射线投射，确定放置位置
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObjects(scene.children, true);
    const position = intersects.length > 0 ? intersects[0].point : new THREE.Vector3(0, 0, 0);

    // 添加设备到场景
    const equipment = addEquipmentToScene(equipmentType, position);

    // 更新 GUI 控制
    if (equipment) {
        // 保存当前设备实例，用于后续键盘控制
        currentEquipment = equipment;

        // 同步设备属性值到配置面板
        const equipmentType = equipment.group.name;
        switch (equipmentType) {
            case 'liftingStacker':
                // 同步堆垛机的属性值
                if (currentEquipment instanceof LiftingStacker) {
                    liftingStacker.height = currentEquipment.stackerHeight;
                    liftingStacker.length = currentEquipment.railLength;
                    liftingStacker.platformLength = currentEquipment.platformLength;
                    liftingStacker.platformWidth = currentEquipment.platformWidth;
                    liftingStacker.forkExtensionLength = currentEquipment.forkExtensionLength;
                    liftingStacker.stackerAngle = currentEquipment.stackerAngle;
                }
                break;
            case 'singleDeepShelf':
                // 同步单深位货架的属性值
                if (currentEquipment instanceof SingleDeepShelf) {
                    singleDeepShelf.height = currentEquipment.storageHeight;
                    singleDeepShelf.length = currentEquipment.storageLength;
                    singleDeepShelf.width = currentEquipment.storageWidth;
                    singleDeepShelf.level = currentEquipment.storageLevel;
                    singleDeepShelf.column = currentEquipment.params.shelvesColumn;
                    singleDeepShelf.aisleInterval = currentEquipment.params.aisleInterval;
                    singleDeepShelf.singleDeepShelfAngle = currentEquipment.singleDeepShelfAngle;
                }
                break;
            case 'rollerConveyor':
                // 同步滚筒输送线的属性值
                if (currentEquipment instanceof RollerConveyor) {
                    rollerConveyor.length = currentEquipment.conveyorLength;
                    rollerConveyor.width = currentEquipment.conveyorWidth;
                    rollerConveyor.height = currentEquipment.conveyorHeight;
                    rollerConveyor.angle = currentEquipment.conveyorAngle;
                    rollerConveyor.drumRadius = currentEquipment.drumRadius;
                }
                break;
            case 'curvedRollerConveyor':
                // 同步拐弯滚筒输送线的属性值
                if (currentEquipment instanceof CurvedRollerConveyor) {
                    curvedRollerConveyor.curveRadius = currentEquipment.curveRadius;
                    curvedRollerConveyor.curveAngle = currentEquipment.angle;
                    curvedRollerConveyor.width = currentEquipment.conveyorWidth;
                    curvedRollerConveyor.height = currentEquipment.conveyorHeight;
                    curvedRollerConveyor.angle = currentEquipment.conveyorAngle;
                    curvedRollerConveyor.drumRadius = currentEquipment.drumRadius;
                }
                break;
        }
    }
};
let i = 1;

// 键盘控制
const handleKeyDown = (event) => {
    // 检查当前焦点是否在输入元素上
    const activeElement = document.activeElement;
    const isInputElement = activeElement.tagName === 'INPUT' ||
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.tagName === 'SELECT' ||
        activeElement.isContentEditable;

    // 如果焦点在输入元素上，不执行键盘操作
    if (isInputElement) {
        return;
    }

    // 检查是否处于第一人称视角，如果是则不执行设备移动，避免与第一人称移动冲突
    if (utils && utils.currentViewMode === 'firstPerson') {
        return;
    }

    switch (event.key) {
        case 'w': // 向前移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.z -= view.step;
            break;
        case 's': // 向后移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.z += view.step;
            break;
        case 'a': // 向左移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.x -= view.step;
            break;
        case 'd': // 向右移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.x += view.step;
            break;
        case 'q': // 向上移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.y += view.step;
            break;
        case 'e': // 向下移动
            if (!currentEquipment || !currentEquipment.group || !currentEquipment.group.position) {
                console.warn('No equipment selected or position is undefined.');
                return;
            }
            currentEquipment.group.position.y -= view.step;
            break;
        case 'f': // 解锁视角
            if (!view.lock) {
                view.lock = true;
            } else {
                view.lock = false;
            }
            lockView();
            break;
        case 'z':
            commandHandlers.raiseConveyorLiftTransfer("1", 0.4)
            break;
        case 'x':
            commandHandlers.lowerConveyorLiftTransfer("1")
            break;
        case 'c':
            moveContainer();
            break;
        case 'p':
            pointPickerDebug.enabled = !pointPickerDebug.enabled;
            if (pointPickerDebug.enabled) {
                ElMessage({ message: '点位拾取调试工具已开启', type: 'success' });
                enablePointPickerDebug();
            } else {
                ElMessage({ message: '点位拾取调试工具已关闭', type: 'warning' });
                disablePointPickerDebug();
            }
            break;
        default:
            break;
    }
};

async function moveContainer() {
    try {
        // 将GSAP时间线转换为Promise的工具函数
        function timelineToPromise(timeline) {
            return new Promise((resolve) => {
                if (timeline && typeof timeline.eventCallback === 'function') {
                    timeline.eventCallback("onComplete", resolve);
                } else {
                    // 如果没有有效的时间线，立即解析
                    resolve();
                }
            });
        }
        // 第一步：执行添加容器动画
        const gasp1 = commandHandlers.addContainer("00001", "121332", {x: 49.52, y: 4.62, z: -22.19});
        await timelineToPromise(gasp1);

        // 第二部：执行料箱移动动画
        const gasp2 = commandHandlers.moveContainer("00001", 10, null, 2);
        await timelineToPromise(gasp2);

    } catch (error) {
        console.error('动画执行过程中出错:', error);
    }
} 

function openObjectFollowing() {
    if (currentEquipment && currentEquipment.group) {
        if (renderer.followTarget === currentEquipment.group) {
            // 已在跟随，取消跟随
            ElMessage({ message: '取消跟随.', type: 'primary', });
            renderer.setFollowTarget(null);
        } else {
            // 开始跟随此设备
            ElMessage({ message: '开始跟随此设备.', type: 'success' });
            renderer.setFollowTarget(currentEquipment.group);
        }
    } else {
        // 无选中设备，取消跟随
        ElMessage({ message: '无选中设备，无法跟随.', type: 'error' });
        renderer.setFollowTarget(null);
    }
}

// 鼠标点击事件
const onClick = (event) => {
    // 计算鼠标在标准化设备坐标中的位置 (-1 到 +1)
    const { raycaster } = calculateMouseRay(event, camera, renderer);

    // 只检测可拖拽的设备（即你添加的 group）
    const intersects = raycaster.intersectObjects(draggableObjects, true); // true 表示递归子对象

    if (intersects.length > 0) {
        // 获取最顶层命中的对象
        let selectedObject = intersects[0].object;

        // 向上查找，直到找到属于 equipment group 的根对象（因为可能是点击了子 mesh）
        while (selectedObject && selectedObject.name == "") {
            selectedObject = selectedObject.parent;
        }

        if (selectedObject) {
            selectEquipment(selectedObject);
        } else {
            clearSelection();
        }
    } else {
        clearSelection();
    }
};

// 高光效果显示,并显示对应面板并同步设备属性值
function selectEquipment(group) {
    // 清除之前的选中状态
    clearSelection();

    const equipmentInstance = group.__equipmentInstance;

    // 设置当前选中设备
    currentEquipment = equipmentInstance;
    currentEquipment._isSelected = true;

    // 高亮显示（简单做法：给所有子 mesh 加一个发光边框或改变材质）
    group.traverse((child) => {
        if (child.isMesh) {
            // 保存原始材质
            if (!child.userData.originalMaterial) {
                child.userData.originalMaterial = Array.isArray(child.material)
                    ? child.material.map(mat => mat.clone())
                    : child.material.clone();
            }

            // 创建高亮材质（边缘发光效果）
            const outlineMaterial = new THREE.MeshBasicMaterial({
                color: 0x00ffff,
                transparent: true,
                opacity: 0.5,
                side: THREE.DoubleSide
            });

            // 临时替换材质
            child.material = outlineMaterial;
        }
    });

    selectedMesh = group;

    // 根据设备类型显示对应面板
    const equipmentType = group.name;

    // 全部隐藏
    Object.keys(visible).forEach(key => {
        visible[key] = false;
    });

    // 显示对应面板并同步设备属性值
    switch (equipmentType) {
        case 'turnoverBox':
            // 同步周转箱的属性值
            if (currentEquipment instanceof TurnoverBox) {
                turnoverBox.width = currentEquipment.boxWidth;
                turnoverBox.height = currentEquipment.boxHeight;
                turnoverBox.length = currentEquipment.boxLength;
            }
            visible.turnoverBox = true;
            break;
        case 'pallet':
            // 同步托盘的属性值
            if (currentEquipment instanceof Pallet) {
                pallet.width = currentEquipment.palletWidth;
                pallet.height = currentEquipment.palletHeight;
                pallet.length = currentEquipment.palletLength;
                pallet.angle = currentEquipment.palletAngle;
            }
            visible.pallet = true;
            break;
        case 'liftingStacker':
            // 同步堆垛机的属性值
            if (currentEquipment instanceof LiftingStacker) {
                liftingStacker.height = currentEquipment.stackerHeight;
                liftingStacker.length = currentEquipment.railLength;
                liftingStacker.platformLength = currentEquipment.platformLength;
                liftingStacker.platformWidth = currentEquipment.platformWidth;
                liftingStacker.forkExtensionLength = currentEquipment.forkExtensionLength;
                liftingStacker.stackerAngle = currentEquipment.stackerAngle;
            }
            visible.liftingStacker = true;
            break;
        case 'singleDeepShelf':
            // 同步单深位货架的属性值
            if (currentEquipment instanceof SingleDeepShelf) {
                singleDeepShelf.height = currentEquipment.storageHeight;
                singleDeepShelf.length = currentEquipment.storageLength;
                singleDeepShelf.width = currentEquipment.storageWidth;
                singleDeepShelf.level = currentEquipment.storageLevel;
                singleDeepShelf.column = currentEquipment.params.shelvesColumn;
                singleDeepShelf.aisleInterval = currentEquipment.params.aisleInterval;
                singleDeepShelf.singleDeepShelfAngle = currentEquipment.singleDeepShelfAngle;
            }
            visible.singleDeepshelf = true;
            break;
        case 'rollerConveyor':
            // 同步滚筒输送线的属性值
            if (currentEquipment instanceof RollerConveyor) {
                rollerConveyor.liftTransferFlag = currentEquipment.liftTransferFlag;
                rollerConveyor.liftTransferNum = currentEquipment.liftTransferNum;
                rollerConveyor.liftTransferSequence = currentEquipment.liftTransferSequence;
                rollerConveyor.length = currentEquipment.conveyorLength;
                rollerConveyor.width = currentEquipment.conveyorWidth;
                rollerConveyor.height = currentEquipment.conveyorHeight;
                rollerConveyor.angle = currentEquipment.conveyorAngle;
                rollerConveyor.drumRadius = currentEquipment.drumRadius;
            }
            visible.rollerConveyor = true;
            break;
        case 'curvedRollerConveyor':
            // 同步拐弯滚筒输送线的属性值
            if (currentEquipment instanceof CurvedRollerConveyor) {
                curvedRollerConveyor.curveRadius = currentEquipment.curveRadius;
                curvedRollerConveyor.curveAngle = currentEquipment.angle;
                curvedRollerConveyor.width = currentEquipment.conveyorWidth;
                curvedRollerConveyor.height = currentEquipment.conveyorHeight;
                curvedRollerConveyor.angle = currentEquipment.conveyorAngle;
                curvedRollerConveyor.drumRadius = currentEquipment.drumRadius;
            }
            visible.curvedRollerConveyor = true;
            break;
            visible.rollerConveyor = true;
            break;
        case 'roboticArm':
            if (currentEquipment instanceof RoboticArm) {
                roboticArm.baseHeight = currentEquipment.baseHeight; // 更新机械臂基座长度
                roboticArm.upperArmsFrustumBottomWidth = currentEquipment.upperArmsFrustumBottomWidth; // 更新机械臂长度
                roboticArm.lowerArmHeight = currentEquipment.lowerArmHeight; // 更新小臂长度
                roboticArm.endEffectorHeight = currentEquipment.endEffectorHeight; // 更新末端执行器长度
            }
            visible.roboticArm = true;
            break;
        default:
            visible.globalSetting = true; // 未知设备显示全局设置
            break;
    }
}

// 清除高光效果显示
function clearSelection() {
    if (selectedMesh) {
        selectedMesh._isSelected = false;
        // 恢复原始材质
        selectedMesh.traverse((child) => {
            if (child.isMesh && child.userData.originalMaterial) {
                child.material = child.userData.originalMaterial;
                delete child.userData.originalMaterial;
            }
        });
    }
    selectedMesh = null;

    // 隐藏属性面板或显示全局设置
    Object.keys(visible).forEach(key => visible[key] = false);
    visible.globalSetting = true;
}

// 鼠标右键功能
function showContextMenu(event, object) {
    event.preventDefault();

    if (currentEquipment) {
        const position = currentEquipment.group.position.clone();
        position.project(camera); // 转为 NDC [-1, 1]

        const canvasRect = renderer.domElement.getBoundingClientRect();

        // 正确的屏幕坐标计算（考虑 canvas 的实际位置和缩放）
        const x = Math.round((position.x + 1) * canvasRect.width / 2 + canvasRect.left);
        const y = Math.round((-position.y + 1) * canvasRect.height / 2 + canvasRect.top);

        popOver.virtualRef = {
            getBoundingClientRect() {
                return {
                    top: y,
                    left: x + 10,
                    width: 0,
                    height: 0,
                };
            }
        };

        popOver.contextMenuVisible = true;
    }

    // 添加全局点击监听器
    if (!globalClickListener) {
        globalClickListener = (clickEvent) => {
            // 获取弹框的 DOM 元素
            const popoverElement = document.querySelector('.custom-context-menu');

            // 如果点击目标不在弹窗内，关闭弹窗
            if (popoverElement && !popoverElement.contains(clickEvent.target)) {
                closeContextMenu();
            }
        };

        document.addEventListener('click', globalClickListener);
    }
}

// 移除设备功能
const removeEquipment = () => {
    ElMessageBox.alert('是否移除该设备', '提醒', {
        confirmButtonText: '确定',
        callback: (action) => {
            if (action === "confirm") {
                if (currentEquipment.aisleNo !== null && getShelfById(currentEquipment.aisleNo)) {
                    unregisterShelf(currentEquipment.aisleNo);
                }
                if (currentEquipment.equipmentId && getDeviceById(currentEquipment.equipmentId)) {
                    unregisterDevice(currentEquipment.equipmentId);
                }
                currentEquipment._removeAllComponents();
                scene.remove(currentEquipment.group);
                currentEquipment = null;
                popOver.contextMenuVisible = false
            }
        },
    })
}

// 复制设备功能
const copyEquipment = () => {
    ElMessageBox.alert('是否复制一台同样属性的设备', '提醒', {
        confirmButtonText: '确定',
        callback: (action) => {
            if (action === "confirm") {
                const sceneData = {
                    equipmentList: []
                };
                const child = currentEquipment.group;

                const newPosition = [
                    child.position.x,
                    child.position.y + 10, // 新物体高度提升10
                    child.position.z
                ];

                const serializer = EQUIPMENT_SERIALIZERS[child.name];

                if (!serializer) {
                    console.warn("Unknown equipment type:", child.name);
                    return;
                }

                const equipmentInstance = child.__equipmentInstance;
                if (!equipmentInstance) {
                    console.warn("取回实例失败:", child.name);
                    return;
                }

                // 1. 基础结构
                const equipmentData = {
                    equipmentType: equipmentInstance?.equipmentType,
                    type: child.name,
                    position: newPosition,
                    rotation: [child.rotation.x, child.rotation.y, child.rotation.z],
                    scale: child.scale.toArray(),
                };

                // 2. 自动提取 parameters
                equipmentData.parameters = {};
                serializer.paramKeys.forEach(key => {
                    if (child.userData[key] !== undefined) {
                        equipmentData.parameters[key] = child.userData[key];
                    }
                });

                // 3. 执行特殊处理（如果存在）
                if (serializer.extraData) {
                    Object.assign(equipmentData, serializer.extraData(child));
                }

                // 4. 添加到列表
                sceneData.equipmentList.push(equipmentData);

                utils.loadShelfFromJSON(scene, sceneData.equipmentList, draggableObjects);

                popOver.contextMenuVisible = false
            }
        },
    })
}
function closeContextMenu() {
    popOver.contextMenuVisible = false;

    // 移除监听器，避免重复绑定或内存泄漏
    if (globalClickListener) {
        document.removeEventListener('click', globalClickListener);
        globalClickListener = null;
    }
}

// 打开设备详情弹出框
function openEquipmentDetailDialogForm() {
    if (currentEquipment) {
        // 设置对话框属性,使用markRaw标记不需要响应式的对象
        dialogEquipmentData.value = markRaw(currentEquipment.group.__equipmentInstance);

        // 设置设备类型
        if (currentEquipment.group) {
            dialogEquipmentType.value = currentEquipment.group.name;
        }

        // 显示对话框
        dialogVisible.value = true;
    }
}

// 添加设备到场景
const addEquipmentToScene = (type, position) => {
    let equipment;
    switch (type) {
        case 'pallet':
            equipment = new Pallet(scene);
            break;
        case 'turnoverBox':
            equipment = new TurnoverBox(scene);
            break
        case 'liftingStacker':
            equipment = new LiftingStacker(scene);
            break;
        case 'singleDeepShelf':
            equipment = new SingleDeepShelf(scene);
            break;
        case 'rollerConveyor':
            equipment = new RollerConveyor(scene);
            break;
        case 'curvedRollerConveyor':
            equipment = new CurvedRollerConveyor(scene);
            break;
        case 'roboticArm':
            equipment = new RoboticArm(scene);
            break;
    }
    if (equipment) {
        equipment.group.position.copy(position);
        scene.add(equipment.group);

        // 将设备实例绑定到group上
        equipment.group.__equipmentInstance = equipment;

        // 更新可拖拽对象列表
        draggableObjects.push(equipment.group); // 添加整个输送线的 group，而不是子对象

        // 重新初始化 DragControls
        if (dragControls) {
            dragControls.dispose(); // 销毁旧的 DragControls
        }
        dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
        dragControls.transformGroup = true;

        dragControls.enabled = !view.lock;
        return equipment;
    }
    return null;
};

// 节点点击事件处理
const handleNodeClick = (node) => {
    Object.keys(visible).forEach(key => {
        visible[key] = false;
    });
    if (node.isLeaf) {
        if (node.type === 'view') {
            visible.view = true;
        }
        if (node.type === 'environment') {
            visible.environment = true;
        }
        if (node.type === 'turnoverBox') {
            visible.turnoverBox = true;
        }
        if (node.type === 'pallet') {
            visible.pallet = true;
        }
        if (node.type === 'liftingStacker') {
            visible.liftingStacker = true;
        }
        if (node.type === 'singleDeepShelf') {
            visible.singleDeepshelf = true;
        }
        if (node.type === 'rollerConveyor') {
            visible.rollerConveyor = true;
        }
        if (node.type === 'curvedRollerConveyor') {
            visible.curvedRollerConveyor = true;
        }
        if (node.type === 'roboticArm') {
            visible.roboticArm = true;
        }
    } else {
        visible.globalSetting = true;
    }
}

// 启动点位拾取调试工具
function enablePointPickerDebug() {
    if (!renderer || !camera) {
        console.error('Renderer or Camera not initialized.');
        return;
    }

    const canvas = document.getElementById('c');
    if (!pointPickerDebug.displayElement) {
        pointPickerDebug.displayElement = document.createElement('div');
        pointPickerDebug.displayElement.style.position = 'absolute';
        pointPickerDebug.displayElement.style.top = '10px';
        pointPickerDebug.displayElement.style.left = '10px';
        pointPickerDebug.displayElement.style.padding = '5px 10px';
        pointPickerDebug.displayElement.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        pointPickerDebug.displayElement.style.color = '#ffffff';
        pointPickerDebug.displayElement.style.borderRadius = '4px';
        pointPickerDebug.displayElement.style.fontFamily = 'monospace';
        pointPickerDebug.displayElement.style.fontSize = '14px';
        pointPickerDebug.displayElement.style.zIndex = '1000';
        pointPickerDebug.displayElement.style.pointerEvents = 'none';
        canvas.parentElement.appendChild(pointPickerDebug.displayElement);
    }

    pointPickerDebug.mouseMoveListener = (event) => {
        const { raycaster } = calculateMouseRay(event, camera, renderer);

        // 射线检测所有对象（包括设备、地面等）
        // 如果你只想检测特定对象，可以把 scene.children 替换为你的目标数组
        const intersects = raycaster.intersectObjects(scene.children, true);

        if (intersects.length > 0) {
            const point = intersects[0].point; // 第一个交点的世界坐标
            pointPickerDebug.displayElement.textContent = `X: ${point.x.toFixed(2)}, Y: ${point.y.toFixed(2)}, Z: ${point.z.toFixed(2)} (On: ${intersects[0].object.name || 'Unnamed'})`;
        } else {
            // 如果没有交点，退回到固定距离方案
            const fallbackDistance = 10;
            const fallbackPoint = new THREE.Vector3();
            raycaster.ray.at(fallbackDistance, fallbackPoint);
            pointPickerDebug.displayElement.textContent = `X: ${fallbackPoint.x.toFixed(2)}, Y: ${fallbackPoint.y.toFixed(2)}, Z: ${fallbackPoint.z.toFixed(2)} (In Air)`;
        }
    };

    canvas.addEventListener('mousemove', pointPickerDebug.mouseMoveListener);
}

function calculateMouseRay(event, camera, renderer) {
    const rect = renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, camera);

    return { mouse, raycaster };
}

// 关闭点位拾取调试工具
function disablePointPickerDebug() {
    const canvas = document.getElementById('c');

    // 1. 移除鼠标移动监听器
    if (pointPickerDebug.mouseMoveListener && canvas) {
        canvas.removeEventListener('mousemove', pointPickerDebug.mouseMoveListener);
        pointPickerDebug.mouseMoveListener = null; // 清空引用
    }

    // 2. 移除或隐藏显示元素
    if (pointPickerDebug.displayElement) {
        if (pointPickerDebug.displayElement.parentElement) {
            pointPickerDebug.displayElement.remove(); // 从 DOM 中彻底移除
        }
        // --- 关键修复：将 displayElement 设置为 null ---
        pointPickerDebug.displayElement = null;
    }
}

// 入库动画
async function storageDialog() {
    popOver.storageDialogVisible = false;

    try {
        // 将GSAP时间线转换为Promise的工具函数
        function timelineToPromise(timeline) {
            return new Promise((resolve) => {
                if (timeline && typeof timeline.eventCallback === 'function') {
                    timeline.eventCallback("onComplete", resolve);
                } else {
                    // 如果没有有效的时间线，立即解析
                    resolve();
                }
            });
        }

        const shelf = getShelfById(popOver.aisleNo);
        const stackerEquipmentId = shelf.bindedEquipmentId;

        // 第一步：执行添加容器动画
        const gasp1 = commandHandlers.addContainer("00001", "121332", shelf.pickUpPosition);
        await timelineToPromise(gasp1);

        // 第二步：执行拾取动画
        const x = parseInt(shelf.pickUpPosition.x);
        const y = parseInt(shelf.pickUpPosition.y);
        const z = parseInt(shelf.pickUpPosition.z);
        const gasp2 = commandHandlers.pickup(stackerEquipmentId, "00001", x, y, 2, z);
        await timelineToPromise(gasp2);

        // 第三步：执行放货动画
        const layer = parseInt(popOver.layer);
        const column = parseInt(popOver.column);
        const row = parseInt(popOver.row);
        const gasp3 = commandHandlers.releaseByPosition(stackerEquipmentId, popOver.aisleNo, layer, column, row);
        await timelineToPromise(gasp3);

    } catch (error) {
        console.error('动画执行过程中出错:', error);
    }
}

async function outStorageDialog() {
    popOver.outStorageDialogVisible = false;

    try {
        // 将GSAP时间线转换为Promise的工具函数
        function timelineToPromise(timeline) {
            return new Promise((resolve) => {
                if (timeline && typeof timeline.eventCallback === 'function') {
                    timeline.eventCallback("onComplete", resolve);
                } else {
                    // 如果没有有效的时间线，立即解析
                    resolve();
                }
            })
        }

        // 执行取货动画
        const shelf = getShelfById(popOver.aisleNo);
        const stackerEquipmentId = shelf.bindedEquipmentId;
        const layer = parseInt(popOver.layer);
        const column = parseInt(popOver.column);
        const row = parseInt(popOver.row);
        const gasp1 = commandHandlers.pickupByPosition(stackerEquipmentId, popOver.aisleNo, "00001", layer, column, row);
        await timelineToPromise(gasp1);

        // 第二步：执行拾取动画
        const x = parseInt(shelf.disChargePosition.x);
        const y = parseInt(shelf.disChargePosition.y);
        const z = parseInt(shelf.disChargePosition.z);
        const gasp2 = commandHandlers.release(stackerEquipmentId, x, y, 2, z);
        await timelineToPromise(gasp2);

    } catch (error) {
        console.error('出库动画执行过程中出错:', error);
    }
}


/****** 全局设置方法 ******/
function openBox() {
    ElMessageBox.prompt(
        '请输入保存的文件名：', // message
        '保存场景', // title
        {
            confirmButtonText: '确定',
            cancelButtonText: '取消',
            inputPattern: /^[^\\/:*?"<>|]+$/, // 禁止包含Windows文件系统保留字符
            inputErrorMessage: '文件名不能包含特殊字符',
            inputValue: 'scene', // 默认文件名
            draggable: true, // 支持拖拽
        }
    )
        .then(({ value }) => {
            saveScene(value);
            ElMessage.success('正在保存...');
        })
        .catch(() => {
            ElMessage.info('取消保存');
        });
}
// 俯视视角
function setTopView() {
    camera.position.set(0, 100, 0); // 调整相机位置
    camera.rotation.set(-Math.PI / 2, 0, 0); // 调整相机旋转角度
    renderer.render(scene, camera); // 重新渲染场景
}

// 保存场景
function saveScene(fileName = 'scene.json') {
    try {
        const sceneData = {
            backgroundColor: scene.background ? scene.background.getHex() : 0x000000, // 保存场景背景颜色
            camera: {
                position: camera.position.toArray(),
                rotation: [camera.rotation.x, camera.rotation.y, camera.rotation.z],
                fov: camera.fov,
                near: camera.near,
                far: camera.far,
            },
            lights: [], // 保存光源
            axes: [],
            ground: {
                color: utils.ground.material.color.getHex(), // 保存地面颜色
                size: {
                    width: utils.ground.userData.originalWidth,
                    height: utils.ground.userData.originalHeight,
                },
            },
            grid: [],
            equipmentList: [], // 保存场景中的所有设备
            physics: null, // 保存物理引擎状态
        };

        // 保存物理引擎状态
        if (physics) {
            const physicsData = {
                // 物理世界设置
                gravity: physics.getGravity().toArray(),
                timeStep: physics.getTimeStep(),
                bodies: [],
                constraints: []
            };

            // 保存所有物理体
            physics.bodies.forEach((body, bodyId) => {
                // 获取对应的Three.js对象
                const threeObject = physics.getThreeObjectFromBody(body);
                
                // 只保存与Three.js对象关联的物理体
                if (threeObject) {
                    const bodyData = {
                        id: bodyId,
                        position: body.position.toArray(),
                        quaternion: body.quaternion.toArray(),
                        velocity: body.velocity.toArray(),
                        angularVelocity: body.angularVelocity.toArray(),
                        mass: body.mass,
                        type: body.type,
                        // 物理属性
                        friction: body.friction,
                        restitution: body.restitution,
                        linearDamping: body.linearDamping,
                        angularDamping: body.angularDamping,
                        // 关联的Three.js对象信息（用于恢复）
                        threeObject: {
                            name: threeObject.name,
                            uuid: threeObject.uuid
                        }
                    };
                    
                    physicsData.bodies.push(bodyData);
                }
            });

            // 保存所有约束
            physics.constraints.forEach((constraint, constraintId) => {
                const constraintData = {
                    id: constraintId,
                    type: constraint.type,
                    // 约束属性（根据约束类型可能需要调整）
                    bodyA: constraint.bodyA ? constraint.bodyA.id : null,
                    bodyB: constraint.bodyB ? constraint.bodyB.id : null,
                    // 其他约束参数
                    pivotA: constraint.pivotA ? constraint.pivotA.toArray() : null,
                    pivotB: constraint.pivotB ? constraint.pivotB.toArray() : null,
                    axisA: constraint.axisA ? constraint.axisA.toArray() : null,
                    axisB: constraint.axisB ? constraint.axisB.toArray() : null,
                    angle: constraint.angle,
                    maxForce: constraint.maxForce,
                    collideConnected: constraint.collideConnected
                };
                
                physicsData.constraints.push(constraintData);
            });

            sceneData.physics = physicsData;
        }

        // 保存坐标轴
        if (utils.axesHelper !== null) {
            sceneData.axes.push({ size: utils.axesHelper.userData.originalSize });
        }

        // 保存地面网格
        if (utils.gridHelper !== null) {
            sceneData.grid.push({
                size: utils.gridHelper.userData.originalSize,
                divisions: utils.gridHelper.userData.originalDivisions,
                color1: utils.gridHelper.userData.color1,
                color2: utils.gridHelper.userData.color2,
            })
        }

        // 保存光源
        scene.children.forEach((child) => {
            if (child.isLight) {
                sceneData.lights.push({
                    type: child.type,
                    color: child.color.getHex(),
                    intensity: child.intensity,
                    position: child.position.toArray(),
                });
            }
        });

        // 保存设备
        scene.children.forEach((child) => {
            if (child.isGroup) {
                const serializer = EQUIPMENT_SERIALIZERS[child.name];

                if (!serializer) {
                    console.warn("Unknown equipment type:", child.name);
                    return;
                }

                const equipmentInstance = child.__equipmentInstance;
                if (!equipmentInstance) {
                    console.warn("取回实例失败:", child.name);
                    return;
                }

                // 1. 基础结构
                const equipmentData = {
                    equipmentId: equipmentInstance?.equipmentId,
                    equipmentName: equipmentInstance?.equipmentName,
                    equipmentType: equipmentInstance?.equipmentType,
                    aisleNo: equipmentInstance?.aisleNo,
                    disChargePosition: equipmentInstance?.disChargePosition,
                    pickUpPosition: equipmentInstance?.pickUpPosition,
                    bindedEquipmentId: equipmentInstance?.bindedEquipmentId,
                    type: child.name,
                    position: child.position.toArray(),
                    rotation: [child.rotation.x, child.rotation.y, child.rotation.z],
                    scale: child.scale.toArray(),
                };

                // 2. 自动提取 parameters
                equipmentData.parameters = {};
                serializer.paramKeys.forEach(key => {
                    if (child.userData[key] !== undefined) {
                        equipmentData.parameters[key] = child.userData[key];
                    }
                });

                // 3. 执行特殊处理（如果存在）
                if (serializer.extraData) {
                    Object.assign(equipmentData, serializer.extraData(child));
                }

                // 4. 添加到列表
                sceneData.equipmentList.push(equipmentData);
            }
        })

        // 导出为 JSON 文件
        const blob = new Blob([JSON.stringify(sceneData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        console.warn(error);
    }
}

// 加载场景数据
function loadScene(file) {
    if (!file) {
        console.warn('No file selected.');
        return;
    }
    if (file.type !== 'application/json') {
        console.error('Invalid file type. Please select a JSON file.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
        while (scene.children.length > 0) {
            scene.remove(scene.children[0]);
        }

        const sceneData = JSON.parse(event.target.result);

        // 设置场景背景颜色
        scene.background = new THREE.Color(sceneData.backgroundColor);

        // 设置相机
        camera.position.fromArray(sceneData.camera.position);
        camera.rotation.set(...sceneData.camera.rotation);
        camera.fov = sceneData.camera.fov;
        camera.near = sceneData.camera.near;
        camera.far = sceneData.camera.far;
        camera.updateProjectionMatrix();

        // 设置地面
        utils.changeGroundAndGridSize(
            sceneData.ground.size.width,
            sceneData.ground.size.height
        );
        utils.changeGroundColor(sceneData.ground.color);

        // 添加坐标轴
        if (Array.isArray(sceneData.axes) && sceneData.axes.length > 0) {
            utils.initAxesHelper(true, sceneData.axes.size);
        }
        // 设置网格
        if (Array.isArray(sceneData.grid) && sceneData.grid.length > 0) {
            utils.changeGridDivisons(sceneData.grid[0].size);
            utils.gridHelper.userData.color1 = sceneData.grid.color1;
            utils.gridHelper.userData.color2 = sceneData.grid.color2;
        }

        // 添加光源
        sceneData.lights.forEach((lightData) => {
            let light;
            if (lightData.type === 'DirectionalLight') {
                light = new THREE.DirectionalLight(lightData.color, lightData.intensity);
                // 将方向光保存到utils.lights对象中，以便使用utils中的灯光调节方法
                if (utils && utils.lights) {
                    utils.lights.directional = light;
                }
            } else if (lightData.type === 'AmbientLight') {
                light = new THREE.AmbientLight(lightData.color, lightData.intensity);
                // 将环境光保存到utils.lights对象中，以便使用utils中的灯光调节方法
                if (utils && utils.lights) {
                    utils.lights.ambient = light;
                }
            }
            if (light) {
                light.position.fromArray(lightData.position);
                scene.add(light);
            }
        });
        
        // 加载物理引擎状态
        if (sceneData.physics && physics) {
            try {
                // 设置物理世界参数
                physics.world.gravity.set(...sceneData.physics.gravity);
                physics.timeStep = sceneData.physics.timeStep;
                
                // 等待设备完全加载后再恢复物理体状态
                setTimeout(() => {
                    // 存储Three.js对象的UUID到对象的映射
                    const uuidToThreeObject = new Map();
                    const nameToThreeObjects = new Map();
                    
                    // 递归遍历场景中的所有对象，建立UUID和名称映射
                    function buildObjectMaps(obj) {
                        if (obj.uuid) {
                            uuidToThreeObject.set(obj.uuid, obj);
                        }
                        
                        if (obj.name) {
                            if (!nameToThreeObjects.has(obj.name)) {
                                nameToThreeObjects.set(obj.name, []);
                            }
                            nameToThreeObjects.get(obj.name).push(obj);
                        }
                        
                        if (obj.children) {
                            obj.children.forEach(child => buildObjectMaps(child));
                        }
                    }
                    
                    buildObjectMaps(scene);
                    
                    // 恢复所有物理体状态
                    sceneData.physics.bodies.forEach(bodyData => {
                        let threeObject = null;
                        
                        // 首先尝试通过UUID查找对象
                        if (bodyData.threeObject && bodyData.threeObject.uuid) {
                            threeObject = uuidToThreeObject.get(bodyData.threeObject.uuid);
                        }
                        
                        // 如果UUID查找失败，尝试通过名称查找
                        if (!threeObject && bodyData.threeObject && bodyData.threeObject.name) {
                            const objects = nameToThreeObjects.get(bodyData.threeObject.name);
                            if (objects && objects.length > 0) {
                                // 如果有多个同名对象，选择第一个
                                threeObject = objects[0];
                            }
                        }
                        
                        // 如果找到对应的Three.js对象，恢复物理体状态
                        if (threeObject) {
                            // 检查是否已经有物理体与该对象关联
                            const existingBody = physics.threeObjectToBody.get(threeObject);
                            if (existingBody) {
                                // 恢复物理体状态
                                existingBody.position.set(...bodyData.position);
                                existingBody.quaternion.set(...bodyData.quaternion);
                                existingBody.velocity.set(...bodyData.velocity);
                                existingBody.angularVelocity.set(...bodyData.angularVelocity);
                                
                                // 恢复物理属性
                                existingBody.mass = bodyData.mass;
                                existingBody.type = bodyData.type;
                                existingBody.friction = bodyData.friction;
                                existingBody.restitution = bodyData.restitution;
                                existingBody.linearDamping = bodyData.linearDamping;
                                existingBody.angularDamping = bodyData.angularDamping;
                                
                                // 同步物理体到Three.js对象
                                physics.syncBodyToThree(existingBody, threeObject);
                            }
                        }
                    });
                    
                    // 恢复所有约束（如果需要的话）
                    // 注意：约束的恢复可能需要更复杂的逻辑，因为需要找到对应的bodyA和bodyB
                    if (sceneData.physics.constraints) {
                        sceneData.physics.constraints.forEach(constraintData => {
                            // 这里可以根据需要实现约束的恢复逻辑
                            // 由于约束的恢复比较复杂，需要找到对应的bodyA和bodyB
                            // 可以根据约束数据中的bodyA和bodyB的id或其他标识来查找
                            console.log('Constraint data:', constraintData);
                        });
                    }
                    
                    console.log('物理引擎状态加载完成');
                }, 100); // 延迟100ms确保设备完全加载
                
            } catch (error) {
                console.error('加载物理引擎状态失败:', error);
            }
        }

        // 递归加载设备
        utils.loadShelfFromJSON(physics, scene, sceneData.equipmentList, draggableObjects);
    };
    reader.readAsText(file);
}
/****** 视角设置方法 ******/

/****** 视角设置方法 ******/
function lockView() {
    let message = !view.lock ? '视角已锁定，禁用轨道控制器，启用拖拽物体' : '视角已解锁，启用轨道控制器，禁用拖拽物体';
    ElNotification({
        title: 'Info',
        message: message,
        type: 'info',
    })
    // 启用轨道控制器
    renderer.stopOrbitControls(view.lock);

    // 启用/禁用拖拽控制
    if (dragControls) {
        dragControls.enabled = !view.lock;
    }
}

// 切换第一人称视角
function toggleFirstPersonView() {
    if (utils && typeof utils.toggleViewMode === 'function') {
        utils.toggleViewMode();

        // 通知用户视角切换成功
        const mode = utils.currentViewMode === 'firstPerson' ? '第一人称' : '轨道';
        ElNotification({
            title: 'Info',
            message: `已切换到${mode}视角`,
            type: 'info',
        });
    } else {
        ElNotification({
            title: '错误',
            message: '无法切换视角，请检查初始化是否正确',
            type: 'error',
        });
    }
}
/****** 视角设置方法 ******/



/****** 环境设置方法 ******/
// 修改背景颜色
function changeBackgroundColor() {
    utils.changeBackgroundColor(environment.backgroundColor);
}

// 修改地面颜色
function changeGroundColor() {
    utils.changeGroundColor(environment.groundColor);
}

// 修改地面尺寸
function changeGroundSize() {
    utils.changeGroundAndGridSize(environment.groundLength, environment.groundWidth)
}

// 修改网格细分
function changeGridDivisions() {
    utils.changeGridDivisons(environment.gridDivisions);
}

// 动态开关坐标轴辅助器
function changeAxesHelper() {
    utils.toggleAxesHelper();
}

// 动态开关网格辅助工具
function changeGridHelper() {
    utils.toggleGridHelper();
}
/****** 环境设置方法 ******/

/****** 容器列表设置方法 ******/

/*** 周转箱 ***/
// 修改周转箱高度
function changeTurnoverBoxHeight() {
    if (currentEquipment instanceof TurnoverBox) {
        currentEquipment.boxHeight = turnoverBox.height; // 更新高度
        console.log(currentEquipment.boxHeight)
        currentEquipment.update(); // 调用 update 方法
    }
}
// 修改周转箱长度
function changeTurnoverBoxLength() {
    if (currentEquipment instanceof TurnoverBox) {
        currentEquipment.boxLength = turnoverBox.length; // 更新长度
        currentEquipment.update(); // 调用 update 方法
    }
}
// 修改周转箱宽度
function changeTurnoverBoxWidth() {
    if (currentEquipment instanceof TurnoverBox) {
        currentEquipment.boxWidth = turnoverBox.width; // 更新宽度
        currentEquipment.update(); // 调用 update 方法
    }
}
// 修改周转箱角度
function changeTurnoverBoxAngle() {
    if (currentEquipment instanceof TurnoverBox) {
        currentEquipment.turnoverBoxAngle = turnoverBox.angle; // 更新角度
        currentEquipment.update(); // 调用 update 方法
    }
}
// 修改周转箱颜色
function changeTurnoverBoxColor() {
    if (currentEquipment instanceof TurnoverBox) {
        currentEquipment.turnoverBoxColor = turnoverBox.color; // 更新颜色
        currentEquipment.update(); // 调用 update 方法
    }
}

// 修改托盘长度
function changePalletLength() {
    if (currentEquipment instanceof Pallet) {
        currentEquipment.palletLength = pallet.length; // 更新长度
        currentEquipment.update(); // 调用 update 方法
    }
}

// 修改托盘宽度
function changePalletWidth() {
    if (currentEquipment instanceof Pallet) {
        currentEquipment.palletWidth = pallet.width; // 更新宽度
        currentEquipment.update(); // 调用 update 方法
    }
}

// 修改托盘高度
function changePalletHeight() {
    if (currentEquipment instanceof Pallet) {
        currentEquipment.palletHeight = pallet.height; // 更新高度
        currentEquipment.update(); // 调用 update 方法
    }
}

// 修改托盘角度
function changePalletAngle() {
    if (currentEquipment instanceof Pallet) {
        currentEquipment.palletAngle = pallet.angle; // 更新角度
        currentEquipment.update(); // 调用 update 方法
    }
}

// 处理托盘材质变化
function changePalletMaterial() {
    if (currentEquipment instanceof Pallet) {
        // 根据pallet.material的值映射到正确的材质类型
        const materialType = pallet.material === '木托盘' ? 'wood' : 'plastic';
        currentEquipment.updateMaterial(materialType);
    } else {
        console.warn('Current equipment is not a Pallet.');
    }
}
/*** 周转箱 ***/

/****** 设备列表设置方法 ******/


/****** 设备列表设置方法 ******/

/*** 单深位立库库位 ***/
// 修改堆垛机高度
function changeLiftingStackerHeight() {
    if (currentEquipment instanceof LiftingStacker) {
        currentEquipment.stackerHeight = liftingStacker.height; // 更新高度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a LiftingStacker.');
    }
}
// 修改导轨长度
function changeLiftingStackerLength() {
    if (currentEquipment instanceof LiftingStacker) {
        currentEquipment.railLength = liftingStacker.length; // 更新导轨长度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a LiftingStacker.');
    }
}
// 修改载货台长度
function changeLiftingStackerPlatformLength() {
    if (currentEquipment instanceof LiftingStacker) {
        currentEquipment.platformLength = liftingStacker.platformLength; // 更新载货台长度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a LiftingStacker.');
    }
}
// 修改载货台宽度
function changeLiftingStackerPlatformWidth() {
    if (currentEquipment instanceof LiftingStacker) {
        currentEquipment.platformWidth = liftingStacker.platformWidth; // 更新载货台宽度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a LiftingStacker.');
    }
}
// 修改货叉伸缩长度
function changeLiftingStackerForkExtensionLength() {
    if (currentEquipment instanceof LiftingStacker) {
        currentEquipment.forkExtensionLength = liftingStacker.forkExtensionLength; // 更新货叉伸缩长度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a LiftingStacker.');
    }
}

// 修改堆垛机角度
function changeLiftingStackerStackerAngle() {
    if (currentEquipment instanceof LiftingStacker) {
        currentEquipment.stackerAngle = liftingStacker.stackerAngle; // 更新堆垛机角度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a LiftingStacker.');
    }
}
/*** 单深位立库库位 ***/

/*** 单深位立库库位 ***/
// 修改单深位立库库位高度
function changeSingleDeepShelfHeight() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.storageHeight = singleDeepShelf.height; // 更新高度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}

// 修改单深位立库库位长度
function changeSingleDeepShelfLength() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.storageLength = singleDeepShelf.length; // 更新长度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}

// 修改单深位立库库位宽度
function changeSingleDeepShelfWidth() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.storageWidth = singleDeepShelf.width; // 更新深度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}

// 修改单深位立库库位层数
function changeSingleDeepShelfLevel() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.storageLevel = singleDeepShelf.level; // 更新层数
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}
// 修改单深位立库库位角度
function changeSingleDeepShelfAngle() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.singleDeepShelfAngle = singleDeepShelf.singleDeepShelfAngle; // 更新角度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}

// 修改单深位立库库库位巷道间距
function changeSingleDeepShelfAisleInterval() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.params.aisleInterval = singleDeepShelf.aisleInterval; // 更新间距
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}
// 修改单深位立库库位列数
function changeSingleDeepShelfColumn() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.params.shelvesColumn = singleDeepShelf.column; // 更新列数
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}
function changeSingleDeepShelfDepth() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.params.shelvesDepth = singleDeepShelf.depth; // 更新深度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}
/*** 单深位立库库位 ***/


/*** 滚筒输送线 ***/
function showChangeGuardrailView() {
    guardrailProperty.showView = !guardrailProperty.showView;
}
function changeGuardrailProperty() {
    if (currentEquipment instanceof RollerConveyor) {
        let side = null;
        if (guardrailProperty.direction == null) {
            ElMessage({ message: '未选择修改的边，无法修改.', type: 'error' });
            return;
        }

        if (guardrailProperty.direction.length == 2) {
            side = 'both';
        } else if (guardrailProperty.direction.length == 1) {
            side = guardrailProperty.direction[0]
        } else {
            ElMessage({ message: '未选择修改的边，无法修改.', type: 'error' });
        }

        const worldPos = new THREE.Vector3();
        currentEquipment.group.getWorldPosition(worldPos);

        const localZ = currentEquipment.getLocalZFromWorld(worldPos);

        currentEquipment._removeGuardrailSection(localZ + guardrailProperty.left, localZ - guardrailProperty.right, side);

        ElMessage({ message: '删除成功.', type: 'success' });
    } else {
        ElMessage({ message: '当前选择的设备不是输送线，无法修改.', type: 'error' });
    }
}

function undoGuardrailProperty() {
    if (currentEquipment instanceof RollerConveyor) {
        if (currentEquipment.undoLastGuardrailRemoval()) {
            ElMessage({ message: '撤销成功.', type: 'success' });
        } else {
            ElMessage({ message: '没有可撤销的护栏删除操作.', type: 'primary' });
        }
    } else {
        ElMessage({ message: '当前选择的设备不是输送线，无法撤销.', type: 'error' });
    }
}
// 修改滚筒输送线长度
function changeRollerConveyorLength() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.conveyorLength = rollerConveyor.length; // 更新长度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}

// 修改输送线宽度
function changeRollerConveyorWidth() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.conveyorWidth = rollerConveyor.width; // 更新宽度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}

// 修改输送线高度
function changeRollerConveyorHeight() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.conveyorHeight = rollerConveyor.height; // 更新高度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}

// 修改输送线角度
function changeRollerConveyorAngle() {
    if (currentEquipment instanceof RollerConveyor) {
        // currentEquipment.group.rotation.y = THREE.MathUtils.degToRad(rollerConveyor.angle); // 更新角度
        currentEquipment.conveyorAngle = rollerConveyor.angle; // 更新高度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}

// 修改滚筒半径
function changeRollerConveyorDrumRadius() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.drumRadius = rollerConveyor.drumRadius; // 更新滚筒半径
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}
// 修改输送线护栏颜色
function changeRollerConveyorGuardrailColor() {
        if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.guardrailColor = rollerConveyor.guardrailColor; // 更新护栏颜色
        currentEquipment.update(); // 调用 update 方法
        console.log(currentEquipment);
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}
// 显示/隐藏输送线护栏
function showBrackets() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment._hideAllBrackets(rollerConveyor.brackets); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}
// 显示/隐藏输送线顶升移栽
function showLiftTransfer() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.liftTransferFlag = rollerConveyor.liftTransferFlag; // 调用 update 方法
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}
// 修改顶升移栽数量
function changeRollerConveyorLiftTransferNum() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.liftTransferNum = rollerConveyor.liftTransferNum; // 更新顶升移栽数量
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}
// 修改顶升移栽位置
function changeRollerConveyorLiftTransferSequence() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.liftTransferSequence = rollerConveyor.liftTransferSequence; // 更新顶升移栽位置
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a RollerConveyor.');
    }
}
/*** 滚筒输送线 ***/

/*** 滚筒输送线（带拐弯） ***/
// 修改转弯半径
function changeCurvedRollerConveyorCurveRadius() {
    if (currentEquipment instanceof CurvedRollerConveyor) {
        currentEquipment.curveRadius = curvedRollerConveyor.curveRadius; // 更新转弯半径
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a CurvedRollerConveyor.');
    }
}

// 修改转弯角度
function changeCurvedRollerConveyorCurveAngle() {
    if (currentEquipment instanceof CurvedRollerConveyor) {
        currentEquipment.angle = curvedRollerConveyor.curveAngle; // 更新转弯角度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a CurvedRollerConveyor.');
    }
}

// 修改宽度
function changeCurvedRollerConveyorWidth() {
    if (currentEquipment instanceof CurvedRollerConveyor) {
        currentEquipment.conveyorWidth = curvedRollerConveyor.width; // 更新宽度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a CurvedRollerConveyor.');
    }
}

// 修改高度
function changeCurvedRollerConveyorHeight() {
    if (currentEquipment instanceof CurvedRollerConveyor) {
        currentEquipment.conveyorHeight = curvedRollerConveyor.height; // 更新高度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a CurvedRollerConveyor.');
    }
}

// 修改角度
function changeCurvedRollerConveyorAngle() {
    if (currentEquipment instanceof CurvedRollerConveyor) {
        currentEquipment.conveyorAngle = curvedRollerConveyor.angle; // 更新角度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a CurvedRollerConveyor.');
    }
}

// 修改滚筒半径
function changeCurvedRollerConveyorDrumRadius() {
    if (currentEquipment instanceof CurvedRollerConveyor) {
        currentEquipment.drumRadius = curvedRollerConveyor.drumRadius; // 更新滚筒半径
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a CurvedRollerConveyor.');
    }
}
// 修改护栏颜色
function changeCurvedRollerConveyorGuardrailColor() {
    if (currentEquipment instanceof CurvedRollerConveyor) {
        currentEquipment.guardrailColor = curvedRollerConveyor.guardrailColor; // 更新护栏颜色
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a CurvedRollerConveyor.');
    }
}

/*** 滚筒输送线（带拐弯） ***/

/*** 机械臂 ***/
function changeRoboticArm() {
    if (currentEquipment instanceof RoboticArm) {
        currentEquipment.baseHeight = roboticArm.baseHeight; // 更新机械臂基座长度
        currentEquipment.upperArmsFrustumBottomWidth = roboticArm.upperArmsFrustumBottomWidth; // 更新机械臂大臂长度
        currentEquipment.lowerArmHeight = roboticArm.lowerArmHeight; // 更新机械臂小臂长度
        currentEquipment.endEffectorHeight = roboticArm.endEffectorHeight; // 更新机械臂末端执行器长度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a MechanicalArm.');
    }
}

/*** 机械臂 ***/


/****** 环境列表设置方法 ******/

onMounted(() => {
    // 初始化物理引擎
    physics = markRaw(new Physics({
        gravity: new THREE.Vector3(0, -9.82, 0),
        timeStep: 1/60
    }));

    // 初始化 Three.js 场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x9dd7eb);// 蓝色背景

    const cm = new ContainerManager(scene, physics);
    setContainerManager(cm);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);

    renderer = new Renderer(scene, camera, 10);

    utils = new Utils({
        scene,
        camera,
        renderer,
    })

    // 将utils实例引用设置到renderer中，以便动画循环中调用第一人称控制器更新
    renderer.setUtils(utils)

    // 灯光已通过utils初始化，这里不需要额外添加
    // 如果需要自定义灯光配置，可以这样做：
    // utils.initLights({
    //   directionalPosition: { x: 20, y: 20, z: 20 },
    //   directionalIntensity: 1.2,
    //   ambientIntensity: 0.6
    // });

    // 初始化灯光，确保灯光对象存在
    utils.initLights({
        directionalPosition: environment.lights.directionalLight.position,
        directionalIntensity: environment.lights.directionalLight.intensity,
        directionalColor: environment.lights.directionalLight.color,
        ambientIntensity: environment.lights.ambientLight.intensity,
        ambientColor: environment.lights.ambientLight.color,
        castShadow: true // 启用阴影效果，使灯光变化更明显
    });

    // 初始化灯光设置，应用响应式数据中的灯光配置
    updateLightSettings();

    // 初始化 DragControls
    scene.children.forEach((child) => {
        if (child.isMesh && child !== utils.ground) {
            draggableObjects.push(child);
        }
    });

    dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
    dragControls.transformGroup = true;
    if (dragControls) {
        dragControls.enabled = !view.lock;
    }

    // 窗口大小变化处理
    window.addEventListener('resize', () => renderer.handleResize());

    // 键盘事件监听
    window.addEventListener('keydown', handleKeyDown);

    // 鼠标点击事件监听
    renderer.domElement.addEventListener('click', onClick);

    // 鼠标右键事件监听
    window.addEventListener('contextmenu', showContextMenu, false);

    // 渲染循环
    renderer.startAnimation();

    return () => {
        // ... 其他清理 ...

        // --- 确保点位拾取工具被彻底清理 ---
        if (pointPickerDebug.enabled) {
            disablePointPickerDebug();
        }
        // 再次确保引用被清除（防御性编程）
        pointPickerDebug.displayElement = null;
        pointPickerDebug.mouseMoveListener = null;
    };
});

</script>

<style scoped>
.splitter-container {
    height: 100vh;
    /* Set height to 100% of the viewport */
    box-shadow: var(--el-border-color-light) 0px 0px 10px;
}

.demo-panel {
    display: flex;
    align-items: left;
    justify-content: left;
    height: 100%;
}

.setting,
.container,
.equipment {
    margin: 5%;
    width: 80vh;
    vertical-align: text-top;
}

.row {
    margin-bottom: 10px;
    /* 可选，增加底部间距 */
    display: block;
    /* 确保每个div独占一行 */
}

/* 入库弹出框动画 */
.dialog-footer {
    width: 100%;
}

.form-item {
    display: flex;
    align-items: center;
    margin-bottom: 10px;
}

.form-label {
    width: 80px;
    text-align: left;
    margin-right: 10px;
}

/* 灯光控制面板样式 */
.light-section {
    margin-top: 20px;
    padding: 10px;
    border: 1px solid #e0e0e0;
    border-radius: 5px;
    background-color: #f9f9f9;
}

.light-section h4 {
    margin: 0 0 10px 0;
    font-size: 14px;
    color: #606266;
}

.light-section .form-item {
    display: flex;
    align-items: center;
    margin-bottom: 8px;
    font-size: 12px;
}

/* 入库弹出框动画 */
</style>