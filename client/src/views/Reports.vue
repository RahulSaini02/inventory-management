<template>
  <div class="reports">
    <div class="page-header">
      <h2>{{ t('reports.title') }}</h2>
      <p>{{ t('reports.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else-if="monthlyData.length === 0" class="card no-data">{{ t('common.noData') }}</div>
    <div v-else>
      <!-- Quarterly Performance -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('reports.quarterly') }}</h3>
        </div>
        <ScrollTable :label="t('reports.quarterly')">
          <table class="reports-table">
            <thead>
              <tr>
                <th>{{ t('reports.quarter') }}</th>
                <th class="num">{{ t('reports.totalOrders') }}</th>
                <th class="num">{{ t('reports.totalRevenue') }}</th>
                <th class="num">{{ t('reports.avgOrderValue') }}</th>
                <th>{{ t('reports.fulfillmentRate') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="q in quarterlyData" :key="q.quarter">
                <td><strong>{{ q.quarter }}</strong></td>
                <td class="num">{{ q.total_orders }}</td>
                <td class="num">{{ formatMoney(q.total_revenue) }}</td>
                <td class="num">{{ formatMoney(q.avg_order_value) }}</td>
                <td>
                  <span :class="getFulfillmentClass(q.fulfillment_rate)">
                    {{ q.fulfillment_rate }}%
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </ScrollTable>
      </div>

      <!-- Monthly Trends Chart -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('reports.monthlyTrend') }}</h3>
        </div>
        <div class="chart-container">
          <div class="bar-chart">
            <!-- The whole column is the hit target, so quiet months can be read too -->
            <div
              v-for="month in monthlyData"
              :key="month.month"
              class="bar-wrapper"
              tabindex="0"
              role="img"
              :aria-label="describeTooltip(monthContent(month))"
              v-on="tooltipEvents(() => monthContent(month), barAnchor)"
            >
              <div class="bar-container">
                <div
                  class="bar"
                  :style="{ height: getBarHeight(month.revenue) + 'px' }"
                ></div>
              </div>
              <div class="bar-label">{{ formatMonth(month.month) }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Month-over-Month Comparison -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('reports.monthOverMonth') }}</h3>
        </div>
        <ScrollTable :label="t('reports.monthOverMonth')">
          <table class="reports-table">
            <thead>
              <tr>
                <th>{{ t('reports.month') }}</th>
                <th class="num">{{ t('reports.orders') }}</th>
                <th class="num">{{ t('reports.revenue') }}</th>
                <th class="num">{{ t('reports.change') }}</th>
                <th class="num">{{ t('reports.growthRate') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in trendRows" :key="row.month">
                <td><strong>{{ formatMonth(row.month) }}</strong></td>
                <td class="num">{{ row.order_count }}</td>
                <td class="num">{{ formatMoney(row.revenue) }}</td>
                <td class="num">
                  <span v-if="row.change !== null" :class="getChangeClass(row.change)">{{ formatChange(row.change) }}</span>
                  <span v-else>-</span>
                </td>
                <td class="num">
                  <span v-if="row.growth !== null" :class="getChangeClass(row.change)">{{ formatGrowth(row.growth) }}</span>
                  <span v-else>-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </ScrollTable>
      </div>

      <!-- Summary Stats -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-label">{{ t('reports.totalRevenue') }}</div>
          <div class="stat-value">{{ formatMoney(totalRevenue) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('reports.avgMonthlyRevenue') }}</div>
          <div class="stat-value">{{ formatMoney(avgMonthlyRevenue) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('reports.totalOrders') }}</div>
          <div class="stat-value">{{ totalOrders }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('reports.bestQuarter') }}</div>
          <div class="stat-value">{{ bestQuarter }}</div>
        </div>
      </div>
    </div>

    <ChartTooltip :tooltip="tooltip" />
  </div>
</template>

<script>
import { ref, computed, watch, onMounted } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { useRequestGuard } from '../composables/useRequestGuard'
import { formatCurrencyWithDecimals } from '../utils/currency'
import { formatLocalDate } from '../utils/date'
import ScrollTable from '../components/ScrollTable.vue'
import ChartTooltip from '../components/ChartTooltip.vue'
import { useChartTooltip, describeTooltip } from '../composables/useChartTooltip'

export default {
  name: 'Reports',
  components: { ScrollTable, ChartTooltip },
  setup() {
    const { t, currentLocale, currentCurrency } = useI18n()
    const { selectedPeriod, selectedLocation, selectedCategory, selectedStatus, getCurrentFilters } = useFilters()

    const { tooltip, tooltipEvents, hideTooltip } = useChartTooltip()
    const loading = ref(true)
    const error = ref(null)
    const quarterlyData = ref([])
    const monthlyData = ref([])
    const nextRequest = useRequestGuard()

    const loadData = async () => {
      const isCurrent = nextRequest()
      try {
        loading.value = true
        error.value = null
        hideTooltip()
        const filters = getCurrentFilters()
        const [quarterly, monthly] = await Promise.all([
          api.getQuarterlyReports(filters),
          api.getMonthlyTrends(filters)
        ])
        if (!isCurrent()) return
        quarterlyData.value = quarterly
        monthlyData.value = monthly
      } catch (err) {
        if (isCurrent()) error.value = 'Failed to load reports: ' + err.message
      } finally {
        if (isCurrent()) loading.value = false
      }
    }

    const totalRevenue = computed(() => monthlyData.value.reduce((sum, m) => sum + m.revenue, 0))
    const totalOrders = computed(() => monthlyData.value.reduce((sum, m) => sum + m.order_count, 0))
    const avgMonthlyRevenue = computed(() =>
      monthlyData.value.length > 0 ? totalRevenue.value / monthlyData.value.length : 0
    )
    const bestQuarter = computed(() => quarterlyData.value.reduce(
      (best, q) => (!best || q.total_revenue > best.total_revenue ? q : best), null
    )?.quarter || '-')

    const maxRevenue = computed(() => Math.max(0, ...monthlyData.value.map(m => m.revenue)))
    // Bar height in pixels, 200px at the maximum
    const getBarHeight = (revenue) => maxRevenue.value > 0 ? (revenue / maxRevenue.value) * 200 : 0

    const trendRows = computed(() => monthlyData.value.map((row, i) => {
      const previous = monthlyData.value[i - 1]
      // Work in cents so float noise doesn't leak into the difference
      const change = previous ? (Math.round(row.revenue * 100) - Math.round(previous.revenue * 100)) / 100 : null
      const growth = previous && previous.revenue !== 0 ? (change / previous.revenue) * 100 : null
      return { ...row, change, growth }
    }))

    const formatMoney = (value) => formatCurrencyWithDecimals(value, currentCurrency.value, 2)
    const formatChange = (change) => `${change > 0 ? '+' : ''}${formatMoney(change)}`
    const formatGrowth = (growth) => `${growth > 0 ? '+' : ''}${growth.toFixed(1)}%`

    // Input is "YYYY-MM"
    const formatMonth = (month) => formatLocalDate(
      `${month}-01`,
      currentLocale.value === 'ja' ? 'ja-JP' : 'en-US',
      { year: 'numeric', month: 'short' }
    )

    const monthContent = (month) => ({
      title: formatMonth(month.month),
      rows: [
        { label: t('reports.revenue'), value: formatMoney(month.revenue) },
        { label: t('reports.orders'), value: month.order_count },
        { label: t('status.delivered'), value: month.delivered_count }
      ]
    })

    // Point at the top of the bar, not the top of its full-height column
    const barAnchor = (column) => {
      const rect = column.querySelector('.bar').getBoundingClientRect()
      return { x: rect.left + rect.width / 2, y: rect.top }
    }

    const getFulfillmentClass = (rate) => {
      if (rate >= 90) return 'badge success'
      return rate >= 75 ? 'badge warning' : 'badge danger'
    }

    const getChangeClass = (change) => {
      if (change > 0) return 'positive-change'
      return change < 0 ? 'negative-change' : ''
    }

    watch([selectedPeriod, selectedLocation, selectedCategory, selectedStatus], loadData)
    onMounted(loadData)

    return {
      t,
      loading,
      error,
      quarterlyData,
      monthlyData,
      trendRows,
      totalRevenue,
      totalOrders,
      avgMonthlyRevenue,
      bestQuarter,
      getBarHeight,
      tooltip,
      tooltipEvents,
      describeTooltip,
      monthContent,
      barAnchor,
      formatMoney,
      formatChange,
      formatGrowth,
      formatMonth,
      getFulfillmentClass,
      getChangeClass
    }
  }
}
</script>

<style scoped>
.chart-container {
  padding-top: var(--space-4);
  /* Room under the plot for the rotated month labels */
  padding-bottom: var(--space-5);
  overflow-x: auto;
}

.bar-chart {
  display: flex;
  align-items: flex-end;
  justify-content: space-around;
  height: 250px;
  gap: var(--space-2);
}

.bar-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
  max-width: 80px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}

.bar-container {
  height: 200px;
  display: flex;
  align-items: flex-end;
  width: 100%;
}

.bar {
  width: 100%;
  background: var(--color-accent);
  border-radius: 4px 4px 0 0;
  transition: height 0.3s, background-color 0.2s;
}

.bar-wrapper:hover .bar,
.bar-wrapper:focus-visible .bar {
  background: var(--color-accent-hover);
}

.bar-label {
  margin-top: var(--space-5);
  font-size: var(--text-xs);
  color: var(--color-muted);
  text-align: center;
  transform: rotate(-45deg);
  white-space: nowrap;
}

.stats-grid {
  margin-bottom: 0;
}

.positive-change {
  color: var(--color-success);
  font-weight: 600;
}

.negative-change {
  color: var(--color-danger);
  font-weight: 600;
}

.no-data {
  text-align: center;
  color: var(--color-muted);
}
</style>
