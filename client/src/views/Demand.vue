<template>
  <div class="demand">
    <div class="page-header">
      <h2>{{ t('demand.title') }}</h2>
      <p>{{ t('demand.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div class="demand-trend-cards">
        <div class="trend-card increasing-card">
          <div class="trend-header">
            <div class="trend-icon">↑</div>
            <div>
              <div class="trend-label">{{ t('demand.increasingDemand') }}</div>
              <div class="trend-count">{{ t('demand.itemsCount', { count: getForecastsByTrend('increasing').length }) }}</div>
            </div>
          </div>
          <div class="trend-items">
            <div v-for="item in getForecastsByTrend('increasing').slice(0, 5)" :key="item.id" class="trend-item">
              <span class="item-name">{{ item.item_name }}</span>
              <span class="item-change">{{ getChangePercent(item) }}</span>
            </div>
            <div v-if="getForecastsByTrend('increasing').length > 5" class="more-items">
              +{{ getForecastsByTrend('increasing').length - 5 }} {{ t('demand.more') }}
            </div>
          </div>
        </div>

        <div class="trend-card stable-card">
          <div class="trend-header">
            <div class="trend-icon">→</div>
            <div>
              <div class="trend-label">{{ t('demand.stableDemand') }}</div>
              <div class="trend-count">{{ t('demand.itemsCount', { count: getForecastsByTrend('stable').length }) }}</div>
            </div>
          </div>
          <div class="trend-items">
            <div v-for="item in getForecastsByTrend('stable').slice(0, 5)" :key="item.id" class="trend-item">
              <span class="item-name">{{ item.item_name }}</span>
              <span class="item-change neutral">{{ getChangePercent(item) }}</span>
            </div>
            <div v-if="getForecastsByTrend('stable').length > 5" class="more-items">
              +{{ getForecastsByTrend('stable').length - 5 }} {{ t('demand.more') }}
            </div>
          </div>
        </div>

        <div class="trend-card decreasing-card">
          <div class="trend-header">
            <div class="trend-icon">↓</div>
            <div>
              <div class="trend-label">{{ t('demand.decreasingDemand') }}</div>
              <div class="trend-count">{{ t('demand.itemsCount', { count: getForecastsByTrend('decreasing').length }) }}</div>
            </div>
          </div>
          <div class="trend-items">
            <div v-for="item in getForecastsByTrend('decreasing').slice(0, 5)" :key="item.id" class="trend-item">
              <span class="item-name">{{ item.item_name }}</span>
              <span class="item-change">{{ getChangePercent(item) }}</span>
            </div>
            <div v-if="getForecastsByTrend('decreasing').length > 5" class="more-items">
              +{{ getForecastsByTrend('decreasing').length - 5 }} {{ t('demand.more') }}
            </div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('demand.demandForecasts') }}</h3>
        </div>
        <RecordCards v-if="isPhone" :records="forecastCards" :label="t('demand.demandForecasts')" />
        <div v-else class="table-container">
          <table>
            <thead>
              <tr>
                <th>{{ t('demand.table.sku') }}</th>
                <th>{{ t('demand.table.itemName') }}</th>
                <th class="num">{{ t('demand.table.currentDemand') }}</th>
                <th class="num">{{ t('demand.table.forecastedDemand') }}</th>
                <th class="num">{{ t('demand.table.change') }}</th>
                <th>{{ t('demand.table.trend') }}</th>
                <th>{{ t('demand.table.period') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="forecast in forecasts" :key="forecast.id">
                <td><strong>{{ forecast.item_sku }}</strong></td>
                <td>{{ forecast.item_name }}</td>
                <td class="num">{{ forecast.current_demand }}</td>
                <td class="num"><strong>{{ forecast.forecasted_demand }}</strong></td>
                <td class="num">
                  <span :style="{ color: getChangeColor(forecast) }">
                    {{ getChangePercent(forecast) }}
                  </span>
                </td>
                <td>
                  <span :class="['badge', forecast.trend]">
                    {{ t(`trends.${forecast.trend}`) }}
                  </span>
                </td>
                <td>{{ translatePeriod(forecast.period) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, watch, computed } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { useRequestGuard } from '../composables/useRequestGuard'
import { useIsPhone } from '../composables/useIsPhone'
import RecordCards from '../components/RecordCards.vue'

export default {
  name: 'Demand',
  components: { RecordCards },
  setup() {
    const { t } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const allForecasts = ref([])
    const inventoryItems = ref([])

    // Use shared filters
    const { selectedLocation, selectedCategory, getCurrentFilters } = useFilters()

    // Filter forecasts based on inventory filters
    const forecasts = computed(() => {
      if (selectedLocation.value === 'all' && selectedCategory.value === 'all') {
        return allForecasts.value
      }

      // Get SKUs of items that match the filters
      const validSkus = new Set(inventoryItems.value.map(item => item.sku))
      return allForecasts.value.filter(f => validSkus.has(f.item_sku))
    })

    const nextRequest = useRequestGuard()

    const loadForecasts = async () => {
      const isCurrent = nextRequest()
      try {
        loading.value = true
        error.value = null
        const filters = getCurrentFilters()

        const [forecastsData, inventoryData] = await Promise.all([
          api.getDemandForecasts(),
          api.getInventory({
            warehouse: filters.warehouse,
            category: filters.category
          })
        ])
        if (!isCurrent()) return

        allForecasts.value = forecastsData
        inventoryItems.value = inventoryData
      } catch (err) {
        if (isCurrent()) error.value = 'Failed to load demand forecasts: ' + err.message
      } finally {
        if (isCurrent()) loading.value = false
      }
    }

    // Watch for filter changes and reload data
    watch([selectedLocation, selectedCategory], () => {
      loadForecasts()
    })

    const getForecastsByTrend = (trend) => {
      return forecasts.value.filter(f => f.trend === trend)
    }

    // Signed percentage including the % sign; N/A when there is no current demand
    const getChangePercent = (forecast) => {
      if (!forecast.current_demand) return t('common.notAvailable')
      const change = (forecast.forecasted_demand - forecast.current_demand) / forecast.current_demand * 100
      return `${change > 0 ? '+' : ''}${change.toFixed(1)}%`
    }

    const getChangeColor = (forecast) => {
      const change = forecast.forecasted_demand - forecast.current_demand
      if (!forecast.current_demand) return 'var(--color-muted)'
      const changePercent = Math.abs((change / forecast.current_demand) * 100)

      // If change is within ±2%, consider it stable and show blue
      if (changePercent <= 2) {
        return 'var(--color-accent)' // Blue for stable
      }

      if (change > 0) return 'var(--color-success)' // Green for increasing
      if (change < 0) return 'var(--color-danger)' // Red for decreasing
      return 'var(--color-accent)' // Blue for no change
    }

    const translatePeriod = (period) => {
      // Period values like "Next 3 months", "Q1 2025", "30 days", etc.
      const { currentLocale } = useI18n()
      if (currentLocale.value === 'ja') {
        return period
          .replace(/Next\s+/i, '次の')
          .replace(/\s+months/i, 'か月')
          .replace(/\s+month/i, 'か月')
          .replace(/\s+days/i, '日間')
          .replace(/\s+day/i, '日')
          .replace('Q1', '第1四半期')
          .replace('Q2', '第2四半期')
          .replace('Q3', '第3四半期')
          .replace('Q4', '第4四半期')
      }
      return period
    }

    const isPhone = useIsPhone()
    const field = (key, label, value, color) => ({ key, label: t(`demand.table.${label}`), value, color })

    const forecastCards = computed(() => forecasts.value.map(forecast => ({
      key: forecast.id,
      source: forecast,
      title: { label: t('demand.table.itemName'), value: forecast.item_name },
      badges: [{ label: t('demand.table.trend'), text: t(`trends.${forecast.trend}`), class: forecast.trend }],
      fields: [
        field('sku', 'sku', forecast.item_sku),
        field('forecast', 'forecastedDemand', forecast.forecasted_demand),
        field('change', 'change', getChangePercent(forecast), getChangeColor(forecast))
      ],
      more: [
        field('current', 'currentDemand', forecast.current_demand),
        field('period', 'period', translatePeriod(forecast.period))
      ]
    })))

    onMounted(loadForecasts)

    return {
      t,
      isPhone,
      forecastCards,
      loading,
      error,
      forecasts,
      getForecastsByTrend,
      getChangePercent,
      getChangeColor,
      translatePeriod
    }
  }
}
</script>

<style scoped>
/* Three across or one column: never two plus an orphan */
.demand-trend-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}

@media (max-width: 860px) {
  .demand-trend-cards {
    grid-template-columns: minmax(0, 1fr);
  }
}

.trend-card {
  min-width: 0;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: var(--space-4);
}

.trend-header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
}

.trend-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  font-size: var(--text-lg);
  font-weight: 700;
  flex-shrink: 0;
}

.increasing-card .trend-icon {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.stable-card .trend-icon {
  background: var(--color-info-soft);
  color: var(--color-info-text);
}

.decreasing-card .trend-icon {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.trend-label {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-muted);
}

.trend-count {
  font-size: var(--text-lg);
  font-weight: 700;
}

.trend-items {
  display: flex;
  flex-direction: column;
}

.trend-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-2) 0;
  border-top: 1px solid var(--color-subtle);
  font-variant-numeric: tabular-nums;
}

.item-name {
  font-size: 0.875rem;
  color: var(--color-text);
  font-weight: 500;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin-right: 1rem;
}

.item-change {
  font-size: 0.813rem;
  font-weight: 700;
  flex-shrink: 0;
}

.increasing-card .item-change {
  color: var(--color-success);
}

.stable-card .item-change {
  color: var(--color-accent);
}

.decreasing-card .item-change {
  color: var(--color-danger);
}

.item-change.neutral {
  color: var(--color-muted);
}

.more-items {
  font-size: 0.813rem;
  color: var(--color-muted);
  font-style: italic;
  text-align: center;
  padding: 0.5rem;
}
</style>
