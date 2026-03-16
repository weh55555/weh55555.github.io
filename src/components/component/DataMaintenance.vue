<template>
    <div class="data-maintenance">
        <div class="subheader">
            <div class="subheader-content">
                <div class="subheader-content-settings" :class="{ active: currentTab === 'locationGroup' }" @click="switchTab('locationGroup')">
                    <font-awesome-icon :icon="['fa-solid', 'fa-layer-group']" />
                    <div class="subheader-content-settings-text">
                        库位组
                    </div>
                </div>
                <div class="subheader-content-settings" :class="{ active: currentTab === 'area' }" @click="switchTab('area')">
                    <font-awesome-icon :icon="['fa-solid', 'fa-map-marker-alt']" />
                    <div class="subheader-content-settings-text">
                        区域
                    </div>
                </div>
                <div class="subheader-content-settings" :class="{ active: currentTab === 'warehouse' }" @click="switchTab('warehouse')">
                    <font-awesome-icon :icon="['fa-solid', 'fa-warehouse']" />
                    <div class="subheader-content-settings-text">
                        库区
                    </div>
                </div>
                <div class="subheader-content-settings" :class="{ active: currentTab === 'location' }" @click="switchTab('location')">
                    <font-awesome-icon :icon="['fa-solid', 'fa-box']" />
                    <div class="subheader-content-settings-text">
                        库位
                    </div>
                </div>
            </div>
        </div>
        
        <div class="main-content">
            <!-- 库位组管理 -->
            <div v-if="currentTab === 'locationGroup'" class="location-group-content">
                <div class="content-header">
                    <h3>库位组管理</h3>
                    <button class="btn btn-primary" @click="toggleLocationGroupForm">
                        <font-awesome-icon :icon="[isLocationGroupFormVisible ? 'fa-solid' : 'fa-solid', isLocationGroupFormVisible ? 'fa-minus' : 'fa-plus']" />
                        {{ isLocationGroupFormVisible ? '取消' : '新增库位组' }}
                    </button>
                </div>
                
                <!-- 库位组表单 -->
                <div v-if="isLocationGroupFormVisible" class="form-container">
                    <form @submit.prevent="saveLocationGroup" class="inline-form">
                        <div class="form-item">
                            <label for="locationGroupName">库位组</label>
                            <input 
                                type="text" 
                                id="locationGroupName" 
                                v-model="locationGroupForm.name" 
                                placeholder="请输入库位组"
                                class="form-input"
                            />
                        </div>
                        <div class="form-item">
                            <label for="locationGroupDesc">库位组名称</label>
                            <textarea 
                                id="locationGroupDesc" 
                                v-model="locationGroupForm.description" 
                                rows="3" 
                                placeholder="请输入库区组名称"
                                class="form-textarea"
                            ></textarea>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">保存</button>
                            <button type="button" class="btn btn-default" @click="resetLocationGroupForm">重置</button>
                        </div>
                    </form>
                </div>
                
                <!-- 库位组列表 -->
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th class="col-name">库区</th>
                                <th class="col-desc">库区组名称</th>
                                <th class="col-time">创建时间</th>
                                <th class="col-action">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="group in locationGroups" :key="group.id" class="table-row">
                                <td>{{ group.name }}</td>
                                <td>{{ group.description }}</td>
                                <td>{{ group.createdAt }}</td>
                                <td class="action-buttons">
                                    <button class="btn btn-primary btn-sm" @click="editLocationGroup(group)">编辑</button>
                                    <button class="btn btn-danger btn-sm" @click="deleteLocationGroup(group)">删除</button>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            
            <!-- 区域管理 -->
            <div v-if="currentTab === 'area'" class="area-content">
                <div class="content-header">
                    <h3>区域管理</h3>
                    <button class="btn btn-primary" @click="toggleAreaForm">
                        <font-awesome-icon :icon="[isAreaFormVisible ? 'fa-solid' : 'fa-solid', isAreaFormVisible ? 'fa-minus' : 'fa-plus']" />
                        {{ isAreaFormVisible ? '取消' : '新增区域' }}
                    </button>
                </div>
                
                <!-- 区域表单 -->
                <div v-if="isAreaFormVisible" class="form-container">
                    <form @submit.prevent="saveArea" class="inline-form">
                        <div class="form-item">
                            <label for="areaName">区域</label>
                            <input 
                                type="text" 
                                id="areaName" 
                                v-model="areaForm.name" 
                                placeholder="请输入区域"
                                class="form-input"
                            />
                        </div>
                        <div class="form-item">
                            <label for="areaDesc">区域名称</label>
                            <textarea 
                                id="areaDesc" 
                                v-model="areaForm.description" 
                                rows="3" 
                                placeholder="请输入区域名称"
                                class="form-textarea"
                            ></textarea>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">保存</button>
                            <button type="button" class="btn btn-default" @click="resetAreaForm">重置</button>
                        </div>
                    </form>
                </div>
                
                <!-- 区域列表 -->
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th class="col-expand"></th>
                                <th class="col-name">区域</th>
                                <th class="col-desc">区域名称</th>
                                <th class="col-count">库区数量</th>
                                <th class="col-time">创建时间</th>
                                <th class="col-action">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-for="area in validAreas" :key="area && area.id ? area.id : Math.random()">
                                <tr 
                                    class="table-row area-row"
                                    @click="selectArea(area)"
                                >
                                    <td class="expand-cell">
                                        
                                    </td>
                                    <td>{{ area.name }}</td>
                                    <td>{{ area.description }}</td>
                                    <td>{{ area.warehouseCount }}</td>
                                    <td>{{ area.createdAt }}</td>
                                    <td class="action-buttons">
                                        <button class="btn btn-primary btn-sm" @click.stop="editArea(area)">编辑</button>
                                        <button class="btn btn-danger btn-sm" @click.stop="deleteArea(area)">删除</button>
                                    </td>
                                </tr>
                            </template>
                        </tbody>
                    </table>
                </div>
            </div>
            
            <!-- 库区管理 -->
            <div v-if="currentTab === 'warehouse'" class="warehouse-content">
                <div class="content-header">
                    <h3>库区管理</h3>
                    <button class="btn btn-primary" @click="toggleWarehouseFormForMain">
                        <font-awesome-icon :icon="[isWarehouseFormVisible ? 'fa-solid' : 'fa-solid', isWarehouseFormVisible ? 'fa-minus' : 'fa-plus']" />
                        {{ isWarehouseFormVisible ? '取消' : '新增库区' }}
                    </button>
                </div>
                
                <!-- 库区表单 -->
                <div v-if="isWarehouseFormVisible" class="form-container">
                    <form @submit.prevent="saveWarehouseFromForm" class="inline-form">
                        <div class="form-item">
                            <label for="warehouseAreaSelect">所属区域</label>
                            <select 
                                id="warehouseAreaSelect" 
                                v-model="warehouseForm.areaId" 
                                class="form-input"
                            >
                                <option value="">请选择区域</option>
                                <option v-for="area in validAreas" :key="area.id" :value="area.id">{{ area.name }}</option>
                            </select>
                        </div>
                        <div class="form-item">
                            <label for="warehouseName">库区</label>
                            <input 
                                type="text" 
                                id="warehouseName" 
                                v-model="warehouseForm.name" 
                                placeholder="请输入库区"
                                class="form-input"
                            />
                        </div>
                        <div class="form-item">
                            <label for="warehouseDesc">库区名称</label>
                            <textarea 
                                id="warehouseDesc" 
                                v-model="warehouseForm.description" 
                                rows="3" 
                                placeholder="请输入库区名称"
                                class="form-textarea"
                            ></textarea>
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">保存</button>
                            <button type="button" class="btn btn-default" @click="resetWarehouseFormForMain">重置</button>
                        </div>
                    </form>
                </div>
                
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th class="col-name">所属区域</th>
                                <th class="col-name">库区</th>
                                <th class="col-desc">库区名称</th>
                                <th class="col-action">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-for="area in validAreas" :key="area && area.id ? area.id : Math.random()">
                                <template v-for="warehouse in (area && area.warehouses ? area.warehouses : [])" :key="warehouse && warehouse.id ? warehouse.id : Math.random()">
                                    <tr class="table-row">
                                        <td>{{ area && area.name }}</td>
                                        <td>{{ warehouse && warehouse.name }}</td>
                                        <td>{{ warehouse && warehouse.description }}</td>
                                        <td class="action-buttons">
                                            <button class="btn btn-primary btn-sm" @click="editWarehouse(warehouse)">编辑</button>
                                            <button class="btn btn-danger btn-sm" @click="deleteWarehouse(warehouse)">删除</button>
                                        </td>
                                    </tr>
                                </template>
                            </template>
                        </tbody>
                    </table>
                </div>
            </div>
            
            <!-- 库位管理 -->
            <div v-if="currentTab === 'location'" class="location-content">
                <div class="content-header">
                    <h3>库位管理</h3>
                    <button class="btn btn-primary" @click="toggleLocationForm">
                        <font-awesome-icon :icon="[isLocationFormVisible ? 'fa-solid' : 'fa-solid', isLocationFormVisible ? 'fa-minus' : 'fa-plus']" />
                        {{ isLocationFormVisible ? '取消' : '新增库位' }}
                    </button>
                </div>
                
                <!-- 库位表单 -->
                <div v-if="isLocationFormVisible" class="form-container">
                    <form @submit.prevent="saveLocationFromForm" class="inline-form">
                        <div class="form-item">
                            <label for="locationBelongType">所属类型</label>
                            <select 
                                id="locationBelongType" 
                                v-model="locationForm.belongType"
                                class="form-input"
                            >
                                <option value="">请选择所属类型</option>
                                <option value="warehouse">所属库区</option>
                                <option value="locationGroup">所属库位组</option>
                            </select>
                        </div>
                        
                        <!-- 库区选择器 -->
                        <div v-if="locationForm.belongType === 'warehouse'" class="form-item">
                            <label for="locationWarehouseSelect">所属库区</label>
                            <select 
                                id="locationWarehouseSelect" 
                                v-model="locationForm.warehouseId"
                                class="form-input"
                            >
                                <option value="">请选择库区</option>
                                <template v-for="area in validAreas" :key="area.id">
                                    <option v-for="warehouse in area.warehouses" :key="warehouse.id" :value="warehouse.id">
                                        {{ area.name }} - {{ warehouse.name }}
                                    </option>
                                </template>
                            </select>
                        </div>
                        
                        <!-- 库位组选择器 -->
                        <div v-if="locationForm.belongType === 'locationGroup'" class="form-item">
                            <label for="locationGroupSelect">所属库位组</label>
                            <select 
                                id="locationGroupSelect" 
                                v-model="locationForm.locationGroupId"
                                class="form-input"
                            >
                                <option value="">请选择库位组</option>
                                <option v-for="group in locationGroups" :key="group.id" :value="group.id">
                                    {{ group.name }}
                                </option>
                            </select>
                        </div>
                        <div class="form-item">
                            <label for="shelfType">货架类型</label>
                            <select 
                                id="shelfType" 
                                v-model="locationForm.shelfType"
                                class="form-input"
                            >
                                <option value="">请选择货架类型</option>
                                <option value="ASRSShelf">自动化立体库位</option>
                                <option value="palletShelf">托盘货架库位</option>
                                <option value="pallet">地面平仓库位</option>
                                <option value="partitionShelf">隔板货架库位</option>
                            </select>
                        </div>
                        
                        <!-- 库位数量和货架组信息 -->
                        <div class="form-grid">
                            <div class="form-item">
                                <label for="shelfGroupCount">货架组数</label>
                                <input 
                                    type="number" 
                                    id="shelfGroupCount" 
                                    v-model.number="locationForm.shelfGroupCount"
                                    placeholder="请输入货架组数"
                                    class="form-input"
                                    min="1"
                                />
                            </div>
                            <div class="form-item">
                                <label for="groupSpacing">组间隔 (米)</label>
                                <input 
                                    type="number" 
                                    id="groupSpacing" 
                                    v-model.number="locationForm.groupSpacing"
                                    placeholder="请输入组间隔"
                                    class="form-input"
                                    min="0"
                                    step="0.1"
                                />
                            </div>
                        </div>
                        
                        <!-- 立柱间隔列数和货架排数 -->
                        <div v-if="locationForm.shelfType === 'palletShelf' || locationForm.shelfType === 'partitionShelf'" class="form-grid">
                            <!-- 立柱间隔列数（仅托盘货架和隔板货架） -->
                            <div class="form-item">
                                <label for="containerCountPerColumn">立柱间容器数</label>
                                <input 
                                    type="number" 
                                    id="containerCountPerColumn" 
                                    v-model.number="locationForm.containerCountPerColumn"
                                    placeholder="请输入立柱间隔列数"
                                    class="form-input"
                                    min="1"
                                />
                            </div>
                            
                            <!-- 货架排数（仅隔板货架和码垛货架） -->
                            <div class="form-item">
                                <label for="rowType">货架排数</label>
                                <select 
                                    id="rowType" 
                                    v-model="locationForm.rowType"
                                    class="form-input"
                                >
                                    <option value="">请选择排数</option>
                                    <option value="single">单排</option>
                                    <option value="double">双排</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- 货架参数 -->
                        <div class="form-grid">
                            <div class="form-item">
                                <label for="layerCount">{{ locationForm.shelfType === 'pallet' ? '码垛层数' : '货架层数' }}</label>
                                <input 
                                    type="number" 
                                    id="layerCount" 
                                    v-model.number="locationForm.layerCount"
                                    :placeholder="`请输入${locationForm.shelfType === 'pallet' ? '码垛层数' : '货架层数'}`"
                                    class="form-input"
                                    min="1"
                                />
                            </div>
                            <div v-if="locationForm.shelfType !== 'pallet'" class="form-item">
                                <label for="columnCount">货架列数</label>
                                <input 
                                    type="number" 
                                    id="columnCount" 
                                    v-model.number="locationForm.columnCount"
                                    placeholder="请输入货架列数"
                                    class="form-input"
                                    min="1"
                                />
                            </div>
                            <div v-if="locationForm.shelfType !== 'pallet'" class="form-item">
                                <label for="depthCount">货架深度</label>
                                <input 
                                    type="number" 
                                    id="depthCount" 
                                    v-model.number="locationForm.depthCount"
                                    placeholder="请输入货架深度"
                                    class="form-input"
                                    min="1"
                                />
                            </div>
                        </div>
                        
                        <!-- 巷道编号/托盘编号 -->
                        <div class="form-grid">
                            <div class="form-item">
                                <label for="aisleNumbering">{{ locationForm.shelfType === 'pallet' ? '托盘编号' : '巷道编号' }}</label>
                                <select 
                                    id="aisleNumbering" 
                                    v-model="locationForm.aisleNumbering"
                                    class="form-input"
                                >
                                    <option value="">请选择{{ locationForm.shelfType === 'pallet' ? '托盘编号' : '巷道编号' }}方式</option>
                                    <option value="leftToRightAsc">从左到右递增</option>
                                    <option value="leftToRightDesc">从左到右递减</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- 码垛方式、托盘类型（仅地面平仓库位） -->
                        <div v-if="locationForm.shelfType === 'pallet'" class="form-grid">
                            <div class="form-item">
                                <label for="stackingMethod">码垛方式</label>
                                <select 
                                    id="stackingMethod" 
                                    v-model="locationForm.stackingMethod"
                                    class="form-input"
                                >
                                    <option value="">请选择码垛方式</option>
                                    <option value="overlap">重叠式</option>
                                    <option value="staggered">交错式</option>
                                </select>
                            </div>

                            <!-- 栈行数和列数（仅重叠式码垛） -->
                            <div v-if="locationForm.stackingMethod === 'overlap'" class="form-item">
                                <label for="stackRows">行数</label>
                                <input 
                                    type="number" 
                                    id="stackRows" 
                                    v-model.number="locationForm.stackRows"
                                    placeholder="请输入行数"
                                    class="form-input form-input-small"
                                    min="1"
                                />
                            </div>
                            <div v-if="locationForm.stackingMethod === 'overlap'" class="form-item">
                                <label for="stackColumns">列数</label>
                                <input 
                                    type="number" 
                                    id="stackColumns" 
                                    v-model.number="locationForm.stackColumns"
                                    placeholder="请输入列数"
                                    class="form-input form-input-small"
                                    min="1"
                                />
                            </div>
                                                        
                            <div class="form-item">
                                <label for="palletType">托盘类型</label>
                                <select 
                                    id="palletType" 
                                    v-model="locationForm.palletType"
                                    class="form-input"
                                >
                                    <option value="">请选择类型</option>
                                    <option value="wood">木托盘</option>
                                    <option value="plastic">塑料托盘</option>
                                </select>
                            </div>
                        </div>
                        
                        <!-- 库位尺寸/托盘尺寸 -->
                        <div class="form-grid">
                            <div class="form-item">
                                <label for="locationLength">{{ locationForm.shelfType === 'pallet' ? '托盘长度' : '库位长度' }} (米)</label>
                                <input 
                                    type="number" 
                                    id="locationLength" 
                                    v-model.number="locationForm.locationLength"
                                    :placeholder="`请输入${locationForm.shelfType === 'pallet' ? '托盘长度' : '库位长度'}`"
                                    class="form-input"
                                    min="0"
                                    step="0.01"
                                />
                            </div>
                            <div class="form-item">
                                <label for="locationWidth">{{ locationForm.shelfType === 'pallet' ? '托盘宽度' : '库位宽度' }} (米)</label>
                                <input 
                                    type="number" 
                                    id="locationWidth" 
                                    v-model.number="locationForm.locationWidth"
                                    :placeholder="`请输入${locationForm.shelfType === 'pallet' ? '托盘宽度' : '库位宽度'}`"
                                    class="form-input"
                                    min="0"
                                    step="0.01"
                                />
                            </div>
                            <div class="form-item">
                                <label for="locationHeight">{{ locationForm.shelfType === 'pallet' ? '托盘高度' : '库位高度' }} (米)</label>
                                <input 
                                    type="number" 
                                    id="locationHeight" 
                                    v-model.number="locationForm.locationHeight"
                                    :placeholder="`请输入${locationForm.shelfType === 'pallet' ? '托盘高度' : '库位高度'}`"
                                    class="form-input"
                                    min="0"
                                    step="0.01"
                                />
                            </div>
                            <div v-if="locationForm.shelfType !== 'pallet'" class="form-item">
                                <label for="locationSpacing">巷道宽度 (米)</label>
                                <input 
                                    type="number" 
                                    id="locationSpacing" 
                                    v-model.number="locationForm.locationSpacing"
                                    placeholder="请输入巷道宽度"
                                    class="form-input"
                                    min="0"
                                    step="0.1"
                                />
                            </div>
                        </div>
                        
                        <!-- 库位坐标 -->
                        <div class="form-grid">
                            <div class="form-item">
                                <label for="locationX">X轴坐标</label>
                                <input 
                                    type="number" 
                                    id="locationX" 
                                    v-model.number="locationForm.x"
                                    placeholder="请输入X轴坐标"
                                    class="form-input"
                                    step="0.1"
                                />
                            </div>
                            <div class="form-item">
                                <label for="locationY">Z轴坐标</label>
                                <input 
                                    type="number" 
                                    id="locationY" 
                                    v-model.number="locationForm.z"
                                    placeholder="请输入Z轴坐标"
                                    class="form-input"
                                    step="0.1"
                                />
                            </div>
                            <div class="form-item">
                                <label for="locationY">旋转角度</label>
                                <input 
                                    type="number" 
                                    id="locationY" 
                                    v-model.number="locationForm.rotationAngle"
                                    placeholder="请输入旋转角度"
                                    class="form-input"
                                    step="0.1"
                                />
                            </div>
                        </div>
                        
                        <div class="form-actions">
                            <button type="submit" class="btn btn-primary">保存</button>
                            <button type="button" class="btn btn-default" @click="resetLocationForm">重置</button>
                            <button v-if="!getLocationById(locationForm.id)?.isModelGenerated && !tempModelGenerated" type="button" class="btn btn-success" @click="generativeModelFromForm">生成模型</button>
                            <button v-if="getLocationById(locationForm.id)?.isModelGenerated || tempModelGenerated" type="button" class="btn btn-warning" @click="removeModelFromForm">移除模型</button>
                        </div>
                    </form>
                </div>
                
                <div class="table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th class="col-name">货架类型</th>
                                <th class="col-warehouse">所属</th>
                                <th class="col-warehouse">所属描述</th>
                                <th class="col-count">货架组数</th>
                                <th class="col-action">操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            <template v-if="locations.length === 0">
                                <tr class="table-row">
                                    <td colspan="5" class="text-center">暂无库位数据</td>
                                </tr>
                            </template>
                            <template v-else>
                                <tr v-for="location in locations" :key="location.id" class="table-row">
                                    <td>{{ location.shelfTypeName }}</td>
                                    <td>{{ location.belongName }}</td>
                                    <td>{{ location.belongDescription || '无描述' }}</td>
                                    <td>{{ location.shelfGroupCount }}</td>
                                    <td class="action-buttons">
                                        <button class="btn btn-primary btn-sm" @click="editLocation(location)">编辑</button>
                                        <button class="btn btn-danger btn-sm" @click="deleteLocation(location)">删除</button>
                                    </td>
                                </tr>
                            </template>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
        
        <!-- 确认对话框组件 -->
        <ConfirmDialog 
            :visible="confirmDialog.visible"
            :title="confirmDialog.title"
            :message="confirmDialog.message"
            @confirm="handleConfirm"
            @cancel="handleCancel"
        />
        
        <!-- 消息提示组件 -->
        <MessageToast 
            :show="message.show"
            :text="message.text"
            :type="message.type"
            @close="message.show = false"
        />
    </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue';
import ConfirmDialog from '../systemComponent/ConfirmDialog.vue';
import MessageToast from '../systemComponent/MessageToast.vue';

const currentTab = ref('area');

// 库位组相关
const isLocationGroupFormVisible = ref(false);
const locationGroupForm = reactive({
    id: null,
    name: '',
    description: ''
});

const locationGroups = ref([
    {
        id: 1,
        name: 'A区库位组',
        description: 'A区所有库位的集合',
        createdAt: '2024-01-15 10:00:00'
    },
    {
        id: 2,
        name: 'B区库位组',
        description: 'B区所有库位的集合',
        createdAt: '2024-01-16 14:30:00'
    }
]);

// 区域相关
const isAreaFormVisible = ref(false);
const areaForm = reactive({
    id: null,
    name: '',
    description: ''
});

const areas = ref([
    {
        id: 1,
        name: 'A',
        description: '原料区',
        warehouseCount: 2,
        createdAt: '2024-01-10 09:00:00',
        expanded: false,
        isWarehouseFormVisible: false,
        warehouses: [
            {
                id: 1,
                name: 'A1',
                description: '自动化立库库区',
                locationCount: 100,
                rowCount: 5,
                colCount: 20,
                rowSpacing: 2.0,
                colSpacing: 1.5,
                layerCount: 4,
                shelfColCount: 10,
                depthCount: 2,
                locationLength: 1.2,
                locationWidth: 0.8,
                locationHeight: 0.5,
                locationSpacing: 0.1
            },
            {
                id: 2,
                name: 'A2',
                description: '码垛货架库区',
                locationCount: 80,
                rowCount: 4,
                colCount: 20,
                rowSpacing: 2.5,
                colSpacing: 1.8,
                layerCount: 3,
                shelfColCount: 10,
                depthCount: 2,
                locationLength: 1.5,
                locationWidth: 1.0,
                locationHeight: 0.6,
                locationSpacing: 0.15
            }
        ]
    },
    {
        id: 2,
        name: 'B',
        description: '成品区',
        warehouseCount: 1,
        createdAt: '2024-01-12 11:00:00',
        expanded: false,
        isWarehouseFormVisible: false,
        warehouses: [
            {
                id: 3,
                name: 'B1',
                description: '隔板货架库区',
                locationCount: 150,
                rowCount: 6,
                colCount: 25,
                rowSpacing: 2.2,
                colSpacing: 1.6,
                layerCount: 5,
                shelfColCount: 12,
                depthCount: 2,
                locationLength: 1.3,
                locationWidth: 0.9,
                locationHeight: 0.55,
                locationSpacing: 0.12
            }
        ]
    }
]);

// 过滤后的有效区域数组
const validAreas = computed(() => {
    return areas.value.filter(area => area);
});

// 确认对话框
const confirmDialog = reactive({
    visible: false,
    title: '',
    message: '',
    callback: null
});

// 消息提示
const message = reactive({
    show: false,
    text: '',
    type: 'info'
});

// 切换标签
const switchTab = (tab) => {
    currentTab.value = tab;
    // 切换标签时重置表单状态
    isLocationGroupFormVisible.value = false;
    isAreaFormVisible.value = false;
    resetLocationGroupForm();
    resetAreaForm();
};

// 库区表单控制
const isWarehouseFormVisible = ref(false);
const warehouseForm = reactive({
    id: null,
    areaId: '',
    name: '',
    description: '',
    locationCount: 100,
    rowCount: 5,
    colCount: 20,
    rowSpacing: 2.0,
    colSpacing: 1.5,
    layerCount: 4,
    shelfColCount: 10,
    depthCount: 2,
    containerCountPerColumn: 1,
    locationLength: 1.2,
    locationWidth: 0.8,
    locationHeight: 0.5,
    locationSpacing: 0.1
});

const toggleWarehouseFormForMain = () => {
    isWarehouseFormVisible.value = !isWarehouseFormVisible.value;
    if (!isWarehouseFormVisible.value) {
        resetWarehouseFormForMain();
    }
};

const resetWarehouseFormForMain = () => {
    warehouseForm.id = null;
    warehouseForm.areaId = '';
    warehouseForm.name = '';
    warehouseForm.description = '';
    warehouseForm.locationCount = 100;
    warehouseForm.rowCount = 5;
    warehouseForm.colCount = 20;
    warehouseForm.rowSpacing = 2.0;
    warehouseForm.colSpacing = 1.5;
    warehouseForm.layerCount = 4;
    warehouseForm.shelfColCount = 10;
    warehouseForm.depthCount = 2;
    warehouseForm.locationLength = 1.2;
    warehouseForm.locationWidth = 0.8;
    warehouseForm.locationHeight = 0.5;
    warehouseForm.locationSpacing = 0.1;
};

// 从表单保存库区
const saveWarehouseFromForm = () => {
    if (!warehouseForm.areaId) {
        showMessage('请选择所属区域', 'warning');
        return;
    }
    
    if (!warehouseForm.name) {
        showMessage('请输入库区名称', 'warning');
        return;
    }
    
    const area = areas.value.find(a => a.id === parseInt(warehouseForm.areaId));
    if (area) {
        if (warehouseForm.id) {
            // 编辑现有库区
            let updated = false;
            for (const a of areas.value) {
                if (a && a.warehouses) {
                    const index = a.warehouses.findIndex(w => w && w.id === warehouseForm.id);
                    if (index !== -1) {
                        a.warehouses[index] = {
                            ...a.warehouses[index],
                            name: warehouseForm.name,
                            description: warehouseForm.description,
                            locationCount: warehouseForm.locationCount,
                            rowCount: warehouseForm.rowCount,
                            colCount: warehouseForm.colCount,
                            rowSpacing: warehouseForm.rowSpacing,
                            colSpacing: warehouseForm.colSpacing,
                            layerCount: warehouseForm.layerCount,
                            shelfColCount: warehouseForm.shelfColCount,
                            depthCount: warehouseForm.depthCount,
                            locationLength: warehouseForm.locationLength,
                            locationWidth: warehouseForm.locationWidth,
                            locationHeight: warehouseForm.locationHeight,
                            locationSpacing: warehouseForm.locationSpacing
                        };
                        updated = true;
                        break;
                    }
                }
            }
            
            if (updated) {
                showMessage('编辑成功', 'success');
            } else {
                showMessage('库区不存在', 'warning');
            }
        } else {
            // 创建新库区
            const newId = Math.max(...area.warehouses.map(item => item.id), 0) + 1;
            area.warehouses.push({
                id: newId,
                name: warehouseForm.name,
                description: warehouseForm.description,
                locationCount: warehouseForm.locationCount,
                rowCount: warehouseForm.rowCount,
                colCount: warehouseForm.colCount,
                rowSpacing: warehouseForm.rowSpacing,
                colSpacing: warehouseForm.colSpacing,
                layerCount: warehouseForm.layerCount,
                shelfColCount: warehouseForm.shelfColCount,
                depthCount: warehouseForm.depthCount,
                locationLength: warehouseForm.locationLength,
                locationWidth: warehouseForm.locationWidth,
                locationHeight: warehouseForm.locationHeight,
                locationSpacing: warehouseForm.locationSpacing
            });
            area.warehouseCount = area.warehouses.length;
            showMessage('新增成功', 'success');
        }
        isWarehouseFormVisible.value = false;
        resetWarehouseFormForMain();
    } else {
        showMessage('所选区域不存在', 'warning');
    }
};

// 库位表单控制
const isLocationFormVisible = ref(false);
const locations = ref([]);

// 临时ID计数器（使用负数，避免与已保存的正数ID冲突）
let nextTempLocationId = -1;
const getNextTempLocationId = () => {
    return nextTempLocationId--;
};

// 临时状态，用于跟踪未保存库位的模型生成状态
const tempModelGenerated = ref(false);

// 根据ID获取库位
const getLocationById = (id) => {
    return locations.value.find(item => item.id === id);
};

const locationForm = reactive({
    id: null,
    belongType: '',
    warehouseId: '',
    locationGroupId: '',
    shelfType: '',
    shelfGroupCount: 1,
    groupSpacing: 0.5,
    layerCount: 4,
    columnCount: 10,
    depthCount: 1,
    containerCountPerColumn: 1,
    rowType: 'double',
    aisleNumbering: '',
    stackingMethod: '',
    stackRows: 1,
    stackColumns: 1,
    palletType: '',
    locationLength: 1.2,
    locationWidth: 0.8,
    locationHeight: 1,
    locationSpacing: 1,
    x: null,
    z: null,
    rotationAngle: 0,
    boxData: []
});

const toggleLocationForm = () => {
    isLocationFormVisible.value = !isLocationFormVisible.value;
    if (isLocationFormVisible.value) {
        resetLocationForm();
    }
};

const resetLocationForm = () => {
    // 预分配正式ID（在保存之前就分配）
    const maxId = locations.value.length > 0 ? Math.max(...locations.value.map(item => item.id)) : 0;
    locationForm.id = maxId + 1;
    locationForm.belongType = '';
    locationForm.warehouseId = '';
    locationForm.locationGroupId = '';
    locationForm.shelfType = '';
    locationForm.shelfGroupCount = 1;
    locationForm.groupSpacing = 0.5;
    locationForm.layerCount = 4;
    locationForm.columnCount = 10;
    locationForm.depthCount = 2;
    locationForm.containerCountPerColumn = 1;
    locationForm.rowType = '';
    locationForm.aisleNumbering = '';
    locationForm.stackingMethod = '';
    locationForm.stackRows = 1;
    locationForm.stackColumns = 1;
    locationForm.palletType = '';
    locationForm.locationLength = 1.2;
    locationForm.locationWidth = 0.8;
    locationForm.locationHeight = 1;
    locationForm.locationSpacing = 1;
    locationForm.x = '';
    locationForm.z = '';
    locationForm.rotationAngle = 0;
    // 重置临时模型生成状态
    tempModelGenerated.value = false;
};

// 验证库位表单数据
const validateLocationForm = () => {
    if (!locationForm.belongType) {
        showMessage('请选择所属类型', 'warning');
        return false;
    }
    
    if (locationForm.belongType === 'warehouse' && !locationForm.warehouseId) {
        showMessage('请选择所属库区', 'warning');
        return false;
    }
    
    if (locationForm.belongType === 'locationGroup' && !locationForm.locationGroupId) {
        showMessage('请选择所属库位组', 'warning');
        return false;
    }
    
    if (!locationForm.shelfType) {
        showMessage('请选择货架类型', 'warning');
        return false;
    }
    
    if (!locationForm.shelfGroupCount) {
        showMessage('请输入货架组数', 'warning');
        return false;
    }
    
    if (locationForm.groupSpacing === undefined || locationForm.groupSpacing === null) {
        showMessage('请输入组间隔', 'warning');
        return false;
    }
    
    if (!locationForm.layerCount) {
        showMessage('请输入层数', 'warning');
        return false;
    }
    
    if (locationForm.shelfType !== 'pallet') {
        if (!locationForm.columnCount) {
            showMessage('请输入货架列数', 'warning');
            return false;
        }
        
        if (!locationForm.depthCount) {
            showMessage('请输入深度', 'warning');
            return false;
        }
    }
    
    if (locationForm.locationLength === undefined || locationForm.locationLength === null) {
        showMessage('请输入库位长度', 'warning');
        return false;
    }
    
    if (locationForm.locationWidth === undefined || locationForm.locationWidth === null) {
        showMessage('请输入库位宽度', 'warning');
        return false;
    }
    
    if (locationForm.locationHeight === undefined || locationForm.locationHeight === null) {
        showMessage('请输入库位高度', 'warning');
        return false;
    }
    
    if (locationForm.shelfType !== 'pallet' && (locationForm.locationSpacing === undefined || locationForm.locationSpacing === null)) {
        showMessage('请输入巷道宽度', 'warning');
        return false;
    }
    
    // 验证码垛方式（仅地面平仓库位）
    if (locationForm.shelfType === 'pallet' && !locationForm.stackingMethod) {
        showMessage('请选择码垛方式', 'warning');
        return false;
    }
    
    // 验证托盘类型（仅地面平仓库位）
    if (locationForm.shelfType === 'pallet' && !locationForm.palletType) {
        showMessage('请选择托盘类型', 'warning');
        return false;
    }
    
    // 验证立柱间隔列数（仅托盘货架和隔板货架）
    if ((locationForm.shelfType === 'palletShelf' || locationForm.shelfType === 'partitionShelf') && !locationForm.containerCountPerColumn) {
        showMessage('请输入立柱间隔列数', 'warning');
        return false;
    }
    
    // 验证巷道编号方式
    if (!locationForm.aisleNumbering) {
        showMessage('请选择巷道编号方式', 'warning');
        return false;
    }
    
    return true;
};

// 保存库位
const saveLocationFromForm = () => {
    if (!validateLocationForm()) {
        return;
    }
    
    // 找到对应的所属名称和描述
    let belongName = '';
    let belongDescription = '';
    if (locationForm.belongType === 'warehouse') {
        // 找到对应的库区名称和描述
        for (const area of areas.value) {
            if (area && area.warehouses) {
                const warehouse = area.warehouses.find(w => w && w.id === parseInt(locationForm.warehouseId));
                if (warehouse) {
                    belongName = `${area.name}-${warehouse.name}`;
                    belongDescription = `${area.description}-${warehouse.description}`;
                    break;
                }
            }
        }
    } else if (locationForm.belongType === 'locationGroup') {
        // 找到对应的库位组名称和描述
        const locationGroup = locationGroups.value.find(g => g && g.id === parseInt(locationForm.locationGroupId));
        if (locationGroup) {
            belongName = locationGroup.name;
            belongDescription = locationGroup.description;
        }
    }
    
    // 生成货架类型名称
    const shelfTypeMap = {
        'ASRSShelf': '自动化立体库位',
        'palletShelf': '托盘货架库位',
        'pallet': '地面平仓库位',
        'partitionShelf': '隔板货架库位',
    };
    const shelfTypeName = shelfTypeMap[locationForm.shelfType] || locationForm.shelfType;
    
    if (locations.value.find(item => item.id === locationForm.id)) {
        // 编辑现有库位
        const index = locations.value.findIndex(item => item.id === locationForm.id);
        if (index !== -1) {
            locations.value[index] = {
                    ...locations.value[index],
                    belongType: locationForm.belongType,
                    warehouseId: locationForm.warehouseId,
                    locationGroupId: locationForm.locationGroupId,
                    belongName: belongName,
                    belongDescription: belongDescription,
                    shelfType: locationForm.shelfType,
                    shelfTypeName: shelfTypeName,
                    shelfGroupCount: locationForm.shelfGroupCount,
                    groupSpacing: locationForm.groupSpacing,
                    layerCount: locationForm.layerCount,
                    columnCount: locationForm.columnCount,
                    depthCount: locationForm.depthCount,
                    containerCountPerColumn: locationForm.containerCountPerColumn,
                    rowType: locationForm.rowType,
                    aisleNumbering: locationForm.aisleNumbering,
                    stackingMethod: locationForm.stackingMethod,
                    stackRows: locationForm.stackRows,
                    stackColumns: locationForm.stackColumns,
                    palletType: locationForm.palletType,
                    locationLength: locationForm.locationLength,
                    locationWidth: locationForm.locationWidth,
                    locationHeight: locationForm.locationHeight,
                    locationSpacing: locationForm.locationSpacing,
                    x: locationForm.x !== '' ? locationForm.x : null,
                    z: locationForm.z !== '' ? locationForm.z : null,
                    rotationAngle: locationForm.rotationAngle,
                    boxData: locationForm.boxData
                };
            showMessage('库位编辑成功', 'success');
        }
    } else {
        // 创建新库位
        const newLocation = {
            id: locationForm.id, // 使用预分配的ID
            belongType: locationForm.belongType,
            warehouseId: locationForm.warehouseId,
            locationGroupId: locationForm.locationGroupId,
            belongName: belongName,
            belongDescription: belongDescription,
            shelfType: locationForm.shelfType,
            shelfTypeName: shelfTypeName,
            shelfGroupCount: locationForm.shelfGroupCount,
            groupSpacing: locationForm.groupSpacing,
            layerCount: locationForm.layerCount,
            columnCount: locationForm.columnCount,
            depthCount: locationForm.depthCount,
            containerCountPerColumn: locationForm.containerCountPerColumn,
            rowType: locationForm.rowType,
            aisleNumbering: locationForm.aisleNumbering,
            stackingMethod: locationForm.stackingMethod,
            stackRows: locationForm.stackRows,
            stackColumns: locationForm.stackColumns,
            palletType: locationForm.palletType,
            locationLength: locationForm.locationLength,
            locationWidth: locationForm.locationWidth,
            locationHeight: locationForm.locationHeight,
            locationSpacing: locationForm.locationSpacing,
            x: locationForm.x !== '' ? locationForm.x : null,
            z: locationForm.z !== '' ? locationForm.z : null,
            rotationAngle: locationForm.rotationAngle,
            createdAt: new Date().toLocaleString('zh-CN'),
            boxData: locationForm.boxData
        };
        
        // 添加到库位列表
        locations.value.push(newLocation);
        
        showMessage('库位保存成功', 'success');
    }
    
    isLocationFormVisible.value = false;
    resetLocationForm();
};

// 编辑库位
const editLocation = (location) => {
    locationForm.id = location.id;
    locationForm.belongType = location.belongType;
    locationForm.warehouseId = location.warehouseId;
    locationForm.locationGroupId = location.locationGroupId;
    locationForm.shelfType = location.shelfType;
    locationForm.shelfGroupCount = location.shelfGroupCount;
    locationForm.groupSpacing = location.groupSpacing;
    locationForm.layerCount = location.layerCount;
    locationForm.columnCount = location.columnCount;
    locationForm.depthCount = location.depthCount;
    locationForm.containerCountPerColumn = location.containerCountPerColumn || 1;
    locationForm.rowType = location.rowType || '';
    locationForm.aisleNumbering = location.aisleNumbering || '';
    locationForm.stackingMethod = location.stackingMethod || '';
    locationForm.stackRows = location.stackRows || 1;
    locationForm.stackColumns = location.stackColumns || 1;
    locationForm.palletType = location.palletType || '';
    locationForm.locationLength = location.locationLength;
    locationForm.locationWidth = location.locationWidth;
    locationForm.locationHeight = location.locationHeight;
    locationForm.locationSpacing = location.locationSpacing;
    locationForm.x = location.x !== undefined && location.x !== null ? location.x : '';
    locationForm.z = location.z !== undefined && location.z !== null ? location.z : '';
    locationForm.rotationAngle = location.rotationAngle || 0;
    isLocationFormVisible.value = true;
};

// 删除库位
const deleteLocation = (location) => {
    showConfirm('确认删除', '确定要删除该库位吗？', () => {
        const index = locations.value.findIndex(item => item.id === location.id);
        if (index !== -1) {
            locations.value.splice(index, 1);
            showMessage('库位删除成功', 'success');
        }
        confirmDialog.visible = false;
    });
};

// 生成模型
const generativeModel = (location) => {    
    // 调用全局的生成模型函数
    if (typeof window !== 'undefined' && window.generateModel) {
        const result = window.generateModel(location);
        // 只有当生成成功时才设置标志和显示成功消息
        if (result) {
            // 设置模型已生成标志
            location.isModelGenerated = true;
            showMessage('模型生成成功', 'success');
        }
        return result;
    } else {
        console.error('全局生成模型函数未定义');
        showMessage('模型生成失败：全局生成模型函数未定义', 'error');
        return false;
    }
};

// 移除模型
const removeModel = (location) => {
    showConfirm('确认移除', '确定要移除该模型吗？', () => {
        // 调用全局的移除模型函数或实现移除逻辑
        if (typeof window !== 'undefined' && window.removeModel) {
            window.removeModel(location);
        } else {
            // 如果没有全局移除函数，实现简单的移除逻辑
            console.log('移除模型:', location);
        }
        // 重置模型已生成标志
        location.isModelGenerated = false;
        showMessage('模型移除成功', 'success');
        confirmDialog.visible = false;
    });
};

// 从表单生成模型
const generativeModelFromForm = () => {
    // 验证表单数据
    if (!validateLocationForm()) {
        return;
    }
    
    // 找到对应的所属名称
    let belongName = '';
    let beloneDescription = '';
    if (locationForm.belongType === 'warehouse') {
        // 找到对应的库区名称
        for (const area of areas.value) {
            if (area && area.warehouses) {
                const warehouse = area.warehouses.find(w => w && w.id === parseInt(locationForm.warehouseId));
                if (warehouse) {
                    belongName = `${area.name}-${warehouse.name}`;
                    beloneDescription = `${area.description}-${warehouse.description}`;
                    break;
                }
            }
        }
    } else if (locationForm.belongType === 'locationGroup') {
        // 找到对应的库位组名称
        const locationGroup = locationGroups.value.find(g => g && g.id === parseInt(locationForm.locationGroupId));
        if (locationGroup) {
            belongName = locationGroup.name;
            beloneDescription = locationGroup.description;
        }
    }
    
    // 总是从表单中获取最新数据创建库位对象
    const location = {
        id: locationForm.id,
        belongType: locationForm.belongType,
        warehouseId: locationForm.warehouseId,
        locationGroupId: locationForm.locationGroupId,
        belongName: belongName,
        belongDescription: beloneDescription,
        shelfType: locationForm.shelfType,
        shelfGroupCount: locationForm.shelfGroupCount,
        groupSpacing: locationForm.groupSpacing,
        layerCount: locationForm.layerCount,
        columnCount: locationForm.columnCount,
        depthCount: locationForm.depthCount,
        containerCountPerColumn: locationForm.containerCountPerColumn,
        rowType: locationForm.rowType,
        aisleNumbering: locationForm.aisleNumbering,
        stackingMethod: locationForm.stackingMethod,
        stackRows: locationForm.stackRows,
        stackColumns: locationForm.stackColumns,
        palletType: locationForm.palletType,
        locationLength: locationForm.locationLength,
        locationWidth: locationForm.locationWidth,
        locationHeight: locationForm.locationHeight,
        locationSpacing: locationForm.locationSpacing,
        x: locationForm.x !== '' ? locationForm.x : null,
        z: locationForm.z !== '' ? locationForm.z : null,
        rotationAngle: locationForm.rotationAngle,
        isModelGenerated: false
    };
    
    // 调用全局的生成模型函数
    if (typeof window !== 'undefined' && window.generateModel) {
        const result = window.generateModel(location);
        // 只有当生成成功时才显示成功消息并更新状态
        if (result) {
            // 检查库位是否已保存
            const savedLocation = locations.value.find(item => item.id === locationForm.id);
            if (savedLocation) {
                // 已保存的库位，更新对应库位的isModelGenerated标志
                savedLocation.isModelGenerated = true;
            } else {
                // 未保存的库位，更新临时状态
                tempModelGenerated.value = true;
            }
            showMessage('模型生成成功', 'success');
        }
    } else {
        console.error('全局生成模型函数未定义');
        showMessage('模型生成失败：全局生成模型函数未定义', 'error');
        return;
    }
};

// 从表单移除模型
const removeModelFromForm = () => {
    // 总是从表单中获取最新数据创建库位对象
    console.log(locationForm)
    const location = {
        id: locationForm.id,
        belongType: locationForm.belongType,
        warehouseId: locationForm.warehouseId,
        locationGroupId: locationForm.locationGroupId,
        shelfType: locationForm.shelfType,
        shelfGroupCount: locationForm.shelfGroupCount,
        groupSpacing: locationForm.groupSpacing,
        layerCount: locationForm.layerCount,
        columnCount: locationForm.columnCount,
        depthCount: locationForm.depthCount,
        containerCountPerColumn: locationForm.containerCountPerColumn,
        rowType: locationForm.rowType,
        aisleNumbering: locationForm.aisleNumbering,
        stackingMethod: locationForm.stackingMethod,
        stackRows: locationForm.stackRows,
        stackColumns: locationForm.stackColumns,
        palletType: locationForm.palletType,
        locationLength: locationForm.locationLength,
        locationWidth: locationForm.locationWidth,
        locationHeight: locationForm.locationHeight,
        locationSpacing: locationForm.locationSpacing,
        x: locationForm.x !== '' ? locationForm.x : null,
        z: locationForm.z !== '' ? locationForm.z : null,
        rotationAngle: locationForm.rotationAngle
    };
    
    // 调用全局的移除模型函数
    if (typeof window !== 'undefined' && window.removeModel) {
        window.removeModel(location);
    } else {
        // 如果没有全局移除函数，实现简单的移除逻辑
        console.log('移除模型:', location);
    }
    
    // 更新状态
    // 检查库位是否已保存
    const savedLocation = locations.value.find(item => item.id === locationForm.id);
    if (savedLocation) {
        // 已保存的库位，更新对应库位的isModelGenerated标志
        savedLocation.isModelGenerated = false;
    } else {
        // 未保存的库位，重置临时状态
        tempModelGenerated.value = false;
    }
    showMessage('模型移除成功', 'success');
};

// 切换区域展开状态
const toggleAreaExpand = (area) => {
    if (area) {
        area.expanded = !area.expanded;
    }
};

// 库位组表单控制
const toggleLocationGroupForm = () => {
    isLocationGroupFormVisible.value = !isLocationGroupFormVisible.value;
    if (!isLocationGroupFormVisible.value) {
        resetLocationGroupForm();
    }
};

const resetLocationGroupForm = () => {
    locationGroupForm.id = null;
    locationGroupForm.name = '';
    locationGroupForm.description = '';
};

// 区域表单控制
const toggleAreaForm = () => {
    isAreaFormVisible.value = !isAreaFormVisible.value;
    if (!isAreaFormVisible.value) {
        resetAreaForm();
    }
};

const resetAreaForm = () => {
    areaForm.id = null;
    areaForm.name = '';
    areaForm.description = '';
};

// 库区表单控制
const toggleWarehouseForm = (area) => {
    if (area) {
        if (area.isWarehouseFormVisible) {
            resetWarehouseForm(area);
        } else {
            area.isWarehouseFormVisible = !area.isWarehouseFormVisible;
        }
    }
};

const resetWarehouseForm = (area) => {
    if (area && area.warehouseForm) {
        area.warehouseForm.id = null;
        area.warehouseForm.name = '';
        area.warehouseForm.description = '';
        area.warehouseForm.locationCount = 100;
        area.warehouseForm.rowCount = 5;
        area.warehouseForm.colCount = 20;
        area.warehouseForm.rowSpacing = 2.0;
        area.warehouseForm.colSpacing = 1.5;
        area.warehouseForm.layerCount = 4;
        area.warehouseForm.shelfColCount = 10;
        area.warehouseForm.depthCount = 2;
        area.warehouseForm.locationLength = 1.2;
        area.warehouseForm.locationWidth = 0.8;
        area.warehouseForm.locationHeight = 0.5;
        area.warehouseForm.locationSpacing = 0.1;
        area.isWarehouseFormVisible = false;
    }
};

// 选择区域
const selectArea = (row) => {
    console.log('选中区域:', row);
};

// 显示消息
const showMessage = (text, type = 'info') => {
    message.text = text;
    message.type = type;
    message.show = true;
    setTimeout(() => {
        message.show = false;
    }, 3000);
};

// 显示确认对话框
const showConfirm = (title, message, callback) => {
    confirmDialog.title = title;
    confirmDialog.message = message;
    confirmDialog.callback = callback;
    confirmDialog.visible = true;
};

// 处理确认对话框的确认按钮点击
const handleConfirm = () => {
    if (confirmDialog.callback) {
        confirmDialog.callback();
    }
    confirmDialog.visible = false;
};

// 处理确认对话框的取消按钮点击
const handleCancel = () => {
    confirmDialog.visible = false;
};

// 保存库位组
const saveLocationGroup = () => {
    if (!locationGroupForm.name) {
        showMessage('请输入库区', 'warning');
        return;
    }
    
    if (locationGroupForm.id) {
        const index = locationGroups.value.findIndex(item => item.id === locationGroupForm.id);
        if (index !== -1) {
            locationGroups.value[index] = {
                ...locationGroups.value[index],
                name: locationGroupForm.name,
                description: locationGroupForm.description
            };
            showMessage('编辑成功', 'success');
        }
    } else {
        const newId = Math.max(...locationGroups.value.map(item => item.id), 0) + 1;
        locationGroups.value.push({
            id: newId,
            name: locationGroupForm.name,
            description: locationGroupForm.description,
            createdAt: new Date().toLocaleString('zh-CN')
        });
        showMessage('新增成功', 'success');
    }
    
    toggleLocationGroupForm();
};

// 编辑库位组
const editLocationGroup = (row) => {
    locationGroupForm.id = row.id;
    locationGroupForm.name = row.name;
    locationGroupForm.description = row.description;
    isLocationGroupFormVisible.value = true;
};

// 删除库位组
const deleteLocationGroup = (row) => {
    showConfirm('确认删除', '确定要删除该库位组吗？', () => {
        const index = locationGroups.value.findIndex(item => item.id === row.id);
        if (index !== -1) {
            locationGroups.value.splice(index, 1);
            showMessage('删除成功', 'success');
        }
        confirmDialog.visible = false;
    });
};

// 保存区域
const saveArea = () => {
    if (!areaForm.name) {
        showMessage('请输入区域', 'warning');
        return;
    }
    
    if (areaForm.id) {
        const index = areas.value.findIndex(item => item.id === areaForm.id);
        if (index !== -1) {
            areas.value[index] = {
                ...areas.value[index],
                name: areaForm.name,
                description: areaForm.description
            };
            showMessage('编辑成功', 'success');
        }
    } else {
        const newId = Math.max(...areas.value.map(item => item.id), 0) + 1;
        areas.value.push({
            id: newId,
            name: areaForm.name,
            description: areaForm.description,
            warehouseCount: 0,
            createdAt: new Date().toLocaleString('zh-CN'),
            expanded: false,
            isWarehouseFormVisible: false,
            warehouseForm: {
                id: null,
                name: '',
                description: '',
                locationCount: 100,
                rowCount: 5,
                colCount: 20,
                rowSpacing: 2.0,
                colSpacing: 1.5,
                layerCount: 4,
                shelfColCount: 10,
                depthCount: 2,
                locationLength: 1.2,
                locationWidth: 0.8,
                locationHeight: 0.5,
                locationSpacing: 0.1
            },
            warehouses: []
        });
        showMessage('新增成功', 'success');
    }
    
    toggleAreaForm();
};

// 编辑区域
const editArea = (row) => {
    areaForm.id = row.id;
    areaForm.name = row.name;
    areaForm.description = row.description;
    isAreaFormVisible.value = true;
};

// 删除区域
const deleteArea = (row) => {
    showConfirm('确认删除', '确定要删除该区域吗？删除后该区域下的所有库区也将被删除。', () => {
        const index = areas.value.findIndex(item => item.id === row.id);
        if (index !== -1) {
            areas.value.splice(index, 1);
            showMessage('删除成功', 'success');
        }
        confirmDialog.visible = false;
    });
};

// 编辑库区
const editWarehouse = (warehouse) => {
    // 找到对应的区域
    let targetArea = null;
    let targetWarehouseIndex = -1;
    
    for (const area of areas.value) {
        if (area && area.warehouses) {
            const index = area.warehouses.findIndex(w => w && w.id === warehouse.id);
            if (index !== -1) {
                targetArea = area;
                targetWarehouseIndex = index;
                break;
            }
        }
    }
    
    if (targetArea && targetWarehouseIndex !== -1) {
        // 填充表单数据
        warehouseForm.id = warehouse.id;
        warehouseForm.areaId = targetArea.id.toString();
        warehouseForm.name = warehouse.name;
        warehouseForm.description = warehouse.description;
        warehouseForm.locationCount = warehouse.locationCount;
        warehouseForm.rowCount = warehouse.rowCount;
        warehouseForm.colCount = warehouse.colCount;
        warehouseForm.rowSpacing = warehouse.rowSpacing;
        warehouseForm.colSpacing = warehouse.colSpacing;
        warehouseForm.layerCount = warehouse.layerCount;
        warehouseForm.shelfColCount = warehouse.shelfColCount;
        warehouseForm.depthCount = warehouse.depthCount;
        warehouseForm.locationLength = warehouse.locationLength;
        warehouseForm.locationWidth = warehouse.locationWidth;
        warehouseForm.locationHeight = warehouse.locationHeight;
        warehouseForm.locationSpacing = warehouse.locationSpacing;
        
        // 显示表单
        isWarehouseFormVisible.value = true;
    }
};

// 删除库区
const deleteWarehouse = (warehouse) => {
    showConfirm('确认删除', '确定要删除该库区吗？删除后该库区内的所有库位也将被删除。', () => {
        // 找到对应的区域和库区索引
        for (const area of areas.value) {
            if (area && area.warehouses) {
                const index = area.warehouses.findIndex(w => w && w.id === warehouse.id);
                if (index !== -1) {
                    area.warehouses.splice(index, 1);
                    area.warehouseCount = area.warehouses.length;
                    showMessage('删除成功', 'success');
                    break;
                }
            }
        }
        confirmDialog.visible = false;
    });
};
</script>

<style scoped>
/* 基础响应式设置 */
* {
    box-sizing: border-box;
}

html, body {
    margin: 0;
    padding: 0;
    height: 100%;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
}

.data-maintenance {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background-color: #ffffff;
    /* 主题色变量 */
    --primary-color: #cd3e3a;
    --primary-hover: #b53532;
    --success-color: #67c23a;
    --success-hover: #5daf34;
    --danger-color: #f56c6c;
    --danger-hover: #e74c4c;
    --warning-color: #e6a23c;
    --info-color: #909399;
    --light-bg: #f8f8f8;
    --border-color: #e0e0e0;
    --text-primary: #333;
    --text-secondary: #666;
    --text-light: #999;
    --border-radius: 6px;
    --box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    --transition: all 0.2s ease;
}

/* 子标题样式 */
.subheader {
    padding: 0 20px;
    background-color: var(--light-bg);
    border-bottom: 1px solid var(--border-color);
    position: relative;
    width: 100%;
    min-height: 60px;
    max-height: 80px;
    height: 8%;
    display: flex;
    align-items: center;
    justify-content: flex-start;
    flex-shrink: 0;
}

.subheader-content {
    color: var(--text-primary);
    font-size: 14px;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 20px;
    width: 100%;
    overflow-x: auto;
    padding: 8px 0;
    flex-shrink: 0;
}

.subheader-content-settings {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    cursor: pointer;
    padding: 10px 16px;
    border-radius: var(--border-radius);
    transition: var(--transition);
    text-align: center;
    min-width: 80px;
}

.subheader-content-settings:hover {
    background-color: #e8e8e8;
}

.subheader-content-settings.active {
    background-color: var(--primary-color);
    color: white;
    box-shadow: 0 4px 8px rgba(205, 62, 58, 0.3);
}

.subheader-content-settings.active .subheader-content-settings-text {
    color: white;
}

.subheader-content-settings-text {
    font-size: 14px;
    font-weight: 500;
    color: var(--text-primary);
}

/* 主内容区域 */
.main-content {
    padding: 24px;
    background-color: #ffffff;
    flex: 1;
    overflow-y: auto;
    min-height: 0;
}

/* 内容头部 */
.content-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 24px;
    padding-bottom: 16px;
    border-bottom: 2px solid var(--border-color);
}

.content-header h3 {
    margin: 0;
    font-size: 1.6rem;
    font-weight: 600;
    color: var(--text-primary);
    display: flex;
    align-items: center;
    gap: 10px;
}

.content-header h3::before {
    content: '';
    width: 4px;
    height: 20px;
    background-color: var(--primary-color);
    border-radius: 2px;
}

/* 内容区域 */
.location-group-content,
.area-content,
.warehouse-content,
.location-content {
    padding: 0;
}

/* 表单容器 */
.form-container {
    background-color: var(--light-bg);
    padding: 24px;
    border-radius: var(--border-radius);
    margin-bottom: 24px;
    box-shadow: var(--box-shadow);
    border: 1px solid var(--border-color);
}

.inline-form {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.form-item {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    flex-wrap: wrap;
}

.form-item label {
    width: 120px;
    font-weight: 500;
    color: var(--text-primary);
    margin-top: 8px;
    flex-shrink: 0;
}

.form-input,
.form-textarea,
.form-select {
    flex: 1;
    padding: 10px 16px;
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    font-size: 14px;
    transition: var(--transition);
    min-width: 200px;
    background-color: white;
}

.form-input:focus,
.form-textarea:focus,
.form-select:focus {
    outline: none;
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px rgba(205, 62, 58, 0.1);
    transform: translateY(-1px);
}

.form-textarea {
    resize: vertical;
    min-height: 80px;
}

.form-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: 15px;
}

.form-grid .form-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
}

.form-grid .form-item label {
    width: 100%;
    margin-top: 0;
}

.form-input-small {
    width: 150px;
}

.form-actions {
    display: flex;
    gap: 10px;
    margin-top: 10px;
    padding-top: 16px;
    border-top: 1px solid var(--border-color);
}

/* 表格样式 */
.table-container {
    margin-bottom: 24px;
    overflow-x: auto;
    border-radius: var(--border-radius);
    box-shadow: var(--box-shadow);
}

.data-table {
    width: 100%;
    border-collapse: collapse;
    background-color: white;
    border-radius: var(--border-radius);
    overflow: hidden;
}

.data-table th,
.data-table td {
    padding: 14px 16px;
    text-align: left;
    vertical-align: middle;
    border-bottom: 1px solid var(--border-color);
    transition: var(--transition);
    font-size: 14px;
}

.data-table th {
    background-color: var(--light-bg);
    font-weight: 600;
    color: var(--text-primary);
    white-space: nowrap;
    position: sticky;
    top: 0;
    z-index: 10;
}

.data-table tr:hover {
    background-color: #f5f5f5;
}

.data-table tr:nth-child(even) {
    background-color: #f9f9f9;
}

.table-row {
    cursor: pointer;
    transition: var(--transition);
}

.table-row:hover {
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.expanded-row {
    background-color: #f9f9f9;
}

.expanded-content {
    padding: 20px;
    background-color: #f9f9f9;
    border-top: 1px solid var(--border-color);
}

.warehouse-sections {
    padding: 20px;
    background-color: #f9f9f9;
    border-radius: var(--border-radius);
    margin-top: 16px;
}

.section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 15px;
    padding-bottom: 10px;
    border-bottom: 1px solid var(--border-color);
}

.section-header h4 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--text-primary);
}

.shelf-config,
.shelf-params {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 12px;
    color: var(--text-secondary);
}

.shelf-config span,
.shelf-params span {
    padding: 4px 8px;
    background-color: white;
    border-radius: var(--border-radius);
    border: 1px solid var(--border-color);
}

/* 操作按钮 */
.action-buttons {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    justify-content: flex-start;
    align-items: center;
    vertical-align: middle;
    min-height: 40px;
}

.action-buttons button {
    vertical-align: middle;
}

/* 展开单元格 */
.expand-cell {
    vertical-align: middle;
    padding: 14px 16px;
    text-align: center;
}

/* 按钮样式 */
.btn {
    padding: 8px 16px;
    border: none;
    border-radius: var(--border-radius);
    font-size: 14px;
    cursor: pointer;
    transition: var(--transition);
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 500;
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.btn:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

.btn:active {
    transform: translateY(0);
    box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.btn-primary {
    background-color: var(--primary-color);
    color: white;
}

.btn-primary:hover {
    background-color: var(--primary-hover);
}

.btn-success {
    background-color: var(--success-color);
    color: white;
}

.btn-success:hover {
    background-color: var(--success-hover);
}

.btn-danger {
    background-color: var(--danger-color);
    color: white;
}

.btn-danger:hover {
    background-color: var(--danger-hover);
}

.btn-default {
    background-color: var(--light-bg);
    color: var(--text-primary);
    border: 1px solid var(--border-color);
}

.btn-default:hover {
    background-color: #e0e0e0;
}

.btn-sm {
    padding: 6px 12px;
    font-size: 12px;
}

.btn-expand {
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-secondary);
    font-size: 12px;
    padding: 0;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--transition);
}

.btn-expand:hover {
    color: var(--primary-color);
}

/* 分隔线 */
.divider {
    display: flex;
    align-items: center;
    margin: 20px 0;
    color: var(--primary-color);
    font-weight: 600;
}

.divider::before {
    content: '';
    flex: 1;
    height: 1px;
    background-color: var(--border-color);
    margin-right: 10px;
}

.divider::after {
    content: '';
    flex: 1;
    height: 1px;
    background-color: var(--border-color);
    margin-left: 10px;
}

/* 对话框 */
.dialog-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.dialog {
    background-color: white;
    border-radius: var(--border-radius);
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
    width: 400px;
    max-width: 90%;
    overflow: hidden;
}

.dialog-header {
    padding: 16px 20px;
    border-bottom: 1px solid var(--border-color);
    font-weight: 600;
    color: var(--text-primary);
    background-color: var(--light-bg);
}

.dialog-content {
    padding: 20px;
    color: var(--text-secondary);
}

.dialog-footer {
    padding: 16px 20px;
    border-top: 1px solid var(--border-color);
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    background-color: var(--light-bg);
}

/* 动画 */
@keyframes slideIn {
    from {
        transform: translateX(100%);
        opacity: 0;
    }
    to {
        transform: translateX(0);
        opacity: 1;
    }
}

/* 表格列宽 */
.col-name {
    width: 200px;
}

.col-desc {
    width: auto;
    min-width: 200px;
}

.col-time {
    width: 180px;
}

.col-action {
    width: 180px;
}

.col-expand {
    width: 40px;
}

.col-count {
    width: 100px;
}

.col-config {
    width: 300px;
}

.col-params {
    width: 300px;
}

.col-warehouse {
    width: 150px;
}

.col-status {
    width: 100px;
}

/* 响应式样式 */
@media (max-width: 768px) {
    .subheader {
        padding: 0 12px;
        min-height: 50px;
    }
    
    .subheader-content {
        gap: 12px;
    }
    
    .subheader-content-settings {
        padding: 6px 10px;
        min-width: 70px;
    }
    
    .subheader-content-settings-text {
        font-size: 12px;
    }
    
    .main-content {
        padding: 16px;
    }
    
    .content-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
        margin-bottom: 20px;
    }
    
    .content-header h3 {
        font-size: 1.3rem;
    }
    
    .form-item {
        flex-direction: column;
        align-items: stretch;
    }
    
    .form-item label {
        width: 100%;
        margin-top: 0;
        margin-bottom: 6px;
    }
    
    .form-input,
    .form-textarea,
    .form-select {
        min-width: 100%;
    }
    
    .form-grid {
        grid-template-columns: 1fr;
    }
    
    .table-container {
        margin-bottom: 16px;
    }
    
    .data-table th,
    .data-table td {
        padding: 10px 12px;
        font-size: 13px;
    }
    
    .action-buttons {
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
    }
    
    .btn {
        padding: 6px 12px;
        font-size: 13px;
    }
    
    .btn-sm {
        padding: 4px 10px;
        font-size: 11px;
    }
    
    .expanded-content {
        padding: 16px;
    }
    
    .warehouse-sections {
        padding: 16px;
    }
}

@media (max-width: 480px) {
    .subheader {
        min-height: 45px;
    }
    
    .subheader-content-settings {
        flex-direction: row;
        gap: 6px;
        min-width: auto;
    }
    
    .main-content {
        padding: 12px;
    }
    
    .form-container {
        padding: 16px;
        margin-bottom: 16px;
    }
    
    .data-table th,
    .data-table td {
        padding: 8px 10px;
        font-size: 12px;
    }
    
    .shelf-config,
    .shelf-params {
        font-size: 11px;
        gap: 6px;
    }
    
    .dialog {
        width: 95%;
        max-width: 95%;
    }
    
    .message {
        top: 10px;
        right: 10px;
        left: 10px;
        margin: 0 auto;
        max-width: calc(100% - 20px);
    }
}

.expand-cell {
    padding: 14px 16px;
    text-align: center;
}

.text-center {
    text-align: center;
}

@media (max-width: 1200px) {
    .form-grid {
        grid-template-columns: repeat(2, 1fr);
    }
    
    .col-config,
    .col-params {
        width: 200px;
    }
}

@media (max-width: 768px) {
    .form-item {
        flex-direction: column;
        align-items: flex-start;
    }
    
    .form-item label {
        width: 100%;
        margin-bottom: 5px;
    }
    
    .form-grid {
        grid-template-columns: 1fr;
    }
    
    .action-buttons {
        flex-direction: column;
        align-items: flex-start;
    }
    
    .content-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
    }
}
</style>
