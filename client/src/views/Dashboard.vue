<template>
  <div class="dashboard">
    <div class="page-header">
      <h2>{{ t('dashboard.title') }}</h2>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <!-- Key Performance Indicators -->
      <div class="kpi-section">
        <h3 class="section-title">{{ t('dashboard.kpi.title') }}</h3>
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t('dashboard.kpi.ordersFulfilled') }}</span>
            </div>
            <div class="kpi-value">{{ kpis.delivered }}</div>
            <div class="kpi-goal">{{ t('dashboard.kpi.deliveredOfTotal', { total: kpis.total, percent: formatPercent(kpis.deliveredRate) }) }}</div>
            <div class="kpi-progress-bar">
              <div class="kpi-progress" :style="{ width: (kpis.deliveredRate || 0) + '%' }"></div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t('dashboard.kpi.orderFillRate') }}</span>
            </div>
            <div class="kpi-value">{{ formatPercent(kpis.fillRate) }}</div>
            <div class="kpi-goal">{{ t('dashboard.kpi.fillRateTarget', { target: FILL_RATE_TARGET }) }}</div>
            <div class="kpi-progress-bar">
              <div class="kpi-progress" :style="{ width: Math.min((kpis.fillRate || 0) / FILL_RATE_TARGET * 100, 100) + '%' }"></div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t(selectedPeriod === 'all' ? 'dashboard.kpi.revenueYTD' : 'dashboard.kpi.revenueMTD') }}</span>
            </div>
            <div class="kpi-value">{{ formatCurrency(summary.total_orders_value || 0, selectedCurrency) }}</div>
            <div class="kpi-goal">
              {{ t(isRevenueSubset ? 'dashboard.kpi.companyTarget' : 'dashboard.kpi.staticTarget', { target: formatCurrency(revenueGoal, selectedCurrency) }) }}
              <template v-if="!isRevenueSubset">({{ revenueVariance }})</template>
            </div>
            <div class="kpi-progress-bar">
              <div class="kpi-progress" :style="{ width: Math.min(((summary.total_orders_value || 0) / revenueGoal * 100), 100) + '%' }"></div>
            </div>
          </div>

          <div class="kpi-card">
            <div class="kpi-header">
              <span class="kpi-label">{{ t('dashboard.kpi.avgDeliveryTime') }}</span>
            </div>
            <div class="kpi-value">{{ formatDays(orderHealthMetrics.avgFulfillmentDays) }}</div>
            <div class="kpi-goal">{{ t('dashboard.kpi.basedOnDelivered', { count: orderHealthMetrics.datedDeliveries }) }}</div>
          </div>
        </div>
      </div>

      <!-- Summary Section -->
      <div class="summary-section">
        <h3 class="section-title">{{ t('dashboard.summary.title') }}</h3>
      </div>

      <!-- Charts Grid -->
      <div class="charts-grid">
        <!-- Order Health Dashboard -->
        <div class="card chart-card">
          <div class="card-header">
            <h3 class="card-title">{{ t('dashboard.orderHealth.title') }}</h3>
          </div>
          <div class="chart-content">
            <div class="order-health-container">
              <!-- Left: Donut Chart -->
              <div class="order-health-chart">
                <svg viewBox="0 0 200 200" class="donut-svg-compact">
                  <circle cx="100" cy="100" r="65" fill="none" stroke="#e2e8f0" stroke-width="25"/>
                  <!-- One focusable arc per status that has orders -->
                  <circle
                    v-for="segment in donutSegments"
                    :key="segment.key"
                    class="donut-segment"
                    cx="100" cy="100" r="65" fill="none" stroke-width="25"
                    :stroke="segment.color"
                    :stroke-dasharray="`${segment.length} ${CIRCUMFERENCE}`"
                    :stroke-dashoffset="-segment.offset"
                    transform="rotate(-90 100 100)"
                    tabindex="0"
                    role="img"
                    :aria-label="describeTooltip(statusContent(segment))"
                    v-on="tooltipEvents(() => statusContent(segment), arcAnchor(segment))"
                  />
                  <text x="100" y="90" text-anchor="middle" class="donut-center-label">{{ t('dashboard.orderHealth.total') }}</text>
                  <text x="100" y="120" text-anchor="middle" class="donut-center-value">{{ orderHealthMetrics.totalOrders }}</text>
                </svg>
                <div class="donut-legend-compact">
                  <!-- Not tab stops (the arcs are), but an easier target for hover and tap -->
                  <div
                    v-for="status in STATUS_SERIES"
                    :key="status.key"
                    class="legend-item-compact"
                    v-on="statusData[status.key] ? tooltipEvents(() => statusContent(status)) : {}"
                  >
                    <span class="legend-dot" :style="{ background: status.color }"></span>{{ t(`status.${status.key}`) }}
                  </div>
                </div>
              </div>

              <!-- Right: Health Metrics -->
              <div class="order-health-metrics">
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.revenue') }}</div>
                  <div class="health-metric-value">{{ formatCurrency(orderHealthMetrics.totalValue, selectedCurrency) }}</div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.avgOrderValue') }}</div>
                  <div class="health-metric-value">{{ formatCurrency(orderHealthMetrics.avgOrderValue, selectedCurrency) }}</div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.onTimeRate') }}</div>
                  <div class="health-metric-value" :class="onTimeClass">
                    {{ formatPercent(orderHealthMetrics.onTimeRate) }}
                  </div>
                </div>
                <div class="health-metric">
                  <div class="health-metric-label">{{ t('dashboard.orderHealth.avgFulfillmentDays') }}</div>
                  <div class="health-metric-value">{{ formatDays(orderHealthMetrics.avgFulfillmentDays) }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Inventory by Category -->
        <div class="card chart-card">
          <div class="card-header">
            <h3 class="card-title">{{ t('dashboard.inventoryValue.title') }}</h3>
          </div>
          <div class="chart-content">
            <div class="horizontal-bar-chart" v-if="categoryData.length > 0">
              <!-- The whole row is the hit target, as a small category draws a very short bar -->
              <div
                v-for="cat in categoryData"
                :key="cat.name"
                class="h-bar-item"
                tabindex="0"
                role="img"
                :aria-label="describeTooltip(categoryContent(cat))"
                v-on="tooltipEvents(() => categoryContent(cat))"
              >
                <div class="h-bar-label">{{ translateCategory(cat.name) }}</div>
                <div class="h-bar-container">
                  <div class="h-bar" :style="{ width: (cat.value / maxCategoryValue * 100) + '%', background: cat.color }">
                    <span class="h-bar-value">{{ formatCompactCurrency(cat.value, selectedCurrency) }}</span>
                  </div>
                </div>
              </div>
            </div>
            <div v-else class="no-data">{{ t('dashboard.inventoryShortages.noData') }}</div>
          </div>
        </div>

        <!-- Inventory Shortages -->
        <div class="card chart-card full-width">
          <div class="card-header">
            <h3 class="card-title">{{ t('dashboard.inventoryShortages.title') }} ({{ backlogItems.length }})</h3>
            <span v-if="selectedPeriod !== 'all' || selectedStatus !== 'all'" class="header-meta">{{ t('dashboard.inventoryShortages.filterNote') }}</span>
          </div>
          <div v-if="backlogItems.length === 0" class="no-backlog">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="success-icon">
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <p class="no-backlog-text">{{ t('dashboard.inventoryShortages.noShortages') }}</p>
          </div>
          <RecordCards
            v-else-if="isPhone"
            :records="shortageCards"
            :label="t('dashboard.inventoryShortages.title')"
            openable
            @open="showBacklogDetail"
          >
            <template #actions="{ record }">
              <button
                v-if="!record.source.has_purchase_order"
                type="button"
                class="btn btn-primary"
                @click="openPOModal(record.source)"
              >
                {{ t('purchaseOrder.create') }}
              </button>
              <button v-else type="button" class="btn btn-secondary" @click="viewPO(record.source)">
                {{ t('purchaseOrder.view') }}
              </button>
            </template>
          </RecordCards>
          <div v-else class="table-container">
            <table>
              <thead>
                <tr>
                  <th>{{ t('dashboard.inventoryShortages.orderId') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.sku') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.itemName') }}</th>
                  <th class="num">{{ t('dashboard.inventoryShortages.quantityNeeded') }}</th>
                  <th class="num">{{ t('dashboard.inventoryShortages.quantityAvailable') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.shortage') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.daysDelayed') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.priority') }}</th>
                  <th>{{ t('dashboard.inventoryShortages.actions') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in backlogItems"
                  :key="item.id"
                >
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;"><strong>{{ item.order_id }}</strong></td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;"><strong>{{ item.item_sku }}</strong></td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;">{{ translateProductName(item.item_name) }}</td>
                  <td class="num" @click="showBacklogDetail(item)" style="cursor: pointer;">{{ item.quantity_needed }}</td>
                  <td class="num" @click="showBacklogDetail(item)" style="cursor: pointer;">{{ item.quantity_available }}</td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;">
                    <span class="badge danger">
                      {{ Math.abs(item.quantity_needed - item.quantity_available) }} {{ t('dashboard.inventoryShortages.unitsShort') }}
                    </span>
                  </td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;">
                    <span :style="{ color: item.days_delayed > 7 ? 'var(--color-danger)' : 'var(--color-warning)', fontWeight: 600 }">
                      {{ item.days_delayed }} {{ t('dashboard.inventoryShortages.days') }}
                    </span>
                  </td>
                  <td @click="showBacklogDetail(item)" style="cursor: pointer;">
                    <span :class="['badge', item.priority]">
                      {{ translatePriority(item.priority) }}
                    </span>
                  </td>
                  <td>
                    <button
                      v-if="!item.has_purchase_order"
                      @click.stop="openPOModal(item)"
                      class="btn btn-primary btn-sm po-button create"
                    >
                      {{ t('purchaseOrder.create') }}
                    </button>
                    <button
                      v-else
                      @click.stop="viewPO(item)"
                      class="btn btn-secondary btn-sm po-button view"
                    >
                      {{ t('purchaseOrder.view') }}
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Top Products Table -->
        <div class="card chart-card full-width">
          <div class="card-header">
            <h3 class="card-title">{{ t('dashboard.topProducts.title') }}</h3>
          </div>
          <RecordCards
            v-if="isPhone"
            :records="productCards"
            :label="t('dashboard.topProducts.title')"
            openable
            @open="showProductDetail"
          />
          <div v-else class="table-container">
            <table>
              <thead>
                <tr>
                  <th>{{ t('dashboard.topProducts.product') }}</th>
                  <th>{{ t('dashboard.topProducts.sku') }}</th>
                  <th>{{ t('dashboard.topProducts.category') }}</th>
                  <th class="num">{{ t('dashboard.topProducts.unitsOrdered') }}</th>
                  <th class="num">{{ t('dashboard.topProducts.revenue') }}</th>
                  <th>{{ t('dashboard.topProducts.firstOrder') }}</th>
                  <th>{{ t('dashboard.topProducts.stockStatus') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="item in topProducts"
                  :key="item.sku"
                  class="clickable-row"
                  @click="showProductDetail(item)"
                >
                  <td><strong>{{ translateProductName(item.name) }}</strong></td>
                  <td>{{ item.sku }}</td>
                  <td>{{ translateCategory(item.category) }}</td>
                  <td class="num">{{ item.unitsOrdered }}</td>
                  <td class="num"><strong>{{ formatCurrency(item.revenue, selectedCurrency) }}</strong></td>
                  <td>{{ formatDate(item.firstOrderDate) }}</td>
                  <td>
                    <span :class="['badge', getStockBadge(item.stockLevel)]">
                      {{ translateStockLevel(item.stockLevel) }}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <ChartTooltip :tooltip="tooltip" />

    <ProductDetailModal
      :is-open="showProductModal"
      :product="selectedProduct"
      @close="showProductModal = false"
    />

    <BacklogDetailModal
      :is-open="showBacklogModal"
      :backlog-item="selectedBacklogItem"
      @close="showBacklogModal = false"
    />

    <PurchaseOrderModal
      :is-open="showPOModal"
      :backlog-item="selectedBacklogForPO"
      :mode="poModalMode"
      @close="showPOModal = false"
      @po-created="handlePOCreated"
      @po-exists="markHasPO"
    />
  </div>
</template>

<script>
import { ref, onMounted, computed, watch } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency, formatCompactCurrency } from '../utils/currency'
import { formatLocalDate } from '../utils/date'
import { useRequestGuard } from '../composables/useRequestGuard'
import PurchaseOrderModal from '../components/PurchaseOrderModal.vue'
import ProductDetailModal from '../components/ProductDetailModal.vue'
import BacklogDetailModal from '../components/BacklogDetailModal.vue'
import RecordCards from '../components/RecordCards.vue'
import { useIsPhone } from '../composables/useIsPhone'
import ChartTooltip from '../components/ChartTooltip.vue'
import { useChartTooltip, describeTooltip } from '../composables/useChartTooltip'

// Radius 65 donut
const CIRCUMFERENCE = 2 * Math.PI * 65
// Static business target, not derived from data
const FILL_RATE_TARGET = 95
// Donut and legend order
const STATUS_SERIES = [
  { key: 'delivered', color: '#10b981' },
  { key: 'shipped', color: '#3b82f6' },
  { key: 'processing', color: '#f59e0b' },
  { key: 'backordered', color: '#ef4444' }
]

export default {
  name: 'Dashboard',
  components: {
    ProductDetailModal,
    BacklogDetailModal,
    PurchaseOrderModal,
    RecordCards,
    ChartTooltip
  },
  setup() {
    const { t, currentCurrency, translateProductName, translateWarehouse } = useI18n()
    const { tooltip, tooltipEvents, hideTooltip } = useChartTooltip()
    const loading = ref(true)
    const error = ref(null)
    const summary = ref({})
    const allOrders = ref([])
    const inventoryItems = ref([])
    // Unfiltered, used only to look up product details by SKU
    const allInventory = ref([])

    // Modal state
    const showProductModal = ref(false)
    const selectedProduct = ref(null)
    const showBacklogModal = ref(false)
    const selectedBacklogItem = ref(null)
    const showPOModal = ref(false)
    const selectedBacklogForPO = ref(null)
    const poModalMode = ref('create')

    // Use shared filters
    const {
      selectedPeriod,
      selectedLocation,
      selectedCategory,
      selectedStatus,
      getCurrentFilters
    } = useFilters()

    const revenueGoal = computed(() => {
      // $800K per month, so if looking at all months (12 months), goal is 12 * 800K = 9.6M
      const monthlyGoal = 800000
      if (selectedPeriod.value === 'all') {
        return monthlyGoal * 12 // $9,600,000 for the full year
      }
      return monthlyGoal // $800,000 for a single month
    })

    // The revenue target is company-wide, so don't compare a subset against it
    const isRevenueSubset = computed(() =>
      selectedLocation.value !== 'all' || selectedCategory.value !== 'all' || selectedStatus.value !== 'all'
    )

    const revenueVariance = computed(() => {
      const variance = ((summary.value.total_orders_value || 0) / revenueGoal.value - 1) * 100
      return `${variance > 0 ? '+' : ''}${variance.toFixed(1)}%`
    })

    const statusData = computed(() => {
      const counts = { delivered: 0, shipped: 0, processing: 0, backordered: 0 }
      allOrders.value.forEach(order => {
        const status = order.status.toLowerCase()
        if (counts[status] !== undefined) counts[status]++
      })
      return counts
    })

    const orderHealthMetrics = computed(() => {
      const totalOrders = allOrders.value.length
      const totalValue = allOrders.value.reduce((sum, order) => sum + (order.total_value || 0), 0)
      const avgOrderValue = totalOrders > 0 ? totalValue / totalOrders : 0

      // Only delivered orders with the needed dates count; null means no data
      const delivered = allOrders.value.filter(o => o.status.toLowerCase() === 'delivered')

      // On time = delivered on or before the expected day
      const withBothDates = delivered.filter(o => o.actual_delivery && o.expected_delivery)
      const onTime = withBothDates.filter(o => o.actual_delivery.slice(0, 10) <= o.expected_delivery.slice(0, 10)).length
      const onTimeRate = withBothDates.length > 0 ? (onTime / withBothDates.length) * 100 : null

      // Days from order to delivery
      const durations = delivered
        .map(o => (new Date(o.actual_delivery) - new Date(o.order_date)) / (1000 * 60 * 60 * 24))
        .filter(Number.isFinite)
      const avgFulfillmentDays = durations.length > 0
        ? durations.reduce((sum, days) => sum + Math.round(days), 0) / durations.length
        : null

      return {
        totalOrders,
        totalValue,
        avgOrderValue,
        onTimeRate,
        avgFulfillmentDays,
        datedDeliveries: durations.length
      }
    })

    // Fulfilled = delivered orders; fill rate = share of orders not backordered
    const kpis = computed(() => {
      const total = allOrders.value.length
      const { delivered, backordered } = statusData.value
      return {
        total,
        delivered,
        deliveredRate: total > 0 ? (delivered / total) * 100 : null,
        fillRate: total > 0 ? ((total - backordered) / total) * 100 : null
      }
    })

    const onTimeClass = computed(() => {
      const rate = orderHealthMetrics.value.onTimeRate
      if (rate === null) return ''
      if (rate >= 90) return 'metric-good'
      return rate >= 75 ? 'metric-warning' : 'metric-bad'
    })

    const formatPercent = (value) => value === null ? '-' : `${value.toFixed(1)}%`
    const formatDays = (value) => value === null ? '-' : value.toFixed(1)

    const categoryData = computed(() => {
      // Group inventory by category and calculate values
      // Filter inventory items to only include those with orders in the selected period
      const categoryMap = {}

      // Use a single neutral slate/gray color for all categories
      const singleColor = '#64748b' // Neutral slate gray color

      // Get SKUs from orders in the filtered time period
      const orderedSkus = new Set()
      allOrders.value.forEach(order => {
        if (order.items) {
          order.items.forEach(item => {
            orderedSkus.add(item.sku)
          })
        }
      })

      // Only include inventory items that have orders in the selected period
      // If no period is selected (all), include all inventory items
      const itemsToInclude = selectedPeriod.value === 'all'
        ? inventoryItems.value
        : inventoryItems.value.filter(item => orderedSkus.has(item.sku))

      itemsToInclude.forEach(item => {
        const cat = item.category.toLowerCase()
        if (!categoryMap[cat]) {
          categoryMap[cat] = {
            name: item.category,
            value: 0,
            color: singleColor,
            category: cat,
            count: 0
          }
        }
        categoryMap[cat].value += item.quantity_on_hand * item.unit_cost
        categoryMap[cat].count += 1
      })

      return Object.values(categoryMap)
    })

    const maxCategoryValue = computed(() => {
      if (categoryData.value.length === 0) return 1
      return Math.max(...categoryData.value.map(c => c.value))
    })

    const orderTrendData = computed(() => {
      // Group orders by month from the actual data
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

      // Initialize all months with 0 orders
      const monthMap = {}
      monthNames.forEach(month => {
        monthMap[month] = { month, orders: 0 }
      })

      // Count orders for each month
      if (Array.isArray(allOrders.value)) {
        allOrders.value.forEach(order => {
          if (order && order.order_date) {
            const date = new Date(order.order_date)
            const monthIndex = date.getMonth()
            // Check if monthIndex is valid (0-11)
            if (!isNaN(monthIndex) && monthIndex >= 0 && monthIndex <= 11) {
              const monthName = monthNames[monthIndex]
              monthMap[monthName].orders++
            }
          }
        })
      }

      // Return all months in order
      return monthNames.map(month => monthMap[month])
    })

    const maxOrderCount = computed(() => {
      if (orderTrendData.value.length === 0) return 10
      const max = Math.max(...orderTrendData.value.map(d => d.orders))
      // Round up to nearest 10 for cleaner axis, minimum 10
      return Math.max(10, Math.ceil(max / 10) * 10)
    })

    const topProducts = computed(() => {
      // Calculate top products from filtered order data
      const productMap = {}

      // allOrders is already filtered by API based on: month, warehouse, category, status
      allOrders.value.forEach(order => {
        if (order.items) {
          order.items.forEach(item => {
            const sku = item.sku

            // Orders are already filtered by the API; inventory is only a lookup
            const invItem = allInventory.value.find(i => i.sku === sku)

            if (!productMap[sku]) {
              productMap[sku] = {
                name: item.name,
                sku: sku,
                category: invItem?.category || 'Unknown',
                warehouse: invItem?.warehouse || 'Unknown',
                quantityOnHand: invItem?.quantity_on_hand,
                reorderPoint: invItem?.reorder_point,
                unitsOrdered: 0,
                revenue: 0,
                stockLevel: invItem ? (invItem.quantity_on_hand > invItem.reorder_point ? 'In Stock' : 'Low Stock') : 'Unknown',
                firstOrderDate: order.order_date
              }
            } else {
              // Update to EARLIEST order date (to show January at top when selecting All Months)
              if (order.order_date && (!productMap[sku].firstOrderDate || order.order_date < productMap[sku].firstOrderDate)) {
                productMap[sku].firstOrderDate = order.order_date
              }
            }
            productMap[sku].unitsOrdered += item.quantity
            productMap[sku].revenue += item.quantity * item.unit_price
          })
        }
      })

      return Object.values(productMap)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 12)
    })

    const allBacklogItems = ref([])

    // Backlog items carry the warehouse and category of their order
    const backlogItems = computed(() => allBacklogItems.value.filter(item =>
      (selectedLocation.value === 'all' || item.warehouse === selectedLocation.value) &&
      (selectedCategory.value === 'all' || item.category?.toLowerCase() === selectedCategory.value)
    ))

    const nextRequest = useRequestGuard()

    const loadData = async () => {
      const isCurrent = nextRequest()
      try {
        loading.value = true
        error.value = null
        hideTooltip()
        const filters = getCurrentFilters()

        const [summaryData, ordersData, inventoryData, lookupData, backlogData] = await Promise.all([
          api.getDashboardSummary(filters),
          api.getOrders(filters),
          api.getInventory(filters),
          api.getInventory(),
          api.getBacklog()
        ])
        if (!isCurrent()) return

        summary.value = summaryData
        allOrders.value = ordersData
        inventoryItems.value = inventoryData
        allInventory.value = lookupData
        allBacklogItems.value = backlogData
      } catch (err) {
        if (isCurrent()) error.value = 'Failed to load dashboard data: ' + err.message
      } finally {
        if (isCurrent()) loading.value = false
      }
    }

    // Compute total orders once for efficiency
    const totalOrders = computed(() => {
      return statusData.value.delivered + statusData.value.shipped +
             statusData.value.processing + statusData.value.backordered
    })

    const getCircleSegment = (value) => {
      return totalOrders.value > 0 ? (value / totalOrders.value) * CIRCUMFERENCE : 0
    }

    // Arcs to draw: statuses with no orders get none, each starts where the previous ends
    const donutSegments = computed(() => {
      let offset = 0
      return STATUS_SERIES.filter(status => statusData.value[status.key] > 0).map(status => {
        const length = getCircleSegment(statusData.value[status.key])
        const segment = { ...status, length, offset }
        offset += length
        return segment
      })
    })

    // Every arc's bounding box is the whole ring, so anchor at the middle of the arc instead.
    // Coordinates are in the 200x200 viewBox; angle 0 is at 12 o'clock after the rotation.
    const arcAnchor = ({ offset, length }) => (element) => {
      const rect = element.ownerSVGElement.getBoundingClientRect()
      const angle = (offset + length / 2) / CIRCUMFERENCE * 2 * Math.PI - Math.PI / 2
      return {
        x: rect.left + (100 + 65 * Math.cos(angle)) / 200 * rect.width,
        y: rect.top + (100 + 65 * Math.sin(angle)) / 200 * rect.height
      }
    }

    const shareOf = (value, total) => formatPercent(total > 0 ? (value / total) * 100 : null)

    const statusContent = ({ key }) => ({
      title: t(`status.${key}`),
      rows: [
        { label: t('chartTooltip.orders'), value: statusData.value[key] },
        { label: t('chartTooltip.shareOfTotal'), value: shareOf(statusData.value[key], totalOrders.value) }
      ]
    })

    const totalCategoryValue = computed(() => categoryData.value.reduce((sum, c) => sum + c.value, 0))

    const categoryContent = (cat) => ({
      title: translateCategory(cat.name),
      rows: [
        { label: t('chartTooltip.value'), value: formatCurrency(cat.value, currentCurrency.value) },
        { label: t('chartTooltip.shareOfTotal'), value: shareOf(cat.value, totalCategoryValue.value) }
      ]
    })

    const getStockBadge = (level) => {
      if (level === 'In Stock') return 'success'
      if (level === 'Low Stock') return 'warning'
      return 'danger'
    }

    const translateCategory = (category) => {
      const categoryMap = {
        'Circuit Boards': t('categories.circuitBoards'),
        'Sensors': t('categories.sensors'),
        'Actuators': t('categories.actuators'),
        'Controllers': t('categories.controllers'),
        'Power Supplies': t('categories.powerSupplies')
      }
      return categoryMap[category] || category
    }

    const translateStockLevel = (stockLevel) => {
      const stockMap = {
        'In Stock': t('status.inStock'),
        'Low Stock': t('status.lowStock')
      }
      return stockMap[stockLevel] || stockLevel
    }

    const translatePriority = (priority) => {
      const priorityMap = {
        'high': t('priority.high'),
        'medium': t('priority.medium'),
        'low': t('priority.low'),
        'High': t('priority.high'),
        'Medium': t('priority.medium'),
        'Low': t('priority.low')
      }
      return priorityMap[priority] || priority
    }

    const formatDate = (dateString) => {
      const { currentLocale } = useI18n()
      const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
      return formatLocalDate(dateString, locale, { month: 'short', day: 'numeric', year: 'numeric' })
    }

    const showProductDetail = (product) => {
      selectedProduct.value = product
      showProductModal.value = true
    }

    const showBacklogDetail = (item) => {
      selectedBacklogItem.value = item
      showBacklogModal.value = true
    }

    const openPOModal = (item) => {
      selectedBacklogForPO.value = item
      poModalMode.value = 'create'
      showPOModal.value = true
    }

    const viewPO = (item) => {
      selectedBacklogForPO.value = item
      poModalMode.value = 'view'
      showPOModal.value = true
    }

    const markHasPO = (backlogItemId) => {
      const item = allBacklogItems.value.find(b => b.id === backlogItemId)
      if (item) item.has_purchase_order = true
    }

    const handlePOCreated = (poData) => {
      markHasPO(poData.backlog_item_id)
      // The user may have moved on to another item while this was saving
      if (selectedBacklogForPO.value?.id === poData.backlog_item_id) showPOModal.value = false
    }

    const isPhone = useIsPhone()

    const shortageCards = computed(() => {
      const label = (key) => t(`dashboard.inventoryShortages.${key}`)
      const field = (key, value, color) => ({ key, label: label(key), value, color })
      return backlogItems.value.map(item => ({
        key: item.id,
        source: item,
        title: { label: label('itemName'), value: translateProductName(item.item_name) },
        badges: [{ label: label('priority'), text: translatePriority(item.priority), class: item.priority }],
        fields: [
          field('orderId', item.order_id),
          field('shortage', `${Math.abs(item.quantity_needed - item.quantity_available)} ${label('unitsShort')}`, 'var(--color-danger-text)'),
          field('daysDelayed', `${item.days_delayed} ${label('days')}`, item.days_delayed > 7 ? 'var(--color-danger)' : 'var(--color-warning)')
        ],
        more: [
          field('sku', item.item_sku),
          field('quantityNeeded', item.quantity_needed),
          field('quantityAvailable', item.quantity_available)
        ]
      }))
    })

    const productCards = computed(() => {
      const field = (key, value) => ({ key, label: t(`dashboard.topProducts.${key}`), value })
      return topProducts.value.map(item => ({
        key: item.sku,
        source: item,
        title: { label: t('dashboard.topProducts.product'), value: translateProductName(item.name) },
        badges: [{
          label: t('dashboard.topProducts.stockStatus'),
          text: translateStockLevel(item.stockLevel),
          class: getStockBadge(item.stockLevel)
        }],
        fields: [
          field('revenue', formatCurrency(item.revenue, currentCurrency.value)),
          field('unitsOrdered', item.unitsOrdered),
          field('sku', item.sku)
        ],
        more: [
          field('category', translateCategory(item.category)),
          field('firstOrder', formatDate(item.firstOrderDate))
        ]
      }))
    })

    // Watch for filter changes and reload data
    watch([selectedPeriod, selectedLocation, selectedCategory, selectedStatus], () => {
      loadData()
    })

    onMounted(loadData)

    return {
      t,
      isPhone,
      shortageCards,
      productCards,
      loading,
      error,
      summary,
      kpis,
      isRevenueSubset,
      revenueVariance,
      onTimeClass,
      formatPercent,
      formatDays,
      CIRCUMFERENCE,
      FILL_RATE_TARGET,
      formatCompactCurrency,
      selectedStatus,
      statusData,
      orderHealthMetrics,
      categoryData,
      maxCategoryValue,
      orderTrendData,
      maxOrderCount,
      topProducts,
      backlogItems,
      STATUS_SERIES,
      donutSegments,
      arcAnchor,
      statusContent,
      categoryContent,
      tooltip,
      tooltipEvents,
      describeTooltip,
      getStockBadge,
      translateCategory,
      translateStockLevel,
      translatePriority,
      formatDate,
      revenueGoal,
      showProductModal,
      selectedProduct,
      showProductDetail,
      showBacklogModal,
      selectedBacklogItem,
      showBacklogDetail,
      selectedPeriod,
      selectedCurrency: currentCurrency,
      formatCurrency,
      Math,
      translateProductName,
      translateWarehouse,
      showPOModal,
      selectedBacklogForPO,
      poModalMode,
      openPOModal,
      viewPO,
      handlePOCreated,
      markHasPO
    }
  }
}
</script>

<style scoped>
.header-meta {
  font-size: 0.813rem;
  color: var(--color-muted);
}

.kpi-section {
  margin-bottom: 1.5rem;
}

.section-title {
  font-size: var(--text-md);
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: var(--space-3);
}

/* Four across, then two by two, matching .stats-grid */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
}

@media (max-width: 860px) {
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.kpi-card {
  container-type: inline-size;
  min-width: 0;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: var(--space-4);
}

.kpi-header {
  margin-bottom: var(--space-2);
}

.kpi-label {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-muted);
}

.kpi-value {
  font-size: var(--text-2xl);
  font-size: clamp(1.125rem, 11cqi, 1.75rem);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
  margin-bottom: var(--space-2);
}

.kpi-goal {
  font-size: 0.813rem;
  color: var(--color-muted);
  margin-bottom: 0.75rem;
}

.kpi-progress-bar {
  width: 100%;
  height: 6px;
  background: var(--color-subtle);
  border-radius: 3px;
  overflow: hidden;
}

.kpi-progress {
  height: 100%;
  background: var(--color-accent);
  border-radius: 3px;
  transition: width 0.6s ease;
}

.charts-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-5);
}

/* The grid gap provides the spacing between cards */
.charts-grid > .card {
  margin-bottom: 0;
}

/* The donut and its metrics need about half of a wide screen; stack the cards before they collide */
@media (max-width: 1200px) {
  .charts-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.chart-card.full-width {
  grid-column: 1 / -1;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.order-health-container {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  align-items: center;
  min-height: 240px;
}

/* Phones: donut and metrics side by side would push amounts past the screen */
@media (max-width: 639px) {
  .order-health-container {
    grid-template-columns: minmax(0, 1fr);
  }

  .donut-svg-compact {
    width: 100%;
    max-width: 200px;
    height: auto;
  }
}

.order-health-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
}

.donut-svg-compact {
  width: 200px;
  height: 200px;
}

.donut-segment,
.legend-item-compact,
.h-bar-item {
  cursor: pointer;
  /* The tooltip is the tap feedback; the default flash would also tint it */
  -webkit-tap-highlight-color: transparent;
}

/* An outline would box the whole ring, so the focused or hovered arc thickens instead */
.donut-segment:focus {
  outline: none;
}

.donut-segment:hover,
.donut-segment:focus-visible {
  stroke-width: 33px;
}

.h-bar-item:hover .h-bar-container {
  background: var(--color-subtle);
}

.h-bar-item:hover .h-bar {
  opacity: 0.85;
}

.donut-center-label {
  font-size: 13px;
  fill: var(--color-muted);
  font-weight: 500;
}

.donut-center-value {
  font-size: 36px;
  fill: var(--color-text);
  font-weight: 700;
}

.donut-legend-compact {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.625rem 1.25rem;
}

.legend-item-compact {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: var(--color-text-secondary);
  font-weight: 500;
}

.order-health-metrics {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  justify-content: center;
  align-items: center;
}

.health-metric {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  text-align: center;
  width: 100%;
}

.health-metric-label {
  font-size: var(--text-xs);
  color: var(--color-muted);
  font-weight: 500;
}

.health-metric-value {
  font-size: var(--text-xl);
  font-weight: 700;
  color: var(--color-text);
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.metric-good {
  color: var(--color-success);
}

.metric-warning {
  color: var(--color-warning);
}

.metric-bad {
  color: var(--color-danger);
}

.horizontal-bar-chart {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.h-bar-item {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.h-bar-label {
  width: 120px;
  min-width: 120px;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.h-bar-container {
  flex: 1;
  height: 32px;
  background: var(--color-bg);
  border-radius: 6px;
  overflow: hidden;
}

.h-bar {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 0.75rem;
  transition: width 0.6s ease;
}

.h-bar-value {
  font-size: 0.813rem;
  font-weight: 700;
  color: white;
}

.no-data {
  padding: 2rem;
  text-align: center;
  color: var(--color-faint);
  font-size: 0.875rem;
}

.no-backlog {
  padding: 3rem;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.success-icon {
  width: 40px;
  height: 40px;
  color: var(--color-success-fill);
}

.no-backlog-text {
  font-size: var(--text-md);
  color: var(--color-success);
  font-weight: 600;
  margin: 0;
}
</style>
