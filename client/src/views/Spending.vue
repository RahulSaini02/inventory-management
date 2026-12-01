<template>
  <div class="spending">
    <div class="page-header">
      <h2>{{ t('finance.title') }}</h2>
      <p>{{ t('finance.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <!-- Revenue & Financial KPIs -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">{{ t('finance.totalRevenue') }}</div>
          <div class="stat-value">{{ formatCurrency(revenueMetrics.totalRevenue) }}</div>
          <div class="stat-change positive">
            {{ t('finance.fromOrders', { count: revenueMetrics.orderCount }) }}
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('finance.totalCosts') }}</div>
          <div class="stat-value">{{ formatCurrency(totalCosts) }}</div>
          <div class="stat-meta">{{ t('finance.costBreakdown') }}</div>
          <div class="stat-meta">{{ t('finance.companyWide') }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('finance.netProfit') }}</div>
          <template v-if="isRevenueFiltered">
            <div class="stat-value">-</div>
            <div class="stat-meta">{{ t('finance.profitUnavailable') }}</div>
          </template>
          <template v-else>
            <div class="stat-value">{{ formatCurrency(netProfit) }}</div>
            <div class="stat-meta">{{ profitMargin }}% {{ t('finance.margin') }}</div>
          </template>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('finance.avgOrderValue') }}</div>
          <div class="stat-value">{{ formatCurrency(revenueMetrics.avgOrderValue) }}</div>
          <div class="stat-meta">{{ t('finance.perOrderRevenue') }}</div>
        </div>
      </div>

      <div v-if="isRevenueFiltered" class="filter-note">{{ t('finance.revenueFilteredNote') }}</div>

      <!-- Monthly Revenue vs Cost Chart -->
      <div class="card chart-card">
        <div class="card-header">
          <h3 class="card-title">{{ t('finance.revenueVsCosts.title') }}</h3>
          <div class="chart-legend">
            <span class="legend-item"><span class="legend-dot revenue-color"></span>{{ t('finance.revenueVsCosts.revenue') }}</span>
            <span class="legend-item"><span class="legend-dot cost-color"></span>{{ t('finance.revenueVsCosts.costs') }}</span>
          </div>
        </div>
        <div class="chart-container">
          <div class="bar-chart">
            <div class="y-axis">
              <span v-for="tick in revenueAxis.ticks" :key="tick.fraction">{{ tick.label }}</span>
            </div>
            <div class="chart-area">
              <div
                v-for="month in monthlyRevenue"
                :key="month.month"
                class="bar-group-revenue"
                :class="{ dimmed: isDimmed(month.month) }"
              >
                <div class="revenue-bars">
                  <div
                    v-for="series in REVENUE_SERIES"
                    :key="series.key"
                    :class="series.className"
                    :style="{ height: (month[series.key] / revenueAxis.max * 100) + '%' }"
                    tabindex="0"
                    role="img"
                    :aria-label="describeTooltip(seriesContent(month, series))"
                    v-on="tooltipEvents(() => seriesContent(month, series))"
                  ></div>
                </div>
                <span class="bar-label">{{ translateMonth(month.month) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Monthly Cost Flow Chart -->
      <div class="card chart-card">
        <div class="card-header">
          <h3 class="card-title">{{ t('finance.monthlyCostFlow.title') }}</h3>
          <div class="chart-legend">
            <span v-for="series in COST_SERIES" :key="series.key" class="legend-item"><span class="legend-dot" :class="series.key"></span>{{ t(series.label) }}</span>
          </div>
        </div>
        <div class="chart-container">
          <div class="bar-chart">
            <div class="y-axis">
              <span v-for="tick in costAxis.ticks" :key="tick.fraction">{{ tick.label }}</span>
            </div>
            <div class="chart-area">
              <div
                v-for="month in monthlySpending"
                :key="month.month"
                class="bar-group"
                :class="{ dimmed: isDimmed(month.month) }"
              >
                <div class="stacked-bar" @click="showCostDetail(month)">
                  <div
                    v-for="series in COST_SERIES"
                    :key="series.key"
                    class="bar-segment"
                    :class="series.key"
                    :style="{ height: (month[series.key] / costAxis.max * 100) + '%' }"
                    tabindex="0"
                    role="button"
                    :aria-label="describeTooltip(seriesContent(month, series))"
                    v-on="tooltipEvents(() => seriesContent(month, series))"
                    @keyup.enter="showCostDetail(month)"
                    @keydown.space.prevent
                    @keyup.space="showCostDetail(month)"
                  ></div>
                </div>
                <span class="bar-label">{{ translateMonth(month.month) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="two-column-grid">
        <!-- Category Spending Breakdown -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">{{ t('finance.categorySpending.title') }}</h3>
            <span class="card-note">{{ t('finance.categorySpending.scope') }}</span>
          </div>
          <div class="category-list">
            <!-- The whole row is the hit target: the bar itself is only 8px tall -->
            <div
              v-for="category in categorySpending"
              :key="category.category"
              class="category-item"
              tabindex="0"
              role="img"
              :aria-label="describeTooltip(categoryContent(category))"
              v-on="tooltipEvents(() => categoryContent(category))"
            >
              <div class="category-info">
                <div class="category-name">{{ translateCategory(category.category) }}</div>
                <div class="category-amount">{{ formatCurrency(category.amount) }}</div>
              </div>
              <div class="category-bar-container">
                <div class="category-bar" :style="{ width: category.percentage + '%' }"></div>
              </div>
              <div class="category-meta">
                <span class="percentage">{{ category.percentage }}% {{ t('finance.categorySpending.ofTotal') }}</span>
                <span class="change" :class="{ positive: category.change > 0, negative: category.change < 0 }">
                  {{ category.change > 0 ? '+' : '' }}{{ category.change }}%
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Recent Transactions -->
        <div class="card transactions-card">
          <div class="card-header">
            <h3 class="card-title">{{ t('finance.transactions.title') }} ({{ recentTransactions.length }})</h3>
            <span class="card-note">{{ t('finance.transactions.scope') }}</span>
          </div>
          <div v-if="recentTransactions.length === 0" class="empty-state">{{ t('finance.transactions.empty') }}</div>
          <RecordCards
            v-else-if="isPhone"
            :records="transactionCards"
            :label="t('finance.transactions.title')"
            openable
            @open="handleTransactionClick"
          />
          <div v-else class="transactions-table-container">
            <table class="transactions-table">
              <thead>
                <tr>
                  <th>{{ t('finance.transactions.id') }}</th>
                  <th>{{ t('finance.transactions.description') }}</th>
                  <th>{{ t('finance.transactions.vendor') }}</th>
                  <th>{{ t('finance.transactions.date') }}</th>
                  <th class="text-right">{{ t('finance.transactions.amount') }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="transaction in recentTransactions"
                  :key="transaction.id"
                  class="clickable-row"
                  @click="handleTransactionClick(transaction)"
                >
                  <td class="transaction-id">{{ transaction.id.toString().padStart(3, '0') }}</td>
                  <td class="transaction-description">{{ transaction.description }}</td>
                  <td class="transaction-vendor">{{ transaction.vendor }}</td>
                  <td class="transaction-date">{{ formatDateShort(transaction.date) }}</td>
                  <td class="transaction-amount text-right">{{ formatMoney(transaction.amount) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <ChartTooltip :tooltip="tooltip" />

    <CostDetailModal
      :is-open="showCostModal"
      :cost-data="selectedCostData"
      @close="showCostModal = false"
    />
  </div>
</template>

<script>
import { ref, onMounted, watch, computed } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { formatCurrency as formatCurrencyUtil, formatCurrencyWithDecimals, getCurrencyAxis } from '../utils/currency'
import { formatLocalDate } from '../utils/date'
import { useRequestGuard } from '../composables/useRequestGuard'
import CostDetailModal from '../components/CostDetailModal.vue'
import RecordCards from '../components/RecordCards.vue'
import { useIsPhone } from '../composables/useIsPhone'
import ChartTooltip from '../components/ChartTooltip.vue'
import { useChartTooltip, describeTooltip } from '../composables/useChartTooltip'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const REVENUE_SERIES = [
  { key: 'revenue', className: 'revenue-bar', label: 'finance.revenueVsCosts.revenue' },
  { key: 'costs', className: 'cost-bar', label: 'finance.revenueVsCosts.costs' }
]
const COST_SERIES = ['procurement', 'operational', 'labor', 'overhead']
  .map(key => ({ key, label: `finance.monthlyCostFlow.${key}` }))

export default {
  name: 'Spending',
  components: {
    CostDetailModal,
    RecordCards,
    ChartTooltip
  },
  setup() {
    const { t, currentCurrency } = useI18n()
    const { tooltip, tooltipEvents, hideTooltip } = useChartTooltip()
    const loading = ref(true)
    const error = ref(null)
    const allMonthlySpending = ref([])
    const allCategorySpending = ref([])
    const allTransactions = ref([])
    const summaryData = ref({})
    const allOrders = ref([])

    // Modal state
    const showCostModal = ref(false)
    const selectedCostData = ref(null)

    // Use shared filters
    const { selectedPeriod, selectedLocation, selectedCategory, selectedStatus, getCurrentFilters } = useFilters()

    // Warehouse, category and status narrow revenue; costs stay company-wide
    const isRevenueFiltered = computed(() =>
      selectedLocation.value !== 'all' || selectedCategory.value !== 'all' || selectedStatus.value !== 'all'
    )

    const selectedMonthName = computed(() =>
      selectedPeriod.value === 'all' ? null : MONTH_NAMES[Number(selectedPeriod.value.slice(5, 7)) - 1]
    )
    const isDimmed = (month) => selectedMonthName.value !== null && month !== selectedMonthName.value

    // Monthly spending chart always shows all months (not filtered)
    const monthlySpending = computed(() => {
      return allMonthlySpending.value
    })

    // Filtered monthly spending for summary calculations only
    const filteredMonthlySpending = computed(() => {
      if (selectedPeriod.value === 'all') {
        return allMonthlySpending.value
      }

      return allMonthlySpending.value.filter(m => m.month === selectedMonthName.value)
    })

    const categorySpending = computed(() => {
      return allCategorySpending.value
    })

    // Newest first, narrowed by period and warehouse
    const recentTransactions = computed(() => allTransactions.value
      .filter(item =>
        (selectedPeriod.value === 'all' || item.date.slice(0, 7) === selectedPeriod.value) &&
        (selectedLocation.value === 'all' || item.warehouse === selectedLocation.value)
      )
      .sort((a, b) => b.date.localeCompare(a.date))
    )

    const summary = computed(() => {
      // Recalculate summary based on filteredMonthlySpending (not the chart data)
      // No monthly rows to add up (data missing): fall back to the server's full-year totals
      if (filteredMonthlySpending.value.length === 0) {
        return summaryData.value
      }

      const totals = filteredMonthlySpending.value.reduce((acc, month) => ({
        procurement: acc.procurement + month.procurement,
        operational: acc.operational + month.operational,
        labor: acc.labor + month.labor,
        overhead: acc.overhead + month.overhead
      }), { procurement: 0, operational: 0, labor: 0, overhead: 0 })

      return {
        total_procurement_cost: totals.procurement,
        total_operational_cost: totals.operational,
        total_labor_cost: totals.labor,
        total_overhead: totals.overhead,
        procurement_change: summaryData.value.procurement_change || 0,
        operational_change: summaryData.value.operational_change || 0,
        labor_change: summaryData.value.labor_change || 0,
        overhead_change: summaryData.value.overhead_change || 0
      }
    })

    // Filtered orders based on selected period
    const filteredOrders = computed(() => {
      if (selectedPeriod.value === 'all') {
        return allOrders.value
      }

      // order_date is local time, so compare the string rather than converting to UTC
      return allOrders.value.filter(order => order.order_date?.slice(0, 7) === selectedPeriod.value)
    })

    // Revenue metrics from filtered orders
    const revenueMetrics = computed(() => {
      const totalRevenue = filteredOrders.value.reduce((sum, order) => sum + (order.total_value || 0), 0)
      const orderCount = filteredOrders.value.length
      const avgOrderValue = orderCount > 0 ? totalRevenue / orderCount : 0

      return {
        totalRevenue,
        orderCount,
        avgOrderValue,
        revenueGrowth: 15.3 // Placeholder - could calculate from historical data
      }
    })

    // Total costs from summary
    const totalCosts = computed(() => {
      return summary.value.total_procurement_cost +
             summary.value.total_operational_cost +
             summary.value.total_labor_cost +
             summary.value.total_overhead
    })

    // Net profit
    const netProfit = computed(() => {
      return revenueMetrics.value.totalRevenue - totalCosts.value
    })

    // Profit margin percentage
    const profitMargin = computed(() => {
      if (revenueMetrics.value.totalRevenue === 0) return 0
      return ((netProfit.value / revenueMetrics.value.totalRevenue) * 100).toFixed(1)
    })

    // Monthly revenue data for chart
    const monthlyRevenue = computed(() => {
      // Initialize all months
      const revenueByMonth = MONTH_NAMES.map(month => ({
        month,
        revenue: 0,
        costs: 0
      }))

      // Calculate revenue from orders
      allOrders.value.forEach(order => {
        const bucket = revenueByMonth[Number(order.order_date?.slice(5, 7)) - 1]
        if (bucket) bucket.revenue += order.total_value || 0
      })

      // Add costs from spending data
      allMonthlySpending.value.forEach(spending => {
        const monthIndex = MONTH_NAMES.indexOf(spending.month)
        if (monthIndex >= 0) {
          revenueByMonth[monthIndex].costs = spending.procurement + spending.operational + spending.labor + spending.overhead
        }
      })

      return revenueByMonth
    })

    // Axis scales derived from the data
    const revenueAxis = computed(() => getCurrencyAxis(
      Math.max(0, ...monthlyRevenue.value.map(m => Math.max(m.revenue, m.costs))),
      currentCurrency.value
    ))

    const costAxis = computed(() => getCurrencyAxis(
      Math.max(0, ...monthlySpending.value.map(m => m.procurement + m.operational + m.labor + m.overhead)),
      currentCurrency.value
    ))

    const nextRequest = useRequestGuard()

    const loadData = async () => {
      const isCurrent = nextRequest()
      try {
        loading.value = true
        error.value = null
        hideTooltip()
        const { warehouse, category, status } = getCurrentFilters()
        const [summaryRes, monthlyRes, categoryRes, transactionsRes, ordersRes] = await Promise.all([
          api.getSpendingSummary(),
          api.getMonthlySpending(),
          api.getCategorySpending(),
          api.getTransactions(),
          // No month here: the chart needs every month, the period is applied above
          api.getOrders({ warehouse, category, status })
        ])
        if (!isCurrent()) return

        summaryData.value = summaryRes
        allMonthlySpending.value = monthlyRes
        allCategorySpending.value = categoryRes
        allTransactions.value = transactionsRes
        allOrders.value = ordersRes
      } catch (err) {
        if (isCurrent()) error.value = 'Failed to load financial data: ' + err.message
      } finally {
        if (isCurrent()) loading.value = false
      }
    }

    // The period is applied by the computed properties; other filters need new orders
    watch([selectedLocation, selectedCategory, selectedStatus], () => {
      loadData()
    })

    const formatCurrency = (value) => {
      return formatCurrencyUtil(value, currentCurrency.value)
    }

    const formatMoney = (value) => formatCurrencyWithDecimals(value, currentCurrency.value, 2)

    // Tooltip content for one bar or segment of the monthly charts
    const seriesContent = (month, series) => ({
      title: translateMonth(month.month),
      rows: [{ label: t(series.label), value: formatCurrency(month[series.key]) }]
    })

    const categoryContent = (category) => ({
      title: translateCategory(category.category),
      rows: [
        { label: t('chartTooltip.amount'), value: formatCurrency(category.amount) },
        { label: t('chartTooltip.shareOfTotal'), value: `${category.percentage}%` }
      ]
    })

    const formatDateShort = (dateString) => formatLocalDate(dateString, 'en-US', {
      month: '2-digit',
      day: '2-digit',
      year: '2-digit'
    })

    const translateMonth = (month) => {
      const monthMap = {
        'Jan': t('months.jan'),
        'Feb': t('months.feb'),
        'Mar': t('months.mar'),
        'Apr': t('months.apr'),
        'May': t('months.may'),
        'Jun': t('months.jun'),
        'Jul': t('months.jul'),
        'Aug': t('months.aug'),
        'Sep': t('months.sep'),
        'Oct': t('months.oct'),
        'Nov': t('months.nov'),
        'Dec': t('months.dec')
      }
      return monthMap[month] || month
    }

    const translateCategory = (category) => {
      // First try spending categories
      const spendingCategoryMap = {
        'Raw Materials': t('spendingCategories.rawMaterials'),
        'Components': t('spendingCategories.components'),
        'Equipment': t('spendingCategories.equipment'),
        'Consumables': t('spendingCategories.consumables')
      }

      // Then try product categories
      const productCategoryMap = {
        'Circuit Boards': t('categories.circuitBoards'),
        'Sensors': t('categories.sensors'),
        'Actuators': t('categories.actuators'),
        'Controllers': t('categories.controllers'),
        'Power Supplies': t('categories.powerSupplies')
      }

      return spendingCategoryMap[category] || productCategoryMap[category] || category
    }

    const handleTransactionClick = (transaction) => {
      alert([
        t('finance.transactions.details'),
        '',
        `${t('finance.transactions.id')}: ${transaction.id}`,
        `${t('finance.transactions.description')}: ${transaction.description}`,
        `${t('finance.transactions.vendor')}: ${transaction.vendor}`,
        `${t('finance.transactions.date')}: ${formatDateShort(transaction.date)}`,
        `${t('finance.transactions.amount')}: ${formatMoney(transaction.amount)}`
      ].join('\n'))
    }

    const showCostDetail = (monthData) => {
      // The modal covers the bar, so no leave or blur would clear the tooltip
      hideTooltip()
      selectedCostData.value = monthData
      showCostModal.value = true
    }

    const isPhone = useIsPhone()

    // Only four values beside the title, so nothing is hidden behind an expander
    const transactionCards = computed(() => {
      const field = (key, value) => ({ key, label: t(`finance.transactions.${key}`), value })
      return recentTransactions.value.map(transaction => ({
        key: transaction.id,
        source: transaction,
        title: { label: t('finance.transactions.description'), value: transaction.description },
        fields: [
          field('amount', formatMoney(transaction.amount)),
          field('date', formatDateShort(transaction.date)),
          field('vendor', transaction.vendor),
          field('id', transaction.id.toString().padStart(3, '0'))
        ]
      }))
    })

    onMounted(loadData)

    return {
      t,
      isPhone,
      transactionCards,
      loading,
      error,
      summary,
      monthlySpending,
      categorySpending,
      recentTransactions,
      revenueMetrics,
      totalCosts,
      netProfit,
      profitMargin,
      monthlyRevenue,
      revenueAxis,
      costAxis,
      REVENUE_SERIES,
      COST_SERIES,
      isRevenueFiltered,
      isDimmed,
      tooltip,
      tooltipEvents,
      describeTooltip,
      seriesContent,
      categoryContent,
      formatCurrency,
      formatMoney,
      formatDateShort,
      translateMonth,
      translateCategory,
      handleTransactionClick,
      showCostModal,
      selectedCostData,
      showCostDetail,
      Math
    }
  }
}
</script>

<style scoped>
.stat-change {
  margin-top: var(--space-2);
  font-size: var(--text-xs);
}

.stat-change.positive {
  color: var(--color-muted);
}

.stat-change.negative {
  color: var(--color-danger);
}

.chart-legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-4);
  font-size: var(--text-sm);
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--color-muted);
}

.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 3px;
}

.legend-dot.procurement { background: var(--chart-1); }

.legend-dot.operational { background: var(--chart-2); }

.legend-dot.labor { background: var(--chart-3); }

.legend-dot.overhead { background: var(--chart-4); }

.legend-dot.revenue-color { background: var(--color-accent); }

.legend-dot.cost-color { background: var(--color-faint); }

.bar-group-revenue {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  height: 100%;
}

.revenue-bars {
  flex: 1;
  min-height: 0;
  width: 100%;
  max-width: 80px;
  display: flex;
  gap: 6px;
  justify-content: center;
  align-items: flex-end;
}

.revenue-bar, .cost-bar {
  width: 50%;
  max-width: 30px;
  border-radius: 6px 6px 0 0;
  transition: all 0.3s ease;
  cursor: pointer;
  min-height: 2px;
}

.revenue-bar {
  background: var(--color-accent);
}

.cost-bar {
  background: var(--color-faint);
}

.revenue-bar:hover, .cost-bar:hover {
  opacity: 0.8;
}

.chart-container {
  padding-top: var(--space-2);
}

/* A small amount draws a bar a few pixels tall, so the whole column height is hoverable */
.revenue-bars {
  container-type: size;
}

.revenue-bar, .cost-bar, .bar-segment, .category-item {
  position: relative;
  /* The tooltip is the tap feedback; the default flash would also tint it */
  -webkit-tap-highlight-color: transparent;
}

.revenue-bar::before, .cost-bar::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 100cqh;
}

.dimmed {
  opacity: 0.35;
}

.filter-note {
  margin-bottom: var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--color-subtle);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.bar-chart {
  display: flex;
  gap: 1.5rem;
  height: 350px;
}

.y-axis {
  /* matches the month label below the bars so ticks line up with the plot */
  padding-bottom: 2rem;
  white-space: nowrap;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-right: 1rem;
  font-size: 0.75rem;
  color: var(--color-faint);
  border-right: 1px solid var(--color-border);
}

.chart-area {
  flex: 1;
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  gap: 0.5rem;
}

.bar-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  height: 100%;
}

.stacked-bar {
  width: 100%;
  max-width: 60px;
  display: flex;
  flex-direction: column-reverse;
  align-items: stretch;
  flex: 1;
  min-height: 0;
  cursor: pointer;
  transition: opacity 0.2s ease;
}

.stacked-bar:hover {
  opacity: 0.85;
}

.bar-segment {
  flex-shrink: 0;
  width: 100%;
  transition: all 0.3s ease;
  cursor: pointer;
  display: block;
}

.bar-segment:first-child {
  border-radius: 0 0 6px 6px;
}

.bar-segment:last-child {
  border-radius: 6px 6px 0 0;
}

.bar-segment.procurement { background: var(--chart-1); }

.bar-segment.operational { background: var(--chart-2); }

.bar-segment.labor { background: var(--chart-3); }

.bar-segment.overhead { background: var(--chart-4); }

.bar-segment:hover {
  opacity: 0.8;
}

.bar-label {
  height: 1.5rem;
  margin-top: 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--color-muted);
}

/* Phones: twelve months cannot fit, so the plot scrolls inside its card, not the page */
@media (max-width: 639px) {
  .bar-chart {
    overflow-x: auto;
  }

  .chart-area {
    min-width: 360px;
  }
}

/* The five-column transactions table needs the wider share */
.two-column-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  column-gap: var(--space-5);
}

/* Stack before the Amount column would be pushed out of view */
@media (max-width: 1360px) {
  .two-column-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

.category-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.category-item {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.category-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-name {
  font-weight: 600;
  color: var(--color-text);
}

.category-amount {
  font-weight: 600;
  color: var(--color-text);
  font-variant-numeric: tabular-nums;
}

.category-bar-container {
  width: 100%;
  height: 8px;
  background: var(--color-subtle);
  border-radius: 4px;
  overflow: hidden;
}

.category-bar {
  height: 100%;
  background: var(--color-accent);
  border-radius: 4px;
  transition: width 0.6s ease;
}

.category-meta {
  display: flex;
  justify-content: space-between;
  font-size: 0.813rem;
}

.percentage {
  color: var(--color-muted);
}

.change {
  font-weight: 600;
}

.change.positive {
  color: var(--color-success);
}

.change.negative {
  color: var(--color-danger);
}

.transactions-card {
  display: flex;
  flex-direction: column;
}

.transactions-table-container {
  overflow: auto;
  max-height: 400px;
}

/* Header stays visible while the list scrolls inside the card */
.transactions-table thead {
  position: sticky;
  top: 0;
  background: var(--color-surface);
  z-index: 1;
}

.transactions-table th.text-right,
.transactions-table td.text-right {
  text-align: right;
}

/* Tighter than the global cells so all five columns fit the half-width card */
.transactions-table th,
.transactions-table td {
  padding-inline: var(--space-2);
}

.transaction-id {
  white-space: nowrap;
  color: var(--color-muted);
  font-family: var(--font-mono);
}

.transaction-description {
  color: var(--color-text);
  font-weight: 500;
}

.transaction-vendor {
  color: var(--color-muted);
}

.transaction-date {
  color: var(--color-muted);
  font-size: 0.813rem;
}

.transaction-amount {
  font-weight: 600;
  white-space: nowrap;
}
</style>
