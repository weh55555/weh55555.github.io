<template>
  <div class="equipment-info-window">
    <div v-if="equipmentData" class="equipment-info-content">
      <div class="info-header">
        <font-awesome-icon :icon="['fa-solid', 'fa-cog']" />
        <h3>{{ equipmentTitle }}</h3>
      </div>
      
      <div class="info-body">
        <!-- 护栏参数 -->
        <div v-if="equipmentType === 'guardrail'" class="param-section">
          <div class="param-item">
            <label>下护栏高度:</label>
            <el-slider v-model="params.lowerColumnHeight" :min="1" :max="6" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>上护栏高度:</label>
            <el-slider v-model="params.upperColumnHeight" :min="5" :max="20" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>护栏宽度:</label>
            <el-slider v-model="params.guardrailWidth" :min="3" :max="15" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>护栏角度:</label>
            <el-slider v-model="params.guardrailAngle" :min="0" :max="360" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>护栏颜色:</label>
            <el-color-picker v-model="params.guardrailColor" @change="updateParams" />
          </div>
        </div>

        <!-- 纸箱参数 -->
        <div v-if="equipmentType === 'carton'" class="param-section">
          <div class="param-item">
            <label>纸箱长度:</label>
            <el-slider v-model="params.length" :min="1" :max="10" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>纸箱宽度:</label>
            <el-slider v-model="params.width" :min="1" :max="10" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>纸箱高度:</label>
            <el-slider v-model="params.height" :min="1" :max="6" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>纸箱角度:</label>
            <el-slider v-model="params.angle" :min="0" :max="360" :step="90" show-input size="small" @input="updateParams" />
          </div>
        </div>

        <!-- 周转箱参数 -->
        <div v-if="equipmentType === 'turnoverBox'" class="param-section">
          <div class="param-item">
            <label>周转箱高度:</label>
            <el-slider v-model="params.height" :min="1" :max="6" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>周转箱长度:</label>
            <el-slider v-model="params.length" :min="1" :max="10" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>周转箱宽度:</label>
            <el-slider v-model="params.width" :min="1" :max="10" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>周转箱角度:</label>
            <el-slider v-model="params.angle" :min="0" :max="360" :step="90" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>周转箱颜色:</label>
            <el-color-picker v-model="params.color" @change="updateParams" />
          </div>
        </div>

        <!-- 托盘参数 -->
        <div v-if="equipmentType === 'pallet'" class="param-section">
          <el-tabs v-model="activeTab" class="demo-tabs">
            <el-tab-pane label="参数" name="params">
              <div class="param-item">
                <label>托盘长度:</label>
                <el-slider v-model="params.length" :min="1" :max="20" :step="0.5" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>托盘宽度:</label>
                <el-slider v-model="params.width" :min="1" :max="20" :step="0.5" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>托盘高度:</label>
                <el-slider v-model="params.height" :min="1" :max="2" :step="0.1" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>托盘角度:</label>
                <el-slider v-model="params.angle" :min="0" :max="360" :step="1" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>托盘材质:</label>
                <el-select v-model="params.material" @change="updateParams" size="small">
                  <el-option label="木托盘" value="wood" />
                  <el-option label="塑料托盘" value="plastic" />
                </el-select>
              </div>
            </el-tab-pane>
            <el-tab-pane label="配置" name="config">
              <!-- 配置页签内容 -->
              <div class="param-item">
                <label>库位层数:</label>
                <el-input-number v-model="params.storageLevel" :min="1" :max="10" :step="1" size="small" @change="updateParams" />
              </div>
              <div class="param-item">
                <label>码垛方法:</label>
                <el-select v-model="params.stackingMethod" @change="updateParams" size="small">
                  <el-option label="重叠式" value="overlap" />
                  <el-option label="层叠式" value="aisle" />
                </el-select>
              </div>
              <div class="param-item">
                <label>码垛排数:</label>
                <el-input-number v-model="params.stackRows" :min="1" :max="10" :step="1" size="small" @change="updateParams" />
              </div>
              <div class="param-item">
                <label>码垛列数:</label>
                <el-input-number v-model="params.stackColumns" :min="1" :max="10" :step="1" size="small" @change="updateParams" />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <!-- 堆垛机参数 -->
        <div v-if="equipmentType === 'liftingStacker'" class="param-section">
          <div class="param-item">
            <label>堆垛机高度:</label>
            <el-slider v-model="params.height" :min="30" :max="80" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>导轨长度:</label>
            <el-slider v-model="params.length" :min="30" :max="120" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>载货台长度:</label>
            <el-slider v-model="params.platformLength" :min="5" :max="8" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>载货台宽度:</label>
            <el-slider v-model="params.platformWidth" :min="0.01" :max="0.2" :step="0.01" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>货叉伸缩长度:</label>
            <el-slider v-model="params.forkExtensionLength" :min="0" :max="5" :step="0.1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>堆垛机角度:</label>
            <el-slider v-model="params.stackerAngle" :min="0" :max="360" :step="1" show-input size="small" @input="updateParams" />
          </div>
        </div>

        <!-- 货架参数 -->
        <div v-if="equipmentType === 'singleDeepShelf' || equipmentType === 'ASRSShelf'" class="param-section">
          <div class="param-item">
            <label>库位高度:</label>
            <el-slider v-model="params.height" :min="3" :max="10" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>库位长度:</label>
            <el-slider v-model="params.length" :min="2" :max="10" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>库位宽度:</label>
            <el-slider v-model="params.width" :min="2" :max="10" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>库位层数:</label>
            <el-slider v-model="params.level" :min="1" :max="20" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>库位列数:</label>
            <el-slider v-model="params.column" :min="1" :max="25" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>库位深度:</label>
            <el-slider v-model="params.depth" :min="1" :max="5" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>巷道间距:</label>
            <el-slider v-model="params.aisleInterval" :min="1" :max="25" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>库位角度:</label>
            <el-slider v-model="params.angle" :min="0" :max="360" :step="1" show-input size="small" @input="updateParams" />
          </div>
        </div>

        <!-- 输送线参数 -->
        <div v-if="equipmentType === 'rollerConveyor'" class="param-section">
          <div class="param-item">
            <label>显示输送线支架:</label>
            <el-switch v-model="params.brackets" @update:model-value="updateParams" />
          </div>
          <div class="param-item">
            <label>显示输送线顶升移栽:</label>
            <el-switch v-model="params.liftTransferFlag" @update:model-value="updateParams" />
          </div>
          <div v-if="params.liftTransferFlag" class="param-item">
            <label>顶升移栽数量:</label>
            <el-slider v-model="params.liftTransferNum" :min="2" :max="5" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div v-if="params.liftTransferFlag" class="param-item">
            <label>顶升移栽位置:</label>
            <el-slider v-model="params.liftTransferSequence" :min="0" :max="20" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>输送线长度:</label>
            <el-slider v-model="params.conveyorLength" :min="4" :max="24" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>输送线宽度:</label>
            <el-slider v-model="params.conveyorWidth" :min="2" :max="8" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>输送线高度:</label>
            <el-slider v-model="params.conveyorHeight" :min="2" :max="8" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>输送线角度:</label>
            <el-slider v-model="params.conveyorAngle" :min="0" :max="360" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>滚筒半径:</label>
            <el-slider v-model="params.drumRadius" :min="0.2" :max="0.5" :step="0.02" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>护栏颜色:</label>
            <el-color-picker v-model="params.guardrailColor" @change="updateParams" />
          </div>
          <div class="param-item inline">
            <label>输送线护栏:</label>
            <div class="button-group">
              <el-button type="primary" size="small" @click="showGuardrailEditor = true">修改</el-button>
              <el-button size="small" @click="undoGuardrail">撤销</el-button>
            </div>
          </div>
          <div v-if="showGuardrailEditor" class="guardrail-editor">
            <div class="param-item">
              <label>选择护栏方向:</label>
              <el-select v-model="guardrailDirection" multiple placeholder="请选择">
                <el-option label="左" value="left" />
                <el-option label="右" value="right" />
              </el-select>
            </div>
            <div class="param-item">
              <label>中间往左:</label>
              <el-input-number v-model="guardrailLeft" :min="-12" :max="12" :step="0.5" size="small" step-strictly />
            </div>
            <div class="param-item">
              <label>中间往右:</label>
              <el-input-number v-model="guardrailRight" :min="-12" :max="12" :step="0.5" size="small" step-strictly />
            </div>
            <div class="param-item">
              <el-button type="primary" size="small" @click="changeGuardrailProperty">确定修改</el-button>
            </div>
          </div>
        </div>

        <!-- 滚筒输送线(拐弯)参数 -->
        <div v-if="equipmentType === 'curvedRollerConveyor'" class="param-section">
          <div class="param-item">
            <label>转弯半径:</label>
            <el-slider v-model="params.curveRadius" :min="4" :max="24" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>转弯角度:</label>
            <el-slider v-model="params.curveAngle" :min="20" :max="360" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>输送线宽度:</label>
            <el-slider v-model="params.conveyorWidth" :min="2" :max="8" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>输送线高度:</label>
            <el-slider v-model="params.conveyorHeight" :min="2" :max="8" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>输送线角度:</label>
            <el-slider v-model="params.conveyorAngle" :min="0" :max="360" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>滚筒半径:</label>
            <el-slider v-model="params.drumRadius" :min="0.2" :max="0.5" :step="0.02" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>护栏颜色:</label>
            <el-color-picker v-model="params.guardrailColor" @change="updateParams" />
          </div>
        </div>

        <!-- 机械臂参数 -->
        <div v-if="equipmentType === 'roboticArm'" class="param-section">
          <el-tabs v-model="activeTab" class="demo-tabs">
            <el-tab-pane label="参数" name="params">
              <div class="param-item">
                <label>支架高度:</label>
                <el-slider v-model="params.bracketHeight" :min="2" :max="7" :step="0.1" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>大臂长度:</label>
                <el-slider v-model="params.upperArmHeight" :min="4" :max="10" :step="0.1" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>小臂长度:</label>
                <el-slider v-model="params.J4AxisHeight" :min="2" :max="5" :step="0.1" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>末端执行器长度:</label>
                <el-slider v-model="params.endEffectorHeight" :min="1" :max="4" :step="0.1" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>机械臂角度:</label>
                <el-slider v-model="params.roboticArmAngle" :min="0" :max="360" :step="1" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>机械臂颜色:</label>
                <el-color-picker v-model="params.roboticArmColor" @change="updateParams" />
              </div>
            </el-tab-pane>
            <el-tab-pane label="角度" name="angle">
              <!-- 角度页签内容 -->
              <div class="param-item">
                <label>J1轴角度:</label>
                <el-slider v-model="params.J1AxisAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>J2轴角度:</label>
                <el-slider v-model="params.J2AxisAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>J3轴角度:</label>
                <el-slider v-model="params.J3AxisAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>J4轴角度:</label>
                <el-slider v-model="params.J4AxisAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>J5轴角度:</label>
                <el-slider v-model="params.J5AxisAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
              </div>
              <div class="param-item">
                <label>J6轴角度:</label>
                <el-slider v-model="params.J6AxisAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <!-- 文本提示参数 -->
        <div v-if="equipmentType === 'textPrompt'" class="param-section">
          <div class="param-item">
            <label>文本内容:</label>
            <el-input v-model="params.text" @change="updateParams" />
          </div>
          <div class="param-item">
            <label>字体大小:</label>
            <el-slider v-model="params.fontSize" :min="10" :max="40" :step="1" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>X轴角度:</label>
            <el-slider v-model="params.xAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>Y轴角度:</label>
            <el-slider v-model="params.yAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>Z轴角度:</label>
            <el-slider v-model="params.zAngle" :min="-180" :max="180" :step="0.5" show-input size="small" @input="updateParams" />
          </div>
          <div class="param-item">
            <label>字体颜色:</label>
            <el-color-picker v-model="params.fontColor" @change="updateParams" />
          </div>
          <div class="param-item">
            <label>字体样式:</label>
            <el-select v-model="params.fontFamily" @change="updateParams" style="width: 100%">
              <el-option label="Arial" value="Arial" />
              <el-option label="Times New Roman" value="Times New Roman" />
              <el-option label="Verdana" value="Verdana" />
              <el-option label="Georgia" value="Georgia" />
              <el-option label="Courier New" value="Courier New" />
              <el-option label="Tahoma" value="Tahoma" />
              <el-option label="Trebuchet MS" value="Trebuchet MS" />
              <el-option label="Impact" value="Impact" />
            </el-select>
          </div>
          <div class="param-item">
            <label>使用Sprite:</label>
            <el-switch v-model="params.useSprite" @change="updateParams" />
          </div>
        </div>
      </div>
    </div>
    <div v-else class="equipment-info-empty">
      <font-awesome-icon :icon="['fa-solid', 'fa-cog']" />
      <p>未选择设备</p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue';

const props = defineProps({
  data: {
    type: Object,
    default: null
  }
});

const equipmentData = ref(null);
const equipmentType = ref('');
const params = ref({});

const showGuardrailEditor = ref(false);
const guardrailDirection = ref([]);
const guardrailLeft = ref(0);
const guardrailRight = ref(0);
const activeTab = ref('params');

const changeGuardrailProperty = () => {
  if (!equipmentData.value || !equipmentData.value._removeGuardrailSection) {
    return;
  }
  
  const localZ = 0;
  let side = 'both';
  
  if (guardrailDirection.value == null || guardrailDirection.value.length === 0) {
    return;
  }
  
  if (guardrailDirection.value.length === 2) {
    side = 'both';
  } else if (guardrailDirection.value.length === 1) {
    side = guardrailDirection.value[0];
  }
  
  const left = guardrailLeft.value;
  const right = guardrailRight.value;
  
  equipmentData.value._removeGuardrailSection(localZ + left, localZ - right, side);
  showGuardrailEditor.value = false;
};

const undoGuardrail = () => {
  if (!equipmentData.value || !equipmentData.value.undoLastGuardrailRemoval) {
    return;
  }
  equipmentData.value.undoLastGuardrailRemoval();
};

const equipmentTitleMap = {
  'guardrail': '护栏',
  'carton': '纸箱',
  'turnoverBox': '周转箱',
  'pallet': '托盘',
  'liftingStacker': '堆垛机',
  'singleDeepShelf': '立库货架',
  'ASRSShelf': '自动化立体库',
  'rollerConveyor': '滚筒输送线',
  'curvedRollerConveyor': '滚筒输送线(拐弯)',
  'roboticArm': '机械臂',
  'textPrompt': '文本提示'
};

const equipmentTitle = computed(() => {
  return equipmentTitleMap[equipmentType.value] || '设备参数';
});

const initParams = (data) => {
  if (!data) return;
  
  equipmentType.value = data.group?.name || data.constructor?.name?.toLowerCase() || '';
  
  switch (equipmentType.value) {
    case 'guardrail':
      const initGuardrailColor = data.guardrailColor;
      params.value = {
        lowerColumnHeight: data.lowerColumnHeight || 1,
        upperColumnHeight: data.upperColumnHeight || 5,
        guardrailWidth: data.guardrailWidth || 3,
        guardrailAngle: data.guardrailAngle || 0,
        guardrailColor: typeof initGuardrailColor === 'number' ? '#' + initGuardrailColor.toString(16).padStart(6, '0') : '#666666'
      };
      break;
    case 'carton':
      params.value = {
        length: data.cartonLength || 1,
        width: data.cartonWidth || 1,
        height: data.cartonHeight || 1,
        angle: data.cartonAngle || 0
      };
      break;
    case 'turnoverBox':
      params.value = {
        height: data.boxHeight || 1,
        length: data.boxLength || 1,
        width: data.boxWidth || 1,
        angle: data.turnoverBoxAngle || 0,
        color: data.turnoverBoxColor || '#ff0000'
      };
      break;
    case 'pallet':
      params.value = {
        length: data.storageLength || 1,
        width: data.storageWidth || 1,
        height: data.storageHeight || 1,
        angle: data.rotationAngle || 0,
        material: data.materialType || 'wood',
        storageLevel: data.storageLevel || 1,
        stackingMethod: data.stackingMethod || 'overlap',
        stackRows: data.stackRows || 2,
        stackColumns: data.stackColumns || 2
      };
      break;
    case 'liftingStacker':
      params.value = {
        height: data.stackerHeight || 30,
        length: data.railLength || 30,
        platformLength: data.platformLength || 5,
        platformWidth: data.platformWidth || 0.1,
        forkExtensionLength: data.forkExtensionLength || 0,
        stackerAngle: data.stackerAngle || 0
      };
      break;
    case 'singleDeepShelf':
    case 'ASRSShelf':
      params.value = {
        height: data.storageHeight || 3,
        length: data.storageLength || 2,
        width: data.storageWidth || 2,
        level: data.storageLevel || 1,
        column: data.params?.shelvesColumn || 1,
        depth: data.params?.shelvesDepth || 1,
        aisleInterval: data.params?.aisleInterval || 1,
        angle: data.rotationAngle || 0
      };
      break;
    case 'rollerConveyor':
      params.value = {
        brackets: data.brackets !== false,
        liftTransferFlag: data.liftTransferFlag || false,
        liftTransferNum: data.liftTransferNum || 2,
        liftTransferSequence: data.liftTransferSequence || 0,
        conveyorLength: data.conveyorLength || 10,
        conveyorWidth: data.conveyorWidth || 1,
        conveyorHeight: data.conveyorHeight || 0.5,
        conveyorAngle: data.conveyorAngle || 0,
        drumRadius: data.drumRadius || 0.1,
        guardrailColor: typeof data.guardrailColor === 'number' ? '#' + data.guardrailColor.toString(16).padStart(6, '0') : (data.guardrailColor || '#4285f4')
      };
      break;
    case 'curvedRollerConveyor':
      params.value = {
        curveRadius: data.curveRadius || 4,
        curveAngle: data.angle || 90,
        conveyorWidth: data.conveyorWidth || 1,
        conveyorHeight: data.conveyorHeight || 0.5,
        conveyorAngle: data.conveyorAngle || 0,
        drumRadius: data.drumRadius || 0.1,
        guardrailColor: typeof data.guardrailColor === 'number' ? '#' + data.guardrailColor.toString(16).padStart(6, '0') : (data.guardrailColor || '#4285f4')
      };
      break;
    case 'roboticArm':
      params.value = {
        J1AxisAngle: data._axisAngles?.J1AxisAngle || data.initialJ1AxisAngle || 0,
        J2AxisAngle: data._axisAngles?.J2AxisAngle || data.initialJ2AxisAngle || 0,
        J3AxisAngle: data._axisAngles?.J3AxisAngle || data.initialJ3AxisAngle || 0,
        J4AxisAngle: data._axisAngles?.J4AxisAngle || data.initialJ4AxisAngle || 0,
        J5AxisAngle: data._axisAngles?.J5AxisAngle || data.initialJ5AxisAngle || 0,
        J6AxisAngle: data._axisAngles?.J6AxisAngle || data.initialJ6AxisAngle || 0,
        bracketHeight: data.bracketHeight || 1,
        upperArmHeight: data.upperArmHeight || 2,
        J4AxisHeight: data.J4AxisHeight || 1,
        endEffectorHeight: data.endEffectorHeight || 0.5,
        roboticArmColor: typeof data.roboticArmColor === 'number' ? '#' + data.roboticArmColor.toString(16).padStart(6, '0') : (data.roboticArmColor || '#4285f4')
      };
      break;
    case 'textPrompt':
      params.value = {
        text: data.text || '',
        fontSize: (data.options?.fontSize || 24) / 50,
        xAngle: data.xAngle || 0,
        yAngle: data.yAngle || 0,
        zAngle: data.zAngle || 0,
        fontColor: data.options?.fontColor || data.fontColor || '#000000',
        fontFamily: data.options?.fontFamily || 'Arial',
        useSprite: data.options?.useSprite || false
      };
      break;
    default:
      params.value = {};
  }
};

const updateParams = () => {
  if (!equipmentData.value) return;
  
  switch (equipmentType.value) {
    case 'guardrail':
      equipmentData.value.lowerColumnHeight = params.value.lowerColumnHeight;
      equipmentData.value.upperColumnHeight = params.value.upperColumnHeight;
      equipmentData.value.guardrailWidth = params.value.guardrailWidth;
      equipmentData.value.guardrailAngle = params.value.guardrailAngle;
      const guardrailColorHex = params.value.guardrailColor.replace('#', '');
      equipmentData.value.guardrailColor = parseInt(guardrailColorHex, 16);
      break;
    case 'carton':
      equipmentData.value.cartonLength = params.value.length;
      equipmentData.value.cartonWidth = params.value.width;
      equipmentData.value.cartonHeight = params.value.height;
      equipmentData.value.cartonAngle = params.value.angle;
      break;
    case 'turnoverBox':
      equipmentData.value.boxHeight = params.value.height;
      equipmentData.value.boxLength = params.value.length;
      equipmentData.value.boxWidth = params.value.width;
      equipmentData.value.turnoverBoxAngle = params.value.angle;
      equipmentData.value.turnoverBoxColor = params.value.color;
      break;
    case 'pallet':
      equipmentData.value.storageLength = params.value.length;
      equipmentData.value.storageWidth = params.value.width;
      equipmentData.value.storageHeight = params.value.height;
      equipmentData.value.rotationAngle = params.value.angle;
      equipmentData.value.materialType = params.value.material;
      equipmentData.value.storageLevel = params.value.storageLevel;
      equipmentData.value.stackingMethod = params.value.stackingMethod;
      equipmentData.value.stackRows = params.value.stackRows;
      equipmentData.value.stackColumns = params.value.stackColumns;
      // 调用updateMaterial方法更新托盘材质
      if (equipmentData.value.updateMaterial) {
        equipmentData.value.updateMaterial(params.value.material);
      }
      // 调用updateParameters方法更新托盘配置
      if (equipmentData.value.updateParameters) {
        equipmentData.value.updateParameters({
          storageLevel: params.value.storageLevel,
          stackingMethod: params.value.stackingMethod,
          stackRows: params.value.stackRows,
          stackColumns: params.value.stackColumns
        });
      }
      break;
    case 'liftingStacker':
      equipmentData.value.stackerHeight = params.value.height;
      equipmentData.value.railLength = params.value.length;
      equipmentData.value.platformLength = params.value.platformLength;
      equipmentData.value.platformWidth = params.value.platformWidth;
      equipmentData.value.forkExtensionLength = params.value.forkExtensionLength;
      equipmentData.value.stackerAngle = params.value.stackerAngle;
      break;
    case 'singleDeepShelf':
    case 'ASRSShelf':
      equipmentData.value.storageHeight = params.value.height;
      equipmentData.value.storageLength = params.value.length;
      equipmentData.value.storageWidth = params.value.width;
      equipmentData.value.storageLevel = params.value.level;
      equipmentData.value.params.shelvesColumn = params.value.column;
      equipmentData.value.params.shelvesDepth = params.value.depth;
      equipmentData.value.params.aisleInterval = params.value.aisleInterval;
      equipmentData.value.rotationAngle = params.value.angle;
      break;
    case 'rollerConveyor':
      equipmentData.value.brackets = params.value.brackets;
      equipmentData.value.liftTransferFlag = params.value.liftTransferFlag;
      equipmentData.value.liftTransferNum = params.value.liftTransferNum;
      equipmentData.value.liftTransferSequence = params.value.liftTransferSequence;
      equipmentData.value.conveyorLength = params.value.conveyorLength;
      equipmentData.value.conveyorWidth = params.value.conveyorWidth;
      equipmentData.value.conveyorHeight = params.value.conveyorHeight;
      equipmentData.value.conveyorAngle = params.value.conveyorAngle;
      equipmentData.value.drumRadius = params.value.drumRadius;
      const rollerGuardrailColorHex = params.value.guardrailColor.replace('#', '');
      equipmentData.value.guardrailColor = parseInt(rollerGuardrailColorHex, 16);
      if (equipmentData.value._hideAllBrackets) {
        equipmentData.value._hideAllBrackets(params.value.brackets);
      }
      // 更新关联的透明段参数
      if (window.conveyorLinker && window.conveyorLinker.updateExtensions) {
        window.conveyorLinker.updateExtensions(equipmentData.value);
      }
      break;
    case 'curvedRollerConveyor':
      equipmentData.value.curveRadius = params.value.curveRadius;
      equipmentData.value.angle = params.value.curveAngle;
      equipmentData.value.conveyorWidth = params.value.conveyorWidth;
      equipmentData.value.conveyorHeight = params.value.conveyorHeight;
      equipmentData.value.conveyorAngle = params.value.conveyorAngle;
      equipmentData.value.drumRadius = params.value.drumRadius;
      const curvedGuardrailColorHex = params.value.guardrailColor.replace('#', '');
      equipmentData.value.guardrailColor = parseInt(curvedGuardrailColorHex, 16);
      // 更新关联的透明段参数
      if (window.conveyorLinker && window.conveyorLinker.updateExtensions) {
        window.conveyorLinker.updateExtensions(equipmentData.value);
      }
      break;
    case 'roboticArm':
      equipmentData.value.bracketHeight = params.value.bracketHeight;
      equipmentData.value.upperArmHeight = params.value.upperArmHeight;
      equipmentData.value.J4AxisHeight = params.value.J4AxisHeight;
      equipmentData.value.endEffectorHeight = params.value.endEffectorHeight;
      equipmentData.value.roboticArmColor = params.value.roboticArmColor;
      equipmentData.value.roboticArmAngle = params.value.roboticArmAngle || 0;
      equipmentData.value._axisAngles = equipmentData.value._axisAngles || {};
      equipmentData.value._axisAngles.J1AxisAngle = params.value.J1AxisAngle;
      equipmentData.value._axisAngles.J2AxisAngle = params.value.J2AxisAngle;
      equipmentData.value._axisAngles.J3AxisAngle = params.value.J3AxisAngle;
      equipmentData.value._axisAngles.J4AxisAngle = params.value.J4AxisAngle;
      equipmentData.value._axisAngles.J5AxisAngle = params.value.J5AxisAngle;
      equipmentData.value._axisAngles.J6AxisAngle = params.value.J6AxisAngle;
      if (equipmentData.value.rotateJ1Axis) {
        equipmentData.value.rotateJ1Axis(params.value.J1AxisAngle);
      }
      if (equipmentData.value.rotateJ2Axis) {
        equipmentData.value.rotateJ2Axis(params.value.J2AxisAngle);
      }
      if (equipmentData.value.rotateJ3Axis) {
        equipmentData.value.rotateJ3Axis(params.value.J3AxisAngle);
      }
      if (equipmentData.value.rotateJ4Axis) {
        equipmentData.value.rotateJ4Axis(params.value.J4AxisAngle);
      }
      if (equipmentData.value.rotateJ5Axis) {
        equipmentData.value.rotateJ5Axis(params.value.J5AxisAngle);
      }
      if (equipmentData.value.rotateJ6Axis) {
        equipmentData.value.rotateJ6Axis(params.value.J6AxisAngle);
      }
      break;
    case 'textPrompt':
      equipmentData.value.text = params.value.text;
      equipmentData.value.options = equipmentData.value.options || {};
      equipmentData.value.options.fontSize = params.value.fontSize * 50;
      equipmentData.value.options.fontColor = params.value.fontColor;
      equipmentData.value.options.fontFamily = params.value.fontFamily;
      equipmentData.value.options.useSprite = params.value.useSprite;
      equipmentData.value.xAngle = params.value.xAngle;
      equipmentData.value.yAngle = params.value.yAngle;
      equipmentData.value.zAngle = params.value.zAngle;
      break;
  }
  
  if (equipmentData.value && typeof equipmentData.value.update === 'function') {
    equipmentData.value.update();
  }
};

watch(() => props.data, (newData) => {
  if (newData) {
    equipmentData.value = newData;
    initParams(newData);
  }
}, { immediate: true });
</script>

<style scoped>
.equipment-info-window {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
  border-radius: 8px;
  overflow: hidden;
}

.equipment-info-content {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.info-header {
  display: flex;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid #e0e0e0;
}

.info-header font-awesome-icon {
  font-size: 20px;
  color: #4285f4;
  margin-right: 10px;
}

.info-header h3 {
  margin: 0;
  color: #333;
  font-size: 16px;
  font-weight: 600;
}

/* 调整页签样式，使其更贴合main.vue的样式 */
.demo-tabs {
  margin-top: 10px; /* 减少距离顶部的距离 */
}

.demo-tabs .el-tabs__header {
  margin: 0 0 10px 0; /* 减少页签与内容的距离 */
  border-bottom: 1px solid #e0e0e0; /* 添加底部边框，与main.vue一致 */
}

.demo-tabs .el-tabs__nav {
  height: 36px; /* 调整高度，与main.vue一致 */
}

.demo-tabs .el-tabs__item {
  font-size: 14px; /* 调整字体大小，与main.vue一致 */
  font-weight: 500; /* 调整字体粗细，与main.vue一致 */
  color: #333; /* 调整字体颜色，与main.vue一致 */
  padding: 0 15px; /* 调整内边距，与main.vue一致 */
  line-height: 36px; /* 调整行高，与高度一致 */
  border-radius: 4px 4px 0 0; /* 添加圆角，与main.vue一致 */
}

.demo-tabs .el-tabs__item:hover {
  color: #333; /* 调整悬停颜色，与main.vue一致 */
  background-color: #f0f0f0; /* 添加悬停背景色，与main.vue一致 */
}

.demo-tabs .el-tabs__item.is-active {
  color: white; /* 调整激活状态字体颜色，与main.vue一致 */
  background-color: #cd3e3a; /* 调整激活状态背景色，与main.vue一致 */
}

.demo-tabs .el-tabs__active-bar {
  background-color: #cd3e3a; /* 调整激活条颜色，与main.vue一致 */
}

.info-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 15px;
  overflow-y: auto;
  padding-right: 5px;
}

.info-body::-webkit-scrollbar {
  width: 6px;
}

.info-body::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

.info-body::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

.info-body::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.param-section {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.param-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.param-item.inline {
  flex-direction: row;
  align-items: center;
}

.param-item.inline label {
  margin-right: 10px;
}

.button-group {
  display: flex;
  gap: 8px;
}

.param-item label {
  font-weight: 500;
  color: #555;
  font-size: 14px;
}

.guardrail-editor {
  margin-top: 10px;
  padding: 12px;
  background-color: #f5f5f5;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.guardrail-editor .param-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.guardrail-editor .param-item label {
  margin-right: 10px;
  white-space: nowrap;
}

.guardrail-editor .param-item .el-select,
.guardrail-editor .param-item .el-input-number {
  flex: 1;
  max-width: 200px;
}

.equipment-info-empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 20px;
}

.equipment-info-empty font-awesome-icon {
  font-size: 48px;
  color: #ccc;
}

.equipment-info-empty p {
  color: #999;
  font-size: 16px;
}
</style>
