<template>
    <div class="splitter-container">
    <!-- 加载进度条 -->
    <div v-if="loading.show" class="loading-container">
        <el-progress 
            :percentage="loading.progress" 
            :format="percentageFormat"
            :color="['#108ee9', '#87d068']"
            stripe
            :show-text="true"
        >
        </el-progress>
        <div class="loading-text">{{ loading.text }}</div>
    </div>
    <div style="position: fixed; bottom: 20px; right: 20px; z-index: 2000;">
        <el-tooltip effect="light" content="期待您宝贵的建议" placement="top">
            <el-affix position="bottom">
                <el-link 
                    icon="ChatDotRound"
                    href="https://www.kdocs.cn/l/cnZ16vjlMO42" 
                    target="_blank"
                    style="
                        display: inline-flex;
                        align-items: center;
                        justify-content: center;
                        width: 40px;
                        height: 40px;
                        border-radius: 50%;
                        background-color: white;
                        color: #409EFF;
                        text-decoration: none;
                        box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
                        transition: all 0.3s ease;
                    "
                    :underline="false"
                ></el-link>
            </el-affix>
        </el-tooltip>
    </div>
        <!-- 外层水平分割器，分为两列 -->
        <el-splitter layout="horizontal" lazy>

            <!-- 第一列，包含一个垂直分割器，分为两行 -->
            <el-splitter-panel size="20%" :min="200">
                <el-splitter layout="vertical" lazy>
                    <!-- 第一行 -->
                    <el-splitter-panel size="25%">
                        <div class="demo-panel">
                            <div class="globalSetting" v-show="visible.globalSetting" style="border: 1px solid #e0e0e0; padding: 15px; border-radius: 4px;">
                                <div style="display: flex; justify-content: space-between; align-items: center;">
                                    <h2 style="margin: 0;">全局设置</h2>
                                    <img src="/FLUX LOGO.png" width="50%" height="40px" >
                                </div>
                                <!-- <div>
                                    <span class="demonstration">开发者模式</span>
                                    <el-switch v-model="view.lock" @change="lockView" />
                                </div> -->
                                <!-- <span class="demonstration">视角控制</span>
                                <div>
                                    <el-button type="primary" text size="small" @click="setTopView()">俯视视角</el-button>
                                    <el-button type="primary" text size="small"
                                        @click="toggleFirstPersonView()">第一人称视角</el-button>
                                    <el-button type="primary" text size="small"
                                        @click="openObjectFollowing()">跟随视角</el-button>
                                </div> -->
                                <div>
                                    <span class="demonstration">保存场景</span>
                                    <el-button type="primary" text size="small" @click="openBox()">保存</el-button>
                                </div>
                                <div>
                                    <span class="demonstration">导入场景</span>
                                    <input type="file" @change="loadScene($event.target.files[0])" accept=".json" />
                                </div>
                                <div>
                                    <el-button type="primary" text size="small"
                                        @click="popOver.storageDialogVisible = true">入库操作</el-button>
                                    <el-button type="primary" text size="small"
                                        @click="popOver.outStorageDialogVisible = true">出库操作</el-button>
                                    <el-button type="primary" text size="small"
                                        @click="popOver.randomOccupancyDialogVisible = true">随机占位</el-button> 
                                </div>
                            </div>
                        </div>
                    </el-splitter-panel>

                    <!-- 第二行 -->
                    <el-splitter-panel size="30%">
                        <div class="demo-panel">
                            <el-tree style="max-width: 600px" :data="data" node-key="id" @node-click="handleNodeClick"
                                draggable @node-drag-start="onTreeNodeDragStart" />
                        </div>
                    </el-splitter-panel>

                    <!-- 第三行 -->
                    <el-splitter-panel size="45%">
                        <div class="demo-panel">
                            <div class="setting" v-show="visible.view">
                                <span class="demonstration">视角解锁</span>
                                <div>
                                    <el-switch v-model="view.lock" @change="lockView" />
                                </div>
                                <span class="demonstration">是否启用阻尼</span>
                                <div>
                                    <el-switch v-model="view.enableDamping" @change="changeEnableDamping" />
                                </div>
                                <span class="demonstration">视角转动速度</span>
                                <div>
                                    <el-slider v-model="view.rotateSpeed" :min="0" :max="1" :step="0.1" show-input
                                        size="small" @input="changeRotateSpeed()"/>
                                </div>
                                <span class="demonstration">微调步长</span>
                                <div>
                                    <el-slider v-model="view.step" :min="0.1" :max="10" :step="0.5" show-input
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
                                    <el-input-number v-model="environment.groundLength" :step="5" :min="1" :max="5000"
                                        size="small" @change="changeGroundSize" />
                                </div>
                                <div>
                                    <span class="demonstration">地面宽度</span>
                                    <el-input-number v-model="environment.groundWidth" :step="5" :min="1" :max="5000"
                                        size="small" @change="changeGroundSize" />
                                </div>
                                <div>
                                    <span class="demonstration">网格尺寸</span>
                                    <el-input-number v-model="environment.gridSize" :step="5" :min="1" :max="5000"
                                        size="small" @change="changeGridSize" />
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
                                <div>
                                    <span class="demonstration">是否增加地面</span>
                                    <el-switch v-model="environment.groundHelper" @change="changeGroundHelper" />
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
                            <div class="equipment" v-show="visible.guardrail">
                                <div>
                                    <h2>护栏</h2>
                                </div>
                                <span class="demonstration">下护栏高度</span>
                                <div>
                                    <el-slider v-model="guardrail.lowerColumnHeight" :min="1" :max="6" :step="0.5" show-input
                                        size="small" @input="changeGuardrailParam" />
                                </div>
                                <span class="demonstration">上护栏高度</span>
                                <div>
                                    <el-slider v-model="guardrail.upperColumnHeight" :min="5" :max="20" :step="0.5" show-input
                                        size="small" @input="changeGuardrailParam" />
                                </div>
                                <span class="demonstration">护栏宽度</span>
                                <div>
                                    <el-slider v-model="guardrail.guardrailWidth" :min="3" :max="15" :step="0.5" show-input
                                        size="small" @input="changeGuardrailParam" />
                                </div>
                                <span class="demonstration">护栏角度</span>
                                <div>
                                    <el-slider v-model="guardrail.guardrailAngle" :min="0" :max="360" :step="1" show-input
                                        size="small" @input="changeGuardrailParam" />
                                </div>
                                <span class="demonstration">护栏颜色</span>
                                <div>
                                    <el-color-picker v-model="guardrail.guardrailColor" :predefine="predefineColors"
                                        color-format="hex" @change="changeGuardrailParam" />
                                </div>

                            </div>
                            <div class="container" v-show="visible.carton">
                                <div>
                                    <h2>纸箱</h2>
                                </div>
                                <div class="demonstration">纸箱长度</div>
                                <div>
                                    <el-slider v-model="carton.length" :min="1" :max="10" :step="0.5" show-input
                                        size="small" @input="changeCartonParam" />
                                </div>
                                <div class="demonstration">纸箱宽度</div>
                                <div>
                                    <el-slider v-model="carton.width" :min="1" :max="10" :step="0.5" show-input
                                        size="small" @input="changeCartonParam" />
                                </div>
                                <div class="demonstration">纸箱高度</div>
                                <div>
                                    <el-slider v-model="carton.height" :min="1" :max="6" :step="0.5" show-input
                                        size="small" @input="changeCartonParam" />
                                </div>
                                <div class="demonstration">纸箱角度</div>
                                <div>
                                    <el-slider v-model="carton.angle" :min="0" :max="360" :step="90" show-input
                                        size="small" @input="changeCartonParam" />
                                </div>

                            </div>
                            <div class="container" v-show="visible.turnoverBox">
                                <div>
                                    <h2>周转箱</h2>
                                </div>
                                <span class="demonstration">周转箱高度</span>
                                <div>
                                    <el-slider v-model="turnoverBox.height" :min="1" :max="6" :step="0.5" show-input
                                        size="small" @input="changeTurnoverBoxParam" />
                                </div>
                                <span class="demonstration">周转箱长度</span>
                                <div>
                                    <el-slider v-model="turnoverBox.length" :min="1" :max="10" :step="0.5" show-input
                                        size="small" @input="changeTurnoverBoxParam" />
                                </div>
                                <span class="demonstration">周转箱宽度</span>
                                <div>
                                    <el-slider v-model="turnoverBox.width" :min="1" :max="10" :step="0.5" show-input
                                        size="small" @input="changeTurnoverBoxParam" />
                                </div>
                                <span class="demonstration">周转箱角度</span>
                                <div>
                                    <el-slider v-model="turnoverBox.angle" :min="0" :max="360" :step="90" show-input
                                        size="small" @input="changeTurnoverBoxParam" />
                                </div>
                                <span class="demonstration">周转箱颜色</span>
                                <div>
                                    <el-color-picker v-model="turnoverBox.color" :predefine="predefineColors"
                                        color-format="hex" @change="changeTurnoverBoxParam" />
                                </div>
                            </div>
                            <div class="container" v-show="visible.pallet">
                                <h2>托盘</h2>
                                <span class="demonstration">托盘长度</span>
                                <div>
                                    <el-slider v-model="pallet.length" :min="1" :max="20" :step="0.5" show-input
                                        size="small" @input="changePalletParam" />
                                </div>
                                <span class="demonstration">托盘宽度</span>
                                <div>
                                    <el-slider v-model="pallet.width" :min="1" :max="20" :step="0.5" show-input
                                        size="small" @input="changePalletParam" />
                                </div>
                                <span class="demonstration">托盘高度</span>
                                <div>
                                    <el-slider v-model="pallet.height" :min="1" :max="2" :step="0.1" show-input
                                        size="small" @input="changePalletParam" />
                                </div>
                                <span class="demonstration">托盘角度</span>
                                <div>
                                    <el-slider v-model="pallet.angle" :min="0" :max="360" :step="1" show-input
                                        size="small" @input="changePalletParam" />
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
                                    <el-slider v-model="liftingStacker.height" :min="30" :max="80" :step="1" show-input
                                        size="small" @input="changeLiftingStackerParam" />
                                </div>
                                <span class="demonstration">导轨长度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.length" :min="30" :max="120" :step="1" show-input
                                        size="small" @input="changeLiftingStackerParam" />
                                </div>
                                <span class="demonstration">载货台长度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.platformLength" :min="5" :max="8" :step="0.5"
                                        show-input size="small" @input="changeLiftingStackerParam" />
                                </div>
                                <span class="demonstration">载货台宽度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.platformWidth" :min="0.01" :max="0.2"
                                        :step="0.01" show-input size="small"
                                        @input="changeLiftingStackerParam" />
                                </div>
                                <span class="demonstration">货叉伸缩长度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.forkExtensionLength" :min="0" :max="5"
                                        :step="0.1" show-input size="small"
                                        @input="changeLiftingStackerParam" />
                                </div>
                                <span class="demonstration">堆垛机角度</span>
                                <div>
                                    <el-slider v-model="liftingStacker.stackerAngle" :min="0" :max="360" :step="1"
                                        show-input size="small" @input="changeLiftingStackerParam" />
                                </div>

                            </div>
                            <div class="equipment" v-show="visible.singleDeepshelf">
                                <div>
                                    <h2>立库货架</h2>
                                </div>
                                <span class="demonstration">库位高度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.height" :min="3" :max="10" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfParam" />
                                </div>
                                <span class="demonstration">库位长度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.length" :min="2" :max="10" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfParam" />
                                </div>
                                <span class="demonstration">库位宽度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.width" :min="2" :max="10" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfParam" />
                                </div>
                                <span class="demonstration">库位层数</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.level" :min="1" :max="20" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfParam" />
                                </div>
                                <span class="demonstration">库位列数</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.column" :min="1" :max="25" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfParam" />
                                </div>
                                <span class="demonstration">库位深度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.depth" :min="1" :max="25" :step="1" show-input
                                        size="small" @input="changeSingleDeepShelfParam" />
                                </div>
                                <span class="demonstration">巷道间距</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.aisleInterval" :min="1" :max="25" :step="1"
                                        show-input size="small" @input="changeSingleDeepShelfParam" />
                                </div>
                                <span class="demonstration">库位角度</span>
                                <div>
                                    <el-slider v-model="singleDeepShelf.singleDeepShelfAngle" :min="0" :max="360"
                                        :step="90" show-input size="small" @input="changeSingleDeepShelfParam" />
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
                                    <el-switch v-model="rollerConveyor.liftTransferFlag" @change="changeRollerConveyorParam" />
                                </div>
                                <span class="demonstration" v-show="rollerConveyor.liftTransferFlag">顶升移栽数量</span>
                                <div v-show="rollerConveyor.liftTransferFlag">
                                    <el-slider v-model="rollerConveyor.liftTransferNum" :min="2" :max="5" :step="1" show-input
                                        size="small" @input="changeRollerConveyorParam" />
                                </div>
                                <span class="demonstration" v-show="rollerConveyor.liftTransferFlag" >顶升移栽位置</span>
                                <div v-show="rollerConveyor.liftTransferFlag">
                                    <el-slider v-model="rollerConveyor.liftTransferSequence" :min="0" :max="20" :step="1" show-input
                                        size="small" @input="changeRollerConveyorParam" />
                                </div>
                                <span class="demonstration">输送线长度</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.length" :min="4" :max="24" :step="1" show-input
                                        size="small" @input="changeRollerConveyorParam" />
                                </div>
                                <span class="demonstration">输送线宽度</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.width" :min="2" :max="8" :step="1" show-input
                                        size="small" @input="changeRollerConveyorParam" />
                                </div>
                                <span class="demonstration">输送线高度</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.height" :min="2" :max="8" :step="1" show-input
                                        size="small" @input="changeRollerConveyorParam" />
                                </div>
                                <span class="demonstration">输送线角度</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.angle" :min="0" :max="360" :step="1" show-input
                                        size="small" @input="changeRollerConveyorParam" />
                                </div>
                                <span class="demonstration">滚筒半径</span>
                                <div>
                                    <el-slider v-model="rollerConveyor.drumRadius" :min="0.2" :max="0.5" :step="0.02"
                                        show-input size="small" @input="changeRollerConveyorParam" />
                                </div>
                                <span class="demonstration">护栏颜色</span>
                                <div>
                                    <el-color-picker v-model="rollerConveyor.guardrailColor" :predefine="predefineColors"
                                        color-format="hex" @change="changeRollerConveyorParam" />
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
                                        show-input size="small" @input="changeCurvedRollerConveyorCurveParam" />
                                </div>
                                <span class="demonstration">转弯角度</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.curveAngle" :min="20" :max="360" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorCurveParam" />
                                </div>
                                <span class="demonstration">输送线宽度</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.width" :min="2" :max="8" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorCurveParam" />
                                </div>
                                <span class="demonstration">输送线高度</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.height" :min="2" :max="8" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorCurveParam" />
                                </div>
                                <span class="demonstration">输送线角度</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.angle" :min="0" :max="360" :step="1"
                                        show-input size="small" @input="changeCurvedRollerConveyorCurveParam" />
                                </div>
                                <span class="demonstration">滚筒半径</span>
                                <div>
                                    <el-slider v-model="curvedRollerConveyor.drumRadius" :min="0.2" :max="0.5"
                                        :step="0.02" show-input size="small"
                                        @input="changeCurvedRollerConveyorCurveParam" />
                                </div>
                                <span class="demonstration">护栏颜色</span>
                                <div>
                                    <el-color-picker v-model="curvedRollerConveyor.guardrailColor" :predefine="predefineColors"
                                        color-format="hex" @change="changeCurvedRollerConveyorCurveParam" />
                                </div>
                            </div>
                            <div class="equipment" v-show="visible.roboticArm">
                                <h2>机械臂</h2>
                                <span class="demonstration">J1轴角度</span>
                                <div>
                                    <el-slider v-model="roboticArm.J1AxisAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeRoboticArmAngle()" />
                                </div>
                                <span class="demonstration">J2轴角度</span>
                                <div>
                                    <el-slider v-model="roboticArm.J2AxisAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeRoboticArmAngle()" />
                                </div>
                                <span class="demonstration">J3轴角度</span>
                                <div>
                                    <el-slider v-model="roboticArm.J3AxisAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeRoboticArmAngle()" />
                                </div>
                                <span class="demonstration">J4轴角度</span>
                                <div>
                                    <el-slider v-model="roboticArm.J4AxisAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeRoboticArmAngle()" />
                                </div>
                                <span class="demonstration">J5轴角度</span>
                                <div>   
                                    <el-slider v-model="roboticArm.J5AxisAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeRoboticArmAngle()" />
                                </div>
                                <span class="demonstration">J6轴角度</span> 
                                <div>
                                    <el-slider v-model="roboticArm.J6AxisAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeRoboticArmAngle()" />
                                </div>
                                <el-divider />
                                <span class="demonstration">支架高度</span>
                                <div>
                                    <el-slider v-model="roboticArm.bracketHeight" :min="2" :max="7" :step="0.1"
                                        show-input size="small" @input="changeRoboticArmParams()" />
                                </div>
                                <span class="demonstration">大臂长度</span>
                                <div>
                                    <el-slider v-model="roboticArm.upperArmHeight" :min="4" :max="10"
                                        :step="0.1" show-input size="small" @input="changeRoboticArmParams()" />
                                </div>
                                <span class="demonstration">小臂长度</span>
                                <div>
                                    <el-slider v-model="roboticArm.J4AxisHeight" :min="2" :max="5" :step="0.1"
                                        show-input size="small" @input="changeRoboticArmParams()" />
                                </div>
                                <span class="demonstration">末端执行器长度</span>
                                <div>
                                    <el-slider v-model="roboticArm.endEffectorHeight" :min="1" :max="4" :step="0.1"
                                        show-input size="small" @input="changeRoboticArmParams()" />
                                </div>
                                <span class="demonstration">机械臂颜色</span>
                                <div>
                                    <el-color-picker v-model="roboticArm.roboticArmColor" :predefine="predefineColors"
                                        color-format="hex" @change="changeRoboticArmParams()" />
                                </div>
                            </div>
                            <div class="equipment" v-show="visible.textPrompt">
                                <h2>文本提示</h2>
                                <span class="demonstration">字体大小</span>
                                <div>
                                    <el-slider v-model="textPrompt.fontSize" :min="10" :max="40" :step="1"
                                        show-input size="small" @input="changeTextPromptParams()" />
                                </div>
                                <span class="demonstration">x轴角度</span>
                                <div>
                                    <el-slider v-model="textPrompt.xAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeTextPromptParams()" />
                                </div>
                                <span class="demonstration">y轴角度</span>
                                <div>
                                    <el-slider v-model="textPrompt.yAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeTextPromptParams()" />
                                </div>
                                <span class="demonstration">z轴角度</span>
                                <div>
                                    <el-slider v-model="textPrompt.zAngle" :min="-180" :max="180" :step="0.5"
                                        show-input size="small" @input="changeTextPromptParams()" />
                                </div>
                            </div>
                        </div>
                    </el-splitter-panel>
                </el-splitter>
            </el-splitter-panel>


            <!-- 第二列 -->
            <el-splitter-panel>
                <div class="demo-canvas">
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

    <!-- 机械臂动画录制组件 -->
    <div class="control-panel" v-show="visible.roboticArm">
        <h3>机械臂动作录制</h3>        
        <button class="reset-action-group" @click="setInitialPose">重置初始姿态</button>
        <button @click="resetToInitialPose">回到初始姿态</button>
        <button @click="recordAction">记录当前动作</button>
        <button @click="playRecordedActions">播放当前动作组</button>
        <button class="save-action-group" @click="saveActionGroup">保存当前动作组</button>
        <button class="save-action-group" @click="saveRecordedActions">保存动作组列表</button>

        <!-- 动作记录显示区域 -->
        <div class="action-records">
            <h4>当前动作组</h4>
            <div class="record-list" v-if="actionRecords.records.length > 0">
                <div 
                    v-for="record in actionRecords.records.filter(r => r.equipmentId === currentEquipment?.equipmentId)" 
                    :key="record.id"
                    class="record-item"
                    draggable="true"
                    @dragstart="onDragStart(record)"
                    @dragover.prevent
                    @drop="onActionRecordDrop($event, record)"
                    @mouseenter="(event) => showTooltip(record, event)"
                    @mouseleave="hideTooltip"
                    @click="loadAction(record)"
                >
                    <div class="record-header">
                        <span class="record-name">{{ record.name }}</span>
                        <button class="delete-btn" 
                                @click="deleteRecord(record.id)"
                                @mouseenter="hideTooltip"
                                @mouseleave="(event) => { if (event.relatedTarget && event.relatedTarget.closest('.record-item')) { showTooltip(record, event); } }">
                            删除
                        </button>
                        <div class="delay-input-container">
                            <span>延时:</span>
                            <input type="number" 
                                   v-model.number="record.delay" 
                                   min="0" 
                                   step="0.1" 
                                   placeholder="s"
                                   class="delay-input"
                                   @click.stop.prevent>
                        </div>
                    </div>
                    <div class="record-details">
                        <div :data-value="record.J1AxisAngle">J1轴角度:</div>
                        <div :data-value="record.J2AxisAngle">J2轴角度:</div>
                        <div :data-value="record.J3AxisAngle">J3轴角度:</div>
                        <div :data-value="record.J4AxisAngle">J4轴角度:</div>
                        <div :data-value="record.J5AxisAngle">J5轴角度:</div>
                        <div :data-value="record.J6AxisAngle">J6轴角度:</div>
                    </div>
                </div>
            </div>
            <div class="empty-records" v-else>
                暂无动作
            </div>
        
        <!-- 历史动作组显示区域 -->
        <div class="action-records">
            <h4>动作组列表</h4>
            <div class="record-list" v-if="localHistoricalActionGroups && localHistoricalActionGroups.groups && Object.keys(localHistoricalActionGroups.groups).length > 0">
                <div 
                    v-for="(value, key) in localHistoricalActionGroups.groups" 
                    :key="key"
                    class="record-item"
                    @click="loadHistoricalActionGroup(key)"
                >
                    <div class="record-header">
                        <span class="record-name">动作名：{{ key }}</span>
                        <button class="delete-btn" @click.stop="deleteHistoricalActionGroup(key)">删除</button>
                    </div>
                </div>
            </div>
            <div class="empty-records" v-else>
                暂无动作组列表
            </div>
        </div>
    </div>
    </div>
    <!-- 悬浮框显示区域 -->
    <div v-if="tooltip.visible" class="tooltip"
        :style="{ top: tooltip.y + 'px', left: tooltip.x + 'px' }"
    >
        <div>J1轴角度: {{ tooltip.data.J1AxisAngle }}°</div>
        <div>J2轴角度: {{ tooltip.data.J2AxisAngle }}°</div>
        <div>J3轴角度: {{ tooltip.data.J3AxisAngle }}°</div>
        <div>J4轴角度: {{ tooltip.data.J4AxisAngle }}°</div>
        <div>J5轴角度: {{ tooltip.data.J5AxisAngle }}°</div>
        <div>J6轴角度: {{ tooltip.data.J6AxisAngle }}°</div>
    </div>

    <!-- 路线规划组件 -->
    <RouteMarkerComponent 
      v-if="visible.rollerConveyor || visible.curvedRollerConveyor || isRouteMarking || isLightElectricMarking" 
      :scene="scene" 
      :camera="camera" 
      :renderer="renderer" 
      :currentEquipment="currentEquipment"
      :isRouteMarking="isRouteMarking"
      :isLightElectricMarking="isLightElectricMarking"
      :allRoute="allRoute"
      @update:isRouteMarking="isRouteMarking = $event"
      @update:isLightElectricMarking="isLightElectricMarking = $event"
      @update:allRoute="allRoute = $event"
    />

    <!-- 设备对话框管理器 -->
    <EquipmentDialogManager :equipment-type="dialogEquipmentType" :equipment-data="dialogEquipmentData"
        :visible="dialogVisible" @update:visible="dialogVisible = $event" />

    <!-- 动画模拟组件 -->
    <AnimationSimulation 
        :scene="scene"
        :visible="{ 
            storage: popOver.storageDialogVisible, 
            outStorage: popOver.outStorageDialogVisible,
            cargoGoods: popOver.cargoGoodsDialogVisible,
            randomOccupancy: popOver.randomOccupancyDialogVisible
        }" 
        :form-data="popOver" 
        :allRoute="allRoute"
        @update:visible="(newVisible) => {
            popOver.storageDialogVisible = newVisible.storage;
            popOver.outStorageDialogVisible = newVisible.outStorage;
            popOver.cargoGoodsDialogVisible = newVisible.cargoGoods;
            popOver.randomOccupancyDialogVisible = newVisible.randomOccupancy;
        }" 
        @animation-complete="(type, completedContainerId) => {
            ElMessage.success(type === 'storage' ? `容器${completedContainerId}入库操作完成` : `容器${completedContainerId}出库操作完成`);
            // 只有当动画完成的是当前正在跟随的箱子时，才恢复到轨道视角
            if (utils && utils.currentViewMode === 'follow') {
                // 检查当前跟随的是否是刚完成动画的箱子
                if (utils.followingContainerId === completedContainerId || 
                    (utils.followingObject && (utils.followingObject.containerId === completedContainerId || utils.followingObject.equipmentId === completedContainerId))) {
                    utils.stopFollowing();
                }
            }
        }"
        @animation-error="(type, error) => {
            ElMessage.error(type === 'storage' ? `容器${containerId}入库操作失败` : `容器${containerId}出库操作失败`);
            // 只有当动画失败的是当前正在跟随的箱子时，才恢复到轨道视角
            if (utils && utils.currentViewMode === 'follow') {
                // 检查当前跟随的是否是刚失败动画的箱子
                if (utils.followingContainerId === containerId || 
                    (utils.followingObject && (utils.followingObject.containerId === containerId || utils.followingObject.equipmentId === containerId))) {
                    utils.stopFollowing();
                }
            }
        }"
        @toggle-first-person-view="(data) => {
            // 直接将containerId传递给followObject方法，明确指定使用firstPerson模式
            if (utils && utils.followObject) {
                utils.followObject(data.containerId, { x: -7, y: 12, z: 0 }, 'firstPerson');
                ElMessage.success(`已切换到箱子${data.containerId}的第一视角！`);
            }
        }"
    />
    
    <!-- 性能监控组件 -->
    <PerformanceMonitorComponent v-if="performanceMonitor" :performance-monitor="performanceMonitor" />
</template>

<script setup>
import { onMounted, ref, reactive, shallowRef, markRaw, watch } from 'vue';
import { DragControls } from 'three/examples/jsm/controls/DragControls';
import { ElNotification, ElMessageBox, ElMessage, ElSlider, ElColorPicker, ElProgress } from 'element-plus';
import * as THREE from 'three';
import Utils from "@/three/utils";
import Renderer from "@/three/renderer";
import Physics from '@/three/physics';
import LiftingStacker from '@/three/equipment/liftingStacker';
import SingleDeepShelf from '@/three/equipment/ASRSShelf';
import PalletShelf from '@/three/equipment/palletShelf';
import PartitionShelf from '@/three/equipment/partitionShelf';
import RollerConveyor from '@/three/equipment/rollerConveyor';
import CurvedRollerConveyor from '@/three/equipment/curvedRollerConveyor';
import TurnoverBox from '@/three/equipment/turnoverBox';
import Pallet from '@/three/equipment/pallet';
import TextPrompt from '@/three/equipment/textPrompt.js';
import { PerformanceMonitor } from '@/three/performanceMonitor';
import PerformanceMonitorComponent from '@/components/PerformanceMonitorComponent.vue';
import ContainerManager from '@/three/manger/containerManager';
import Carton from '@/three/equipment/carton';
import RoboticArm from '@/three/equipment/roboticArm';
import Guardrail from '@/three/equipment/guardrail';
import { setContainerManager, setScene, setAllRoute } from '@/three/webSocket/handlers';
import { getDeviceById, unregisterDevice } from '@/three/manger/equipmentManager';
import { getShelfById, unregisterShelf } from '@/three/manger/shelfManager';
import { commandHandlers } from '@/three/webSocket/handlers';
import EquipmentDialogManager from '@/components/dialog/EquipmentDialogManager.vue';
import RouteMarkerComponent from '@/components/component/RouteMarkerComponent.vue';
import AnimationSimulation from '@/components/dialog/animationSimulation.vue';
// 加载状态管理
const loading = ref({
    show: false,
    progress: 0,
    text: '正在加载场景...'
});

// 进度条格式化函数
const percentageFormat = (percentage) => {
    return `${percentage.toFixed(0)}%`;
};

const data =[
    {
        label: '基础设置',
        children: [
            { label: '视角设置', type: "view", isLeaf: true, },
            { label: '环境设置', type: "environment", isLeaf: true, }
        ],
    },
    {
        label: '组件列表',
        children: [
            {
                label: '护栏',
                children: [
                    { label: '铁护栏', type: 'guardrail', isLeaf: true },
                ]
            },
            {
                label: '容器',
                children: [
                    { label: '纸箱', type: 'carton', isLeaf: true },
                    { label: '周转箱', type: 'turnoverBox', isLeaf: true },
                    { label: '托盘', type: 'pallet', isLeaf: true },
                ]
            },
            {
                label: '堆垛机',
                children: [
                    { label: '箱式堆垛机', type: 'liftingStacker', isLeaf: true },
                ],
            },
            {
                label: '货架',
                children: [
                    { label: '立库货架', type: 'singleDeepShelf', isLeaf: true },
                    { label: '托盘式货架', type: 'palletShelf', isLeaf: true },
                    { label: '隔板式货架', type: 'partitionShelf', isLeaf: true },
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
                    { label: '码垛机械臂', type: 'roboticArm', isLeaf: true },
                ],
            },{
                label: '提示',
                children: [
                    { label: '文本提示', type: 'textPrompt', isLeaf: true },
                ]
            }
        ],
    }
];
// 对话框相关状态
const isRouteMarking = ref(false);
const isLightElectricMarking = ref(false);
const allRoute = ref([]);
const dialogVisible = ref(false);
const dialogEquipmentType = ref('');
const view = reactive({
    lock: true,
    enableDamping: false,
    viewModel: null,
    step: 0.5,
    rotateSpeed : 0.5,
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
    gridSize: 100,
    gridDivisions: 100,
    axesHelper: true,
    gridHelper: true,
    groundHelper: true,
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
const guardrail = reactive({
    lowerColumnHeight: 2,// 下列高度
    upperColumnHeight: 11,// 上列高度
    guardrailWidth: 15,// 护栏宽度
    guardrailAngle: 0,// 护栏角度
    guardrailColor: '#E6E8FA',// 护栏颜色
})
const carton = reactive({
    width: 0,// 纸箱宽度
    height: 0,// 纸箱高度
    length: 0,// 纸箱长度
    angle: 0,// 纸箱角度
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
    bracketHeight: 3,
    upperArmHeight: 5.0,
    J4AxisHeight: 4.0,
    endEffectorHeight: 3.9,
    J1AxisAngle: 0,
    J2AxisAngle: 32,
    J3AxisAngle: 75,
    J4AxisAngle: 0,
    J5AxisAngle: 76,
    J6AxisAngle: 0,
    roboticArmColor: '#fe9154',
});
const textPrompt = reactive({
    fontSize: 10,
    fontColor: '#000000',
    xAngle: 0,
    yAngle: 0,
    zAngle: 0,
});
const visible = reactive({
    globalSetting: true,
    view: false,
    environment: false,
    guardrail: false,
    carton: false,
    turnoverBox: false,
    pallet: false,
    liftingStacker: false,
    singleDeepshelf: false,
    rollerConveyor: false,
    curvedRollerConveyor: false,
    roboticArm: false,
    textPrompt: false,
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
    randomOccupancyDialogVisible: false,
    virtualRef: null,// 新增，用于存储虚拟引用
    lastClickEvent: null,// 可选：存储上次点击的event,用于在popover外点击时关闭
});

// 悬浮框相关数据
const tooltip = reactive({
    visible: false,
    data: {},
    x: 0,
    y: 0
});

// 动作记录相关数据
const actionRecords = reactive({
    records: [], // 存储记录的动作
    counter: 0,  // 动作计数器
});

// 本地历史动作组数据
const localHistoricalActionGroups = reactive({
    groups: {}, // 存储本地历史动作组
});

// 拖动相关变量
let draggedRecord = null;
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
    textPrompt: {
        paramKeys: [
            'text', 'fontSize', 'fontColor', 'xAngle', 'yAngle', 'zAngle',
        ]
    },
    guardrail: {
        paramKeys: [
            'lowerColumnHeight', 'upperColumnHeight', 'guardrailWidth', 'guardrailAngle', 'guardrailColor',
        ]
    },
    pallet: {
        paramKeys: [
            'palletWidth', 'palletLength', 'palletHeight', 'palletAngle', 'materialType',
        ]
    },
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
            'liftTransferFlag', 'liftTransferFlagUUid', 'liftTransferNum', 'liftTransferSequence',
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
            'bracketHeight', 'upperArmHeight', 'J4AxisHeight', 'endEffectorHeight',
            'initialJ1AxisAngle', 'initialJ2AxisAngle', 'initialJ3AxisAngle', 'initialJ4AxisAngle', 'initialJ5AxisAngle', 'initialJ6AxisAngle',
            'actionGroup'
        ]
    },
};
// 使用shallowRef只监听顶层属性变化
const dialogEquipmentData = shallowRef({});

// 监听allRoute变化，更新全局变量
watch(
    () => allRoute.value,
    (newAllRoute) => {
        setAllRoute(newAllRoute);
    },
    { deep: true }
);

let scene, camera, renderer, utils, dragControls, currentEquipment, selectedMesh, globalClickListener, physics;
const performanceMonitor = ref(null);

const draggableObjects = [];

const onTreeNodeDragStart = (item, event) => {
    event.dataTransfer.setData('equipmentType', item.data.type);
};

// 拖拽生成设备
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
    }
};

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
        currentEquipment = null;
    }
};

// 移除全局高亮材质，使用更高效的高亮方式

// 高光效果显示,并显示对应面板并同步设备属性值
function selectEquipment(group) {
    // 清除之前的选中状态
    clearSelection();

    const equipmentInstance = group.__equipmentInstance;

    // 设置当前选中设备
    currentEquipment = equipmentInstance;
    currentEquipment._isSelected = true;

    // 修复：确保所有子mesh都能被正确高亮和恢复
    let highlightedMeshes = [];
    
    // 遍历所有子mesh，记录需要高亮的mesh
    group.traverse((child) => {
        if (child.isMesh) {
            highlightedMeshes.push(child);
        }
    });
    
    // 高亮显示
    highlightedMeshes.forEach((child) => {
        // 保存原始材质，确保每次都能正确恢复
        child.userData.originalMaterial = child.material;
        
        // 使用简单可靠的高亮方式：直接替换为高亮材质
        // 这种方式虽然性能稍差，但能确保所有材质都能正确恢复
        child.material = new THREE.MeshBasicMaterial({
            color: 0x00ffff,
            transparent: true,
            opacity: 0.3,
            side: THREE.DoubleSide
        });
    });
    
    // 保存需要高亮的mesh，以便后续恢复
    group.userData.highlightedMeshes = highlightedMeshes;
    
    selectedMesh = group;

    // 根据设备类型显示对应面板
    const equipmentType = group.name;

    // 全部隐藏（优化：使用for...in循环，比Object.keys().forEach更快）
    for (const key in visible) {
        visible[key] = false;
    }
    visible.globalSetting = true; // 未知设备显示全局设置


    // 显示对应面板并同步设备属性值
    switch (equipmentType) {
        case 'textPrompt':
            // 同步文本提示的属性值
            if (currentEquipment instanceof TextPrompt) {
                textPrompt.fontSize = currentEquipment.options.fontSize / 50;
                textPrompt.xAngle = currentEquipment.xAngle;
                textPrompt.yAngle = currentEquipment.yAngle;
                textPrompt.zAngle = currentEquipment.zAngle;
            }
            visible.textPrompt = true;
            break;
        case 'carton':
            // 同步纸箱的属性值
            if (currentEquipment instanceof Carton) {
                carton.length = currentEquipment.cartonLength;
                carton.width = currentEquipment.cartonWidth;
                carton.height = currentEquipment.cartonHeight;
                carton.angle = currentEquipment.cartonAngle;
            }
            visible.carton = true;
            break;
        case 'guardrail':
            // 同步护栏的属性值
            if (currentEquipment instanceof Guardrail) {
                guardrail.lowerColumnHeight = currentEquipment.lowerColumnHeight;
                guardrail.upperColumnHeight = currentEquipment.upperColumnHeight;
                guardrail.guardrailWidth = currentEquipment.guardrailWidth;
                guardrail.guardrailAngle = currentEquipment.guardrailAngle;
            }
            visible.guardrail = true;
            break;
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
                roboticArm.J1AxisAngle = currentEquipment._axisAngles.J1AxisAngle; // 更新肩关节角度
                roboticArm.J2AxisAngle = currentEquipment._axisAngles.J2AxisAngle; // 更新肘关节角度
                roboticArm.J3AxisAngle = currentEquipment._axisAngles.J3AxisAngle; // 更新手腕角度
                roboticArm.J4AxisAngle = currentEquipment._axisAngles.J4AxisAngle; // 更新小轴角度
                roboticArm.J5AxisAngle = currentEquipment._axisAngles.J5AxisAngle; // 更新小轴角度
                roboticArm.J6AxisAngle = currentEquipment._axisAngles.J6AxisAngle; // 更新小轴角度
                roboticArm.bracketHeight = currentEquipment.bracketHeight; // 更新机械臂基座长度
                roboticArm.baseHeight = currentEquipment.baseHeight; // 更新机械臂基座长度
                roboticArm.upperArmsFrustumBottomWidth = currentEquipment.upperArmsFrustumBottomWidth; // 更新机械臂长度
                roboticArm.lowerArmHeight = currentEquipment.lowerArmHeight; // 更新小臂长度
                roboticArm.endEffectorHeight = currentEquipment.endEffectorHeight; // 更新末端执行器长度
            }
            visible.roboticArm = true;
            syncHistoricalActionGroups(); // 同步历史动作组到本地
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
        
        // 修复：确保所有高亮mesh都能被正确恢复
        const highlightedMeshes = selectedMesh.userData.highlightedMeshes || [];
        highlightedMeshes.forEach((child) => {
            if (child.isMesh && child.userData.originalMaterial) {
                // 恢复原始材质
                child.material = child.userData.originalMaterial;
                // 清除原始材质引用，确保下次高亮时能正确保存
                delete child.userData.originalMaterial;
            }
        });
        
        // 清除高亮记录
        delete selectedMesh.userData.highlightedMeshes;
    }
    selectedMesh = null;

    // 隐藏属性面板或显示全局设置（优化：使用for...in循环，比Object.keys().forEach更快）
    for (const key in visible) {
        visible[key] = false;
    }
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

                utils.loadShelfFromJSON(physics, scene, sceneData.equipmentList, draggableObjects);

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
        case 'textPrompt':
            // 弹出输入框让用户输入文本
            ElMessageBox.prompt('请输入文本提示内容', '添加文本提示', {
                confirmButtonText: '确定',
                cancelButtonText: '取消',
                inputPlaceholder: '请输入文本内容',
            }).then(({ value }) => {
                // 创建文本提示实例
                let textEquipment = new TextPrompt(value, scene);
                
                // 移除自动添加到场景的代码，由这里统一处理
                if (textEquipment.group.parent) {
                    textEquipment.group.parent.remove(textEquipment.group);
                }
                
                textEquipment.group.position.copy(position);

                // 添加到场景
                scene.add(textEquipment.group);

                // 将设备实例绑定到group上
                textEquipment.group.__equipmentInstance = textEquipment;

                // 更新可拖拽对象列表
                draggableObjects.push(textEquipment.group);

                // 重新初始化 DragControls
                if (dragControls) {
                    dragControls.dispose(); // 销毁旧的 DragControls
                }
                dragControls = new DragControls(draggableObjects, camera, renderer.domElement);
                dragControls.transformGroup = true;

                dragControls.enabled = !view.lock;
                
                // 保存当前设备实例，用于后续键盘控制
                currentEquipment = textEquipment;
            }).catch(() => {
                // 取消添加文本提示
                ElMessage.info('已取消添加文本提示');
            });
            break;
        case 'guardrail':
            equipment = new Guardrail(scene);
            break;
        case 'carton':
            equipment = new Carton(scene);
            break;
        case 'turnoverBox':
            equipment = new TurnoverBox(scene);
            break
        case 'pallet':
            equipment = new Pallet(scene);
            break;
        case 'liftingStacker':
            equipment = new LiftingStacker(scene);
            break;
        case 'singleDeepShelf':
            equipment = new SingleDeepShelf(scene);
            break;
        case 'palletShelf':
            equipment = new PalletShelf(scene);
            break;
        case 'partitionShelf':
            equipment = new PartitionShelf(scene);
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
    visible.globalSetting = true;
    if (node.isLeaf) {
        if (node.type === 'view') {
            visible.view = true;
        }
        if (node.type === 'environment') {
            visible.environment = true;
        }
        if (node.type === 'guardrail') {
            visible.guardrail = true;
        }
        if (node.type === 'carton') {
            visible.carton = true;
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
            syncHistoricalActionGroups(); // 同步历史动作组到本地
        }
        if (node.type === 'textPrompt') {
            visible.textPrompt = true;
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

// 计算当前鼠标位置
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

// 记录机械臂当前动作
function recordAction() {
    actionRecords.counter++;
    const newRecord = {
        id: actionRecords.counter,
        J1AxisAngle: roboticArm.J1AxisAngle,
        J2AxisAngle: roboticArm.J2AxisAngle,
        J3AxisAngle: roboticArm.J3AxisAngle,
        J4AxisAngle: roboticArm.J4AxisAngle,
        J5AxisAngle: roboticArm.J5AxisAngle,
        J6AxisAngle: roboticArm.J6AxisAngle,
        equipmentId: currentEquipment?.equipmentId,
        delay: 0.5, // 默认延时为0.5秒
    };
    actionRecords.records.push(newRecord);
    updateActionNames(); // 更新名称以确保编号正确
}

// 更新动作记录名称，保持编号连续性
function updateActionNames() {
    // 按equipmentId分组记录
    const recordsByEquipment = actionRecords.records.reduce((groups, record) => {
        const equipmentId = record.equipmentId;
        if (!groups[equipmentId]) {
            groups[equipmentId] = [];
        }
        groups[equipmentId].push(record);
        return groups;
    }, {});
    
    // 对每个分组内的记录保持当前顺序进行独立编号
    for (const equipmentId in recordsByEquipment) {
        // 直接使用当前数组的顺序，不进行额外排序，尊重拖拽排序结果
        recordsByEquipment[equipmentId].forEach((record, index) => {
            record.name = `动作${index + 1}`;
        });
    }
}

// 删除动作记录
function deleteRecord(recordId) {
    const index = actionRecords.records.findIndex(record => record.id === recordId);
    if (index !== -1) {
        actionRecords.records.splice(index, 1);
        updateActionNames(); // 更新剩余记录的名称
    }
}

// 加载动作记录到机械臂
function loadAction(record) {
    if (currentEquipment instanceof RoboticArm) {
        let delay = 0;
        if (record.id == 1) {
            resetToInitialPose();
            delay = 2;
        }
        const actionSequence = [
            { type: 'pose', pose: { 
                J1AxisAngle: record.J1AxisAngle, 
                J2AxisAngle: record.J2AxisAngle, 
                J3AxisAngle: record.J3AxisAngle, 
                J4AxisAngle: record.J4AxisAngle, 
                J5AxisAngle: record.J5AxisAngle, 
                J6AxisAngle: record.J6AxisAngle 
            }, duration: 2, delay: delay },
        ];
        currentEquipment.gsapComplexAction(actionSequence);
        roboticArm.J1AxisAngle = record.J1AxisAngle;
        roboticArm.J2AxisAngle = record.J2AxisAngle;
        roboticArm.J3AxisAngle = record.J3AxisAngle;
        roboticArm.J4AxisAngle = record.J4AxisAngle;
        roboticArm.J5AxisAngle = record.J5AxisAngle;
        roboticArm.J6AxisAngle = record.J6AxisAngle;
    }
}

// 拖动开始
function onDragStart(record) {
    draggedRecord = record;
}

// 拖动结束，处理排序
function onActionRecordDrop(event, targetRecord) {
    if (!draggedRecord) return;
    
    const draggedIndex = actionRecords.records.findIndex(r => r.id === draggedRecord.id);
    const targetIndex = actionRecords.records.findIndex(r => r.id === targetRecord.id);
    
    if (draggedIndex !== -1 && targetIndex !== -1 && draggedIndex !== targetIndex) {
        // 从原位置移除
        actionRecords.records.splice(draggedIndex, 1);
        // 插入到新位置
        actionRecords.records.splice(targetIndex, 0, draggedRecord);
        updateActionNames(); // 更新排序后的记录名称
    }
    
    draggedRecord = null;
}

// 显示悬浮框
function showTooltip(record, event) {
    // 检查鼠标是否悬浮在删除按钮上，如果是则不显示悬浮框
    if (event.target.matches('.delete-btn') || event.target.closest('.delete-btn')) {
        return;
    }
    
    tooltip.data = {
        J1AxisAngle: record.J1AxisAngle,
        J2AxisAngle: record.J2AxisAngle,
        J3AxisAngle: record.J3AxisAngle,
        J4AxisAngle: record.J4AxisAngle,
        J5AxisAngle: record.J5AxisAngle,
        J6AxisAngle: record.J6AxisAngle,
    };
    // 设置悬浮框位置（鼠标位置稍微偏移，避免遮挡）
    tooltip.x = event.clientX + 10;
    tooltip.y = event.clientY + 10;
    tooltip.visible = true;
}

// 隐藏悬浮框
function hideTooltip() {
    tooltip.visible = false;
}

// 回到初始姿态
function resetToInitialPose() {
    if (currentEquipment instanceof RoboticArm) {
        const actionSequence = [
            { type: 'pose', pose: { 
                J1AxisAngle: currentEquipment.initialJ1AxisAngle, 
                J2AxisAngle: currentEquipment.initialJ2AxisAngle, 
                J3AxisAngle: currentEquipment.initialJ3AxisAngle, 
                J4AxisAngle: currentEquipment.initialJ4AxisAngle, 
                J5AxisAngle: currentEquipment.initialJ5AxisAngle, 
                J6AxisAngle: currentEquipment.initialJ6AxisAngle 
            }, duration: 2, delay: 0 },
        ];
        currentEquipment.gsapComplexAction(actionSequence);
        currentEquipment._axisAngles.J1AxisAngle = currentEquipment.initialJ1AxisAngle;
        currentEquipment._axisAngles.J2AxisAngle = currentEquipment.initialJ2AxisAngle;
        currentEquipment._axisAngles.J3AxisAngle = currentEquipment.initialJ3AxisAngle;
        currentEquipment._axisAngles.J4AxisAngle = currentEquipment.initialJ4AxisAngle;
        currentEquipment._axisAngles.J5AxisAngle = currentEquipment.initialJ5AxisAngle;
        currentEquipment._axisAngles.J6AxisAngle = currentEquipment.initialJ6AxisAngle;
        roboticArm.J1AxisAngle = currentEquipment.initialJ1AxisAngle;
        roboticArm.J2AxisAngle = currentEquipment.initialJ2AxisAngle;
        roboticArm.J3AxisAngle = currentEquipment.initialJ3AxisAngle;
        roboticArm.J4AxisAngle = currentEquipment.initialJ4AxisAngle;
        roboticArm.J5AxisAngle = currentEquipment.initialJ5AxisAngle;
        roboticArm.J6AxisAngle = currentEquipment.initialJ6AxisAngle;
    } else {
        console.warn('Current equipment is not a RoboticArm.');
    }
}

// 设置机械臂初始姿态
function setInitialPose() {
      ElMessageBox.confirm(
        '是否确认重置该机械臂初始姿态？',
        '初始姿态重置',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning',
        }
      ).then(() => {
            if (currentEquipment instanceof RoboticArm) {
                currentEquipment.initialJ1AxisAngle = roboticArm.J1AxisAngle;
                currentEquipment.initialJ2AxisAngle = roboticArm.J2AxisAngle;
                currentEquipment.initialJ3AxisAngle = roboticArm.J3AxisAngle;
                currentEquipment.initialJ4AxisAngle = roboticArm.J4AxisAngle;
                currentEquipment.initialJ5AxisAngle = roboticArm.J5AxisAngle;
                currentEquipment.initialJ6AxisAngle = roboticArm.J6AxisAngle;
                currentEquipment.update(); // 调用 update 方法
            } else {
                console.warn('Current equipment is not a MechanicalArm.');
            }
          ElMessage({
            type: 'success',
            message: '初始姿态重置成功',
          })
        })
        .catch(() => {
          ElMessage({
            type: 'info',
            message: '撤销当次修改',
          })
        })
}

// 计算两个角度之间的差值（考虑最短路径）
function calculateAngleDiff(currentAngle, targetAngle) {
    let diff = targetAngle - currentAngle;
    // 确保差值在 -180 到 180 之间（最短路径）
    while (diff > 180) diff -= 360;
    while (diff < -180) diff += 360;
    return Math.abs(diff);
}

// 计算动作序列中每个动作的动画时长
function calculateActionDuration(record, currentAngles) {
    const joints = ['J1', 'J2', 'J3', 'J4', 'J5', 'J6'];
    let maxAngleDiff = 0;
    
    for (const joint of joints) {
        const currentAngle = currentAngles[`${joint}AxisAngle`] || 0;
        const targetAngle = record[`${joint}AxisAngle`] || 0;
        const angleDiff = calculateAngleDiff(currentAngle, targetAngle);
        if (angleDiff > maxAngleDiff) {
            maxAngleDiff = angleDiff;
        }
    }
    
    // 基础时长 0.5秒 + 每度 0.02秒，最长不超过 5 秒
    const duration = Math.min(0.5 + maxAngleDiff * 0.02, 5);
    return duration;
}

// 播放记录中的动作
function playRecordedActions() {
    if (actionRecords.records.length === 0) {
        ElMessage({
            type: 'warning',
            message: '暂无动作,无法播放',
        });
        return;
    }
    // 过滤出当前机械臂的动作记录
    const currentArmRecords = actionRecords.records.filter(record => record.equipmentId === currentEquipment?.equipmentId);
    const actionSequence = [];
    const currentAngles = currentEquipment?._axisAngles || { J1AxisAngle: 0, J2AxisAngle: 0, J3AxisAngle: 0, J4AxisAngle: 0, J5AxisAngle: 0, J6AxisAngle: 0 };
    
    for (const record of currentArmRecords) {
        const duration = calculateActionDuration(record, currentAngles);

        actionSequence.push({
            type: 'pose', pose: { 
                J1AxisAngle: record.J1AxisAngle, 
                J2AxisAngle: record.J2AxisAngle, 
                J3AxisAngle: record.J3AxisAngle, 
                J4AxisAngle: record.J4AxisAngle, 
                J5AxisAngle: record.J5AxisAngle, 
                J6AxisAngle: record.J6AxisAngle 
            }, duration: duration, delay: record.delay || 0
        });
        
        // 更新当前角度，为下一个动作计算做准备
        currentAngles.J1AxisAngle = record.J1AxisAngle;
        currentAngles.J2AxisAngle = record.J2AxisAngle;
        currentAngles.J3AxisAngle = record.J3AxisAngle;
        currentAngles.J4AxisAngle = record.J4AxisAngle;
        currentAngles.J5AxisAngle = record.J5AxisAngle;
        currentAngles.J6AxisAngle = record.J6AxisAngle;
    }
    
    // 循环结束后一次性执行所有动作
    if (actionSequence.length > 0) {
        currentEquipment.gsapComplexAction(actionSequence);
    }
}

// 同步历史动作组到本地
function syncHistoricalActionGroups() {
    // 从currentEquipment同步历史动作组到本地
    if (currentEquipment && currentEquipment.group && currentEquipment.group.userData && currentEquipment.group.userData.actionGroup) {
        localHistoricalActionGroups.groups = {...currentEquipment.group.userData.actionGroup};
    }
}

// 删除历史动作组
function deleteHistoricalActionGroup(key) {
    // 从本地历史动作组中删除
    if (localHistoricalActionGroups && localHistoricalActionGroups.groups && localHistoricalActionGroups.groups[key]) {
        delete localHistoricalActionGroups.groups[key];
        console.log(`历史动作组：${key} 已从本地删除`);
    }
    
    ElMessage({
        type: 'success',
        message: `历史动作组：${key} 已删除`,
    })
}

// 加载指定的历史动作组
function loadHistoricalActionGroup(key) {
    if (localHistoricalActionGroups && localHistoricalActionGroups.groups && localHistoricalActionGroups.groups[key]) {
        const historicalActionGroup = localHistoricalActionGroups.groups[key];
        if (historicalActionGroup) {
            // 清空当前动作记录
            actionRecords.records = [];
            
            // 加载历史动作组中的动作
            for (const record of historicalActionGroup) {
                // 为每个历史动作创建新记录
                actionRecords.counter++;
                actionRecords.records.push({
                    id: actionRecords.counter,
                    name: `动作${actionRecords.records.length + 1}`,
                    J1AxisAngle: record.J1AxisAngle,
                    J2AxisAngle: record.J2AxisAngle,
                    J3AxisAngle: record.J3AxisAngle,
                    J4AxisAngle: record.J4AxisAngle,
                    J5AxisAngle: record.J5AxisAngle,
                    J6AxisAngle: record.J6AxisAngle,
                    equipmentId: currentEquipment?.equipmentId,
                    delay: record.delay || 0
                });
            }
            
            ElMessage.success(`已加载历史动作组: ${key}`);
        }
    }
}

// 保存当前动作组
function saveActionGroup() {
    const currentArmRecords = actionRecords.records.filter(record => record.equipmentId === currentEquipment?.equipmentId);
    if (currentArmRecords.length === 0) {
        ElMessage({
            type: 'warning',
            message: '当前机械臂没有记录的动作,无法保存',
        });
        return;
    }
    ElMessageBox.prompt('请输入该动作组名称', '提示', {
        confirmButtonText: '保存',
        cancelButtonText: '撤销',
    })
    .then(({ value }) => {
        // 检查本地历史动作组中是否存在相同设备编号的相同名称动作组
        const currentEquipmentId = currentEquipment?.equipmentId;
        let isDuplicate = false;
        
        if (localHistoricalActionGroups.groups[value] && currentEquipmentId) {
            // 检查现有动作组的第一个记录的设备编号是否与当前设备编号相同
            const existingGroup = localHistoricalActionGroups.groups[value];
            if (existingGroup.length > 0 && existingGroup[0].equipmentId === currentEquipmentId) {
                isDuplicate = true;
            }
        }
        
        if (isDuplicate) {
            // 弹出选择框，让用户选择重写或重命名
            ElMessageBox.confirm(
                `设备 ${currentEquipmentId} 的动作组 "${value}" 已存在，您想重写还是重命名？`,
                '动作组已存在',
                {
                    confirmButtonText: '重写',
                    cancelButtonText: '重命名',
                    type: 'warning',
                }
            )
            .then(() => {
                // 用户选择重写
                saveActionGroupWithName(value);
            })
            .catch(() => {
                // 用户选择重命名，重新弹出输入框
                ElMessageBox.prompt('请输入新的动作组名称', '重命名', {
                    confirmButtonText: '保存',
                    cancelButtonText: '撤销',
                })
                .then(({ value: newName }) => {
                    saveActionGroupWithName(newName);
                })
                .catch(() => {
                    ElMessage({
                        type: 'info',
                        message: '撤销保存',
                    });
                });
            });
        } else {
            // 不存在重复，直接保存
            saveActionGroupWithName(value);
        }
    })
    .catch(() => {
        ElMessage({
            type: 'info',
            message: '撤销保存',
        });
    });
    
    // 保存动作组的辅助函数
    function saveActionGroupWithName(name) {
        // 保存到本地历史动作组
        localHistoricalActionGroups.groups[name] = [...currentArmRecords]; // 创建深拷贝
        
        // 确保currentEquipment中也有对应的历史动作组结构
        if (currentEquipment && currentEquipment.group && currentEquipment.group.userData) {
            if (!currentEquipment.group.userData.actionGroup) {
                currentEquipment.group.userData.actionGroup = {};
            }
            
            // 将新的动作组添加到currentEquipment
            currentEquipment.group.userData.actionGroup[name] = [...currentArmRecords];
        }
        ElMessage({
            type: 'success',
            message: `动作组：${name},保存成功`,
        });
    }
}

// 保存当前动作组列表
function saveRecordedActions() {

    ElMessageBox.confirm(
        '确认保存所有动作组列表到当前设备吗？',
        '注意',
        {
        confirmButtonText: '保存',
        cancelButtonText: '撤销',
        type: 'warning',
        }
    )
        .then(() => {
        if (currentEquipment && currentEquipment.group && currentEquipment.group.userData) {
            // 确保actionGroup存在
            if (!currentEquipment.group.userData.actionGroup) {
                currentEquipment.group.userData.actionGroup = {};
            }
            
            // 将本地历史动作组统一保存到currentEquipment
            currentEquipment.group.userData.actionGroup = {...localHistoricalActionGroups.groups};
        }
        ElMessage({
            type: 'success',
            message: '所有动作组列表已保存到当前设备',
        })
        })
        .catch(() => {
        ElMessage({
            type: 'info',
            message: '撤销保存',
        })
        })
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
            allRoute: [], // 保存所有路线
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

        // 保存所有路线
        if (allRoute.value.length > 0) {
            sceneData.allRoute = [...allRoute.value];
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
        // const blob = new Blob([JSON.stringify(sceneData, null, 2)], { type: 'application/json' });
        const blob = new Blob([JSON.stringify(sceneData)], { type: 'application/json' });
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
    reader.onload = async (event) => {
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
            // utils.changeGridDivisions(sceneData.grid[0].size);
            utils.changeGridSize(sceneData.grid[0].size, sceneData.grid[0].divisions);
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

        // 加载所有路线
        if (Array.isArray(sceneData.allRoute) && sceneData.allRoute.length > 0) {
           allRoute.value = [...sceneData.allRoute];
        }

        // 显示进度条
        loading.value.show = true;
        loading.value.progress = 0;
        loading.value.text = '正在加载设备...';

        // 递归加载设备，添加进度回调
        await utils.loadShelfFromJSON(physics, scene, sceneData.equipmentList, draggableObjects, (progress) => {
            loading.value.progress = Math.round(progress);
            loading.value.text = '正在加载设备...';
        });

        // 加载完成
        loading.value.show = false;
        ElMessage.success('场景加载成功！');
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

// 修改阻尼效果
function changeEnableDamping() {
    if (renderer) {
        renderer.setEnableDamping(view.enableDamping);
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

// 修改网格尺寸
function changeGridSize() {
    utils.changeGridSize(environment.gridSize, environment.gridDivisions);
}

// 修改网格细分
function changeGridDivisions() {
    utils.changeGridDivisions(environment.gridDivisions);
}

// 动态开关坐标轴辅助器
function changeAxesHelper() {
    utils.toggleAxesHelper();
}

// 动态开关网格辅助工具
function changeGridHelper() {
    utils.toggleGridHelper();
}

// 动态开关地面辅助工具
function changeGroundHelper() {
    utils.toggleGroundHelper();
}

// 修改护栏参数
function changeGuardrailParam() {
    if (currentEquipment instanceof Guardrail) {
        currentEquipment.lowerColumnHeight = guardrail.lowerColumnHeight; // 更新下列高度
        currentEquipment.upperColumnHeight = guardrail.upperColumnHeight; // 更新上列高度
        currentEquipment.guardrailWidth = guardrail.guardrailWidth; // 更新宽度
        currentEquipment.guardrailAngle = guardrail.guardrailAngle; // 更新角度
        currentEquipment.guardrailColor = guardrail.guardrailColor; // 更新颜色
        currentEquipment.update(); // 调用 update 方法
    }
}

// 修改纸箱参数
function changeCartonParam() {
    if (currentEquipment instanceof Carton) {
        currentEquipment.cartonLength = carton.length; // 更新长度
        currentEquipment.cartonWidth = carton.width; // 更新宽度
        currentEquipment.cartonHeight = carton.height; // 更新高度
        currentEquipment.cartonAngle = carton.angle; // 更新角度
        currentEquipment.update(); // 调用 update 方法
    }
}

// 修改周转箱参数
function changeTurnoverBoxParam() {
    if (currentEquipment instanceof TurnoverBox) {
        currentEquipment.boxHeight = turnoverBox.height; // 更新高度
        currentEquipment.boxLength = turnoverBox.length; // 更新长度
        currentEquipment.boxWidth = turnoverBox.width; // 更新宽度
        currentEquipment.turnoverBoxAngle = turnoverBox.angle; // 更新角度
        currentEquipment.turnoverBoxColor = turnoverBox.color; // 更新颜色
        currentEquipment.update(); // 调用 update 方法
    }
}

// 修改托盘参数
function changePalletParam() {
    if (currentEquipment instanceof Pallet) {
        currentEquipment.palletLength = pallet.length; // 更新长度
        currentEquipment.palletWidth = pallet.width; // 更新宽度
        currentEquipment.palletHeight = pallet.height; // 更新高度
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

// 修改堆垛机参数
function changeLiftingStackerParam() {
    if (currentEquipment instanceof LiftingStacker) {
        currentEquipment.railLength = liftingStacker.length; // 更新导轨长度
        currentEquipment.stackerHeight = liftingStacker.height; // 更新高度
        // currentEquipment.platformLength = liftingStacker.platformLength; // 更新载货台长度
        // currentEquipment.platformWidth = liftingStacker.platformWidth; // 更新载货台宽度
        // currentEquipment.forkExtensionLength = liftingStacker.forkExtensionLength; // 更新货叉伸缩长度
        currentEquipment.stackerAngle = liftingStacker.stackerAngle; // 更新堆垛机角度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a LiftingStacker.');
    }
}

// 修改单深位立库库位参数
function changeSingleDeepShelfParam() {
    if (currentEquipment instanceof SingleDeepShelf) {
        currentEquipment.storageHeight = singleDeepShelf.height; // 更新高度
        currentEquipment.storageLength = singleDeepShelf.length; // 更新长度
        currentEquipment.storageWidth = singleDeepShelf.width; // 更新深度
        currentEquipment.storageLevel = singleDeepShelf.level; // 更新层数
        currentEquipment.singleDeepShelfAngle = singleDeepShelf.singleDeepShelfAngle; // 更新角度
        currentEquipment.params.aisleInterval = singleDeepShelf.aisleInterval; // 更新间距
        currentEquipment.params.shelvesColumn = singleDeepShelf.column; // 更新列数
        currentEquipment.params.shelvesDepth = singleDeepShelf.depth; // 更新深度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a SingleDeepShelf.');
    }
}

function showChangeGuardrailView() {
    guardrailProperty.showView = !guardrailProperty.showView;
}

// 修改输送线护栏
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

// 撤销输送线护栏的修改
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
function changeRollerConveyorParam() {
    if (currentEquipment instanceof RollerConveyor) {
        currentEquipment.conveyorLength = rollerConveyor.length; // 更新长度
        currentEquipment.conveyorWidth = rollerConveyor.width; // 更新宽度
        currentEquipment.conveyorHeight = rollerConveyor.height; // 更新高度
        currentEquipment.conveyorAngle = rollerConveyor.angle; // 更新高度
        currentEquipment.drumRadius = rollerConveyor.drumRadius; // 更新滚筒半径
        currentEquipment.guardrailColor = rollerConveyor.guardrailColor; // 更新护栏颜色
        currentEquipment.liftTransferFlag = rollerConveyor.liftTransferFlag; // 调用 update 方法
        currentEquipment.liftTransferNum = rollerConveyor.liftTransferNum; // 更新顶升移栽数量
        currentEquipment.liftTransferSequence = rollerConveyor.liftTransferSequence; // 更新顶升移栽位置
        currentEquipment.update(); // 调用 update 方法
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

// 修改滚筒输送线（带拐弯）参数
function changeCurvedRollerConveyorCurveParam() {
    if (currentEquipment instanceof CurvedRollerConveyor) {
        currentEquipment.curveRadius = curvedRollerConveyor.curveRadius; // 更新转弯半径
        currentEquipment.angle = curvedRollerConveyor.curveAngle; // 更新转弯角度
        currentEquipment.conveyorWidth = curvedRollerConveyor.width; // 更新宽度
        currentEquipment.conveyorHeight = curvedRollerConveyor.height; // 更新高度
        currentEquipment.conveyorAngle = curvedRollerConveyor.angle; // 更新角度
        currentEquipment.drumRadius = curvedRollerConveyor.drumRadius; // 更新滚筒半径
        currentEquipment.guardrailColor = curvedRollerConveyor.guardrailColor; // 更新护栏颜色
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a CurvedRollerConveyor.');
    }
}

// 修改机械臂参数
function changeRoboticArmParams() {
    if (currentEquipment instanceof RoboticArm) {
        currentEquipment.bracketHeight = roboticArm.bracketHeight; // 更新机械臂支架高度
        currentEquipment.upperArmHeight = roboticArm.upperArmHeight; // 更新机械臂大臂长度
        currentEquipment.J4AxisHeight = roboticArm.J4AxisHeight; // 更新机械臂小臂长度
        currentEquipment.endEffectorHeight = roboticArm.endEffectorHeight; // 更新机械臂末端执行器长度
        currentEquipment.roboticArmColor = roboticArm.roboticArmColor; // 更新机械臂颜色
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a MechanicalArm.');
    }
}

// 修改机械臂角度
function changeRoboticArmAngle() {
    if (currentEquipment instanceof RoboticArm) {
        currentEquipment.rotateJ1Axis(roboticArm.J1AxisAngle); // 更新机械臂J1轴角度
        currentEquipment.rotateJ2Axis(roboticArm.J2AxisAngle); // 更新机械臂J2轴角度
        currentEquipment.rotateJ3Axis(roboticArm.J3AxisAngle); // 更新机械臂J3轴角度
        currentEquipment.rotateJ4Axis(roboticArm.J4AxisAngle); // 更新机械臂J4轴角度
        currentEquipment.rotateJ5Axis(roboticArm.J5AxisAngle); // 更新机械臂J5轴角度
        currentEquipment.rotateJ6Axis(roboticArm.J6AxisAngle); // 更新机械臂J6轴角度
    } else {
        console.warn('Current equipment is not a RoboticArm.');
    }
}

// 修改文字提示参数
function changeTextPromptParams() {
    if (currentEquipment instanceof TextPrompt) {
        currentEquipment.options.fontSize = textPrompt.fontSize * 50; // 更新文字提示字体大小
        currentEquipment.xAngle = textPrompt.xAngle; // 更新文字提示X轴角度
        currentEquipment.yAngle = textPrompt.yAngle; // 更新文字提示Y轴角度
        currentEquipment.zAngle = textPrompt.zAngle; // 更新文字提示Z轴角度
        currentEquipment.update(); // 调用 update 方法
    } else {
        console.warn('Current equipment is not a TextPrompt.');
    }
}

// 修改旋转速度
function changeRotateSpeed() {
    if (renderer) {
        renderer.setRotateSpeed(view.rotateSpeed);
    }
}

onMounted(() => {
    // 检测src目录下的JSON文件并自动加载
    try {
        // 使用Vite的import.meta.glob动态导入src目录下的所有JSON文件
        const jsonModules = import.meta.glob('../*.json', { eager: true });
        
        // 遍历所有导入的JSON文件
        for (const [path, module] of Object.entries(jsonModules)) {
            console.log(`Found JSON file: ${path}`);
            
            // 将JSON内容转换为File对象
            // const jsonContent = JSON.stringify(module.default, null, 2);
            const jsonContent = JSON.stringify(module.default);
            const blob = new Blob([jsonContent], { type: 'application/json' });
            const fileName = path.split('/').pop(); // 获取文件名
            const file = new File([blob], fileName, { type: 'application/json' });
            
            // 调用loadScene方法加载场景
            loadScene(file);
            break; // 只加载第一个找到的JSON文件
        }
    } catch (error) {
        console.log('No JSON files found in src directory or error loading files:', error);
    }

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
    
    // 设置全局场景和路由
    setScene(scene);
    setAllRoute(allRoute.value);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(10, 10, 10);
    camera.lookAt(0, 0, 0);

    renderer = new Renderer(scene, camera, 10);

    // 创建性能监控实例
    performanceMonitor.value = new PerformanceMonitor(renderer);

    utils = new Utils({
        scene,
        camera,
        renderer,
    })

    // 将ContainerManager实例传递给utils
    if (utils.setContainerManager) {
        utils.setContainerManager(cm);
    }

    // 将utils实例引用设置到renderer中，以便动画循环中调用第一人称控制器更新
    renderer.setUtils(utils)
    
    // 将utils实例暴露到window对象上，便于其他组件访问
    if (typeof window !== 'undefined') {
        window.utils = utils;
    }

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

    // 渲染循环，传递性能监控实例
    renderer.startAnimation(null, performanceMonitor.value);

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
/* 全局样式消除滑动条 */
:root {
    overflow: hidden;
}

body {
    margin: 0;
    padding: 0;
    overflow: hidden;
}

.loading-container {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: 9999;
    background-color: rgba(255, 255, 255, 0.95);
    padding: 30px;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    width: 400px;
    text-align: center;
}

.loading-text {
    margin-top: 15px;
    font-size: 16px;
    color: #606266;
}

.demo-panel {
    display: flex;
    align-items: left;
    justify-content: left;
    height: 100%;
}

.demo-canvas {
    flex: 1;
    display: flex;
    width: 100%;
    height: calc(100vh - 45px);
    overflow: hidden;
    margin: 0;
    padding: 0;
    align-items: left;
    justify-content: left;
    height: 100%;
}

.canvas-container {
    flex: 1;
    width: 100%;
    height: 100%;
    background: linear-gradient(to bottom, #9dd7eb, #e0f2fe);
    position: relative;
    margin: 0;
    padding: 0;
    overflow: hidden;
}

#c {
    width: 100% !important;
    height: 100% !important;
    display: block;
    margin: 0;
    padding: 0;
    position: absolute;
    top: 0;
    left: 0;
}
.splitter-container {
    height: 100vh;
    /* Set height to 100% of the viewport */
    box-shadow: var(--el-border-color-light) 0px 0px 10px;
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
.control-panel {
    position: absolute;
    top: 20px;
    right: 20px;
    background: rgba(255, 255, 255, 0.9);
    padding: 20px;
    border-radius: 8px;
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
    z-index: 10;
    min-width: 250px;
    max-width: 400px;
    max-height: 90vh;
    overflow-y: auto;
}

.control-panel h3 {
    margin: 0 0 15px 0;
    color: #333;
    font-size: 18px;
    text-align: center;
}
.control-panel button {
    position: absolute;
    top: 20px;
    left: 20px;
    padding: 10px 20px;
    background: #2196F3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    z-index: 10;
}

.control-panel button:hover {
    background: #0b7dda;
}

/* 按钮颜色定制 */
/* 重置动作组列表 - 绿色 */
.control-panel button.reset-action-group {
    background-color: #f57c00;
    color: white;
}

.control-panel button.reset-action-group:hover {
    background-color: #f57c00;
}

/* 保存动作组列表 - 绿色 */
.control-panel button.save-action-group {
    background-color: #4CAF50;
    color: white;
}

.control-panel button.save-action-group:hover {
    background-color: #388e3c;
}

.control-panel button {
    display: block;
    width: 100%;
    padding: 8px;
    background: #2196F3;
    color: white;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    font-size: 13px;
    transition: background 0.3s;
    margin-top: 8px;
    position: relative;
    top: auto;
    left: auto;
    z-index: auto;
}

.control-panel button:hover {
    background: #0b7dda;
}

/* 动作记录样式 */
.action-records {
    margin-top: 20px;
    padding: 15px;
    background: #fff;
    border-radius: 8px;
    border: 1px solid #e8e8e8;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
}

.action-records h4 {
    margin-top: 0;
    margin-bottom: 15px;
    color: #303133;
    font-size: 16px;
    font-weight: 600;
}

.record-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-height: 300px;
    overflow-y: auto;
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
}

/* 自定义滚动条 */
.record-list::-webkit-scrollbar {
    width: 6px;
}

.record-list::-webkit-scrollbar-track {
    background: #f1f1f1;
    border-radius: 3px;
}

.record-list::-webkit-scrollbar-thumb {
    background: #c1c1c1;
    border-radius: 3px;
}

.record-list::-webkit-scrollbar-thumb:hover {
    background: #a8a8a8;
}

.record-item {
    padding: 4px 8px;
    background: #fafafa;
    border: 1px solid #ebebeb;
    border-radius: 6px;
    cursor: move;
    transition: all 0.2s ease;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
    word-break: break-all;
    height: 42px;
    display: flex;
    align-items: center;
    overflow: hidden;
}

.record-item:hover {
    background: #f5f5f5;
    border-color: #dcdfe6;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    transform: translateY(-1px);
}

.record-item.dragging {
    opacity: 0.5;
    border-color: #409eff;
    background: #ecf5ff;
}

.record-header {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    gap: 8px;
    margin-bottom: 0;
    height: 30px;
    overflow: hidden;
    width: 100%;
}

.group-info {
    font-size: 12px;
    color: #606266;
    background: #f5f5f5;
    padding: 2px 6px;
    border-radius: 4px;
    border: 1px solid #e0e0e0;
}

.record-name {
    font-size: 12px;
    font-weight: 500;
    color: #303133;
    flex-grow: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 150px;
}

.record-name.highlighted {
    font-size: 15px;
    background: #ecf5ff;
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid #d9ecff;
}

.delay-input-container {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    margin-left: auto;
    justify-content: flex-end;
    width: 95px;
    flex-shrink: 0;
    white-space: nowrap;
}

.delay-input-container span {
    font-size: 12px;
    color: #606266;
}

.delay-input {
    width: 45px;
    padding: 2px 4px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    font-size: 11px;
    outline: none;
    transition: all 0.2s ease;
}

.delay-input:focus {
    border-color: #409eff;
    box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

.control-panel .delete-btn {
    width: 40px;
    min-width: 40px;
    display: inline-flex;
    background: #ff4d4f;
    color: white;
    border: none;
    padding: 3px 6px;
    border-radius: 4px;
    cursor: pointer;
    font-size: 11px;
    text-align: center;
    justify-content: center;
    flex-shrink: 0;
    line-height: 1;
    transition: all 0.2s ease;
    margin-top: 0;
}

.control-panel .delete-btn:hover {
    background: #ff7875;
    transform: none;
}

.record-details {
    display: none;
}

.record-details div {
    margin-bottom: 0;
    display: flex;
    justify-content: flex-start;
    align-items: center;
    flex-wrap: wrap;
}

.record-details div::after {
    content: attr(data-value) "°";
    font-weight: 500;
    color: #303133;
    margin-left: 10px;
}

/* 悬浮框样式 */
.tooltip {
    position: fixed;
    background: rgba(0, 0, 0, 0.85);
    color: white;
    padding: 10px 15px;
    border-radius: 6px;
    font-size: 12px;
    line-height: 1.4;
    z-index: 1000;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    pointer-events: none;
    max-width: 250px;
    word-wrap: break-word;
}

.tooltip div {
    margin-bottom: 4px;
}

.tooltip div:last-child {
    margin-bottom: 0;
}

.empty-records {
    padding: 4px 8px;
    text-align: center;
    color: #909399;
    font-size: 14px;
    background: #fafafa;
    border-radius: 6px;
    border: 1px dashed #e0e0e0;
    height: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
}
</style>