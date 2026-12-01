<template>
  <div class="backlog">
    <div class="page-header">
      <h2>{{ t('backlog.title') }}</h2>
      <p>{{ t('backlog.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div class="stats-grid">
        <div class="stat-card danger">
          <div class="stat-label">{{ t('backlog.highPriority') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('high').length }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-label">{{ t('backlog.mediumPriority') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('medium').length }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">{{ t('backlog.lowPriority') }}</div>
          <div class="stat-value">{{ getBacklogByPriority('low').length }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('backlog.totalItems') }}</div>
          <div class="stat-value">{{ backlogItems.length }}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('backlog.items') }}</h3>
        </div>
        <div v-if="backlogItems.length === 0" class="empty-state">
          <p style="color: var(--color-success); font-weight: 600;">
            {{ t('dashboard.inventoryShortages.noShortages') }}
          </p>
        </div>
        <RecordCards v-else-if="isPhone" :records="backlogCards" :label="t('backlog.items')" />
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
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in backlogItems" :key="item.id">
                <td><strong>{{ item.order_id }}</strong></td>
                <td><strong>{{ item.item_sku }}</strong></td>
                <td>{{ translateProductName(item.item_name) }}</td>
                <td class="num">{{ item.quantity_needed }}</td>
                <td class="num">{{ item.quantity_available }}</td>
                <td>
                  <span class="badge danger">
                    {{ item.quantity_needed - item.quantity_available }} {{ t('dashboard.inventoryShortages.unitsShort') }}
                  </span>
                </td>
                <td>
                  <span :style="{ color: item.days_delayed > 7 ? 'var(--color-danger)' : 'var(--color-warning)' }">
                    {{ item.days_delayed }} {{ t('dashboard.inventoryShortages.days') }}
                  </span>
                </td>
                <td>
                  <span :class="['badge', item.priority]">
                    {{ t(`priority.${item.priority}`) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { useRequestGuard } from '../composables/useRequestGuard'
import { useIsPhone } from '../composables/useIsPhone'
import RecordCards from '../components/RecordCards.vue'

export default {
  name: 'Backlog',
  components: { RecordCards },
  setup() {
    const { t, translateProductName } = useI18n()
    const loading = ref(true)
    const error = ref(null)
    const allBacklogItems = ref([])

    // Use shared filters
    const { selectedLocation, selectedCategory } = useFilters()

    // Backlog items carry the warehouse and category of their order
    const backlogItems = computed(() => allBacklogItems.value.filter(item =>
      (selectedLocation.value === 'all' || item.warehouse === selectedLocation.value) &&
      (selectedCategory.value === 'all' || item.category?.toLowerCase() === selectedCategory.value)
    ))

    const nextRequest = useRequestGuard()

    const loadBacklog = async () => {
      const isCurrent = nextRequest()
      try {
        loading.value = true
        error.value = null
        const data = await api.getBacklog()
        if (isCurrent()) allBacklogItems.value = data
      } catch (err) {
        if (isCurrent()) error.value = 'Failed to load backlog: ' + err.message
      } finally {
        if (isCurrent()) loading.value = false
      }
    }

    const getBacklogByPriority = (priority) => {
      return backlogItems.value.filter(item => item.priority === priority)
    }

    const isPhone = useIsPhone()
    const label = (key) => t(`dashboard.inventoryShortages.${key}`)
    const field = (key, value, color) => ({ key, label: label(key), value, color })

    const backlogCards = computed(() => backlogItems.value.map(item => ({
      key: item.id,
      source: item,
      title: { label: label('itemName'), value: translateProductName(item.item_name) },
      badges: [{ label: label('priority'), text: t(`priority.${item.priority}`), class: item.priority }],
      fields: [
        field('orderId', item.order_id),
        field('shortage', `${item.quantity_needed - item.quantity_available} ${label('unitsShort')}`, 'var(--color-danger-text)'),
        field('daysDelayed', `${item.days_delayed} ${label('days')}`, item.days_delayed > 7 ? 'var(--color-danger)' : 'var(--color-warning)')
      ],
      more: [
        field('sku', item.item_sku),
        field('quantityNeeded', item.quantity_needed),
        field('quantityAvailable', item.quantity_available)
      ]
    })))

    onMounted(loadBacklog)

    return {
      t,
      isPhone,
      backlogCards,
      translateProductName,
      loading,
      error,
      backlogItems,
      getBacklogByPriority
    }
  }
}
</script>
