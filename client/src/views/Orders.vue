<template>
  <div class="orders">
    <div class="page-header">
      <h2>{{ t('orders.title') }}</h2>
      <p>{{ t('orders.description') }}</p>
    </div>

    <!-- Outside the loading chain below: it loads once and fails independently of the orders table -->
    <div class="card">
      <div class="card-header">
        <h3 class="card-title">
          {{ t('orders.submitted.title') }}
          <!-- A count is only meaningful once the list has loaded -->
          <template v-if="!submittedLoading && !submittedError">({{ submittedOrders.length }})</template>
        </h3>
        <span class="section-note">{{ t('orders.submitted.note') }}</span>
      </div>
      <div v-if="submittedLoading" class="loading">{{ t('common.loading') }}</div>
      <div v-else-if="submittedError" class="error">{{ t('orders.submitted.loadFailed') }}</div>
      <div v-else-if="submittedOrders.length === 0" class="section-empty">{{ t('orders.submitted.empty') }}</div>
      <RecordCards v-else-if="isPhone" :records="submittedCards" :label="t('orders.submitted.title')">
        <template #details="{ record }">
          <div v-for="line in record.source.lines" :key="line.sku" class="item-entry">
            <span class="item-name">{{ translateProductName(line.name) }}</span>
            <span class="item-meta">{{ t('orders.quantity') }}: {{ line.quantity }} @ {{ formatMoney(line.unit_cost) }}</span>
            <span class="item-meta">{{ t('orders.submitted.leadTime') }}: {{ t('orders.submitted.days', { count: line.lead_time_days }) }}</span>
          </div>
        </template>
      </RecordCards>
      <div v-else class="table-container">
        <table class="orders-table submitted-table">
          <thead>
            <tr>
              <th class="col-order-number">{{ t('orders.table.orderNumber') }}</th>
              <th class="col-date">{{ t('orders.submitted.submittedDate') }}</th>
              <th class="col-items">{{ t('orders.table.items') }}</th>
              <th class="col-value num">{{ t('orders.table.totalValue') }}</th>
              <th class="col-date">{{ t('orders.submitted.leadTime') }}</th>
              <th class="col-date">{{ t('orders.table.expectedDelivery') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in submittedOrders" :key="order.id">
              <td class="col-order-number"><strong>{{ order.order_number }}</strong></td>
              <td class="col-date">{{ formatDate(order.created_date) }}</td>
              <td class="col-items">
                <details class="items-details">
                  <summary class="items-summary">
                    {{ t('orders.itemsCount', { count: order.lines.length }) }}
                  </summary>
                  <div class="items-dropdown">
                    <div v-for="line in order.lines" :key="line.sku" class="item-entry">
                      <span class="item-name">{{ translateProductName(line.name) }}</span>
                      <span class="item-meta">{{ t('orders.quantity') }}: {{ line.quantity }} @ {{ formatMoney(line.unit_cost) }}</span>
                      <span class="item-meta">{{ t('orders.submitted.leadTime') }}: {{ t('orders.submitted.days', { count: line.lead_time_days }) }}</span>
                    </div>
                  </div>
                </details>
              </td>
              <td class="col-value num"><strong>{{ formatMoney(order.total_cost) }}</strong></td>
              <td class="col-date">{{ t('orders.submitted.days', { count: order.lead_time_days }) }}</td>
              <td class="col-date">{{ formatDate(order.expected_delivery) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div class="stats-grid">
        <div class="stat-card success">
          <div class="stat-label">{{ t('status.delivered') }}</div>
          <div class="stat-value">{{ getOrdersByStatus('Delivered').length }}</div>
        </div>
        <div class="stat-card info">
          <div class="stat-label">{{ t('status.shipped') }}</div>
          <div class="stat-value">{{ getOrdersByStatus('Shipped').length }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-label">{{ t('status.processing') }}</div>
          <div class="stat-value">{{ getOrdersByStatus('Processing').length }}</div>
        </div>
        <div class="stat-card danger">
          <div class="stat-label">{{ t('status.backordered') }}</div>
          <div class="stat-value">{{ getOrdersByStatus('Backordered').length }}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('orders.allOrders') }} ({{ orders.length }})</h3>
        </div>
        <RecordCards v-if="isPhone" :records="orderCards" :label="t('orders.allOrders')">
          <template #details="{ record }">
            <div v-for="item in record.source.items" :key="item.lineKey" class="item-entry">
              <span class="item-name">{{ translateProductName(item.name) }}</span>
              <span class="item-meta">{{ t('orders.quantity') }}: {{ item.quantity }} @ {{ formatMoney(item.unit_price) }}</span>
            </div>
          </template>
        </RecordCards>
        <div v-else class="table-container">
          <table class="orders-table">
            <thead>
              <tr>
                <th class="col-order-number">{{ t('orders.table.orderNumber') }}</th>
                <th class="col-customer">{{ t('orders.table.customer') }}</th>
                <th class="col-items">{{ t('orders.table.items') }}</th>
                <th class="col-status">{{ t('orders.table.status') }}</th>
                <th class="col-date">{{ t('orders.table.orderDate') }}</th>
                <th class="col-date">{{ t('orders.table.expectedDelivery') }}</th>
                <th class="col-value num">{{ t('orders.table.totalValue') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="order in orders" :key="order.id">
                <td class="col-order-number"><strong>{{ order.order_number }}</strong></td>
                <td class="col-customer">{{ translateCustomerName(order.customer) }}</td>
                <td class="col-items">
                  <details class="items-details">
                    <summary class="items-summary">
                      {{ t('orders.itemsCount', { count: order.items.length }) }}
                    </summary>
                    <div class="items-dropdown">
                      <div v-for="item in order.items" :key="item.lineKey" class="item-entry">
                        <span class="item-name">{{ translateProductName(item.name) }}</span>
                        <span class="item-meta">{{ t('orders.quantity') }}: {{ item.quantity }} @ {{ formatMoney(item.unit_price) }}</span>
                      </div>
                    </div>
                  </details>
                </td>
                <td class="col-status">
                  <span :class="['badge', getOrderStatusClass(order.status)]">
                    {{ t(`status.${order.status.toLowerCase()}`) }}
                  </span>
                </td>
                <td class="col-date">{{ formatDate(order.order_date) }}</td>
                <td class="col-date">{{ formatDate(order.expected_delivery) }}</td>
                <td class="col-value num"><strong>{{ formatMoney(order.total_value) }}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, watch } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { useRequestGuard } from '../composables/useRequestGuard'
import { formatCurrencyWithDecimals } from '../utils/currency'
import { parseLocalDate, formatLocalDate } from '../utils/date'
import { useIsPhone } from '../composables/useIsPhone'
import RecordCards from '../components/RecordCards.vue'

export default {
  name: 'Orders',
  components: { RecordCards },
  setup() {
    const { t, currentCurrency, translateProductName, translateCustomerName } = useI18n()

    const formatMoney = (value) => formatCurrencyWithDecimals(value, currentCurrency.value, 2)
    const loading = ref(true)
    const error = ref(null)
    const orders = ref([])

    const submittedOrders = ref([])
    const submittedLoading = ref(true)
    const submittedError = ref(false)

    // Not tied to the filter watcher: submitted orders ignore the global filters
    const loadSubmittedOrders = async () => {
      try {
        submittedOrders.value = await api.getRestockOrders()
      } catch (err) {
        console.error('Failed to load submitted orders', err)
        submittedError.value = true
      } finally {
        submittedLoading.value = false
      }
    }

    // Use shared filters
    const {
      selectedPeriod,
      selectedLocation,
      selectedCategory,
      selectedStatus,
      getCurrentFilters
    } = useFilters()

    const nextRequest = useRequestGuard()

    const loadOrders = async () => {
      const isCurrent = nextRequest()
      try {
        loading.value = true
        error.value = null
        const filters = getCurrentFilters()
        const fetchedOrders = await api.getOrders(filters)
        if (!isCurrent()) return

        // An order can list the same SKU twice, so number repeats to get unique line keys
        fetchedOrders.forEach(order => {
          const seen = {}
          order.items.forEach(item => {
            seen[item.sku] = (seen[item.sku] || 0) + 1
            item.lineKey = `${item.sku}-${seen[item.sku]}`
          })
        })

        // Sort orders by order_date (earliest first)
        orders.value = fetchedOrders.sort((a, b) => {
          return (parseLocalDate(a.order_date) || 0) - (parseLocalDate(b.order_date) || 0)
        })
      } catch (err) {
        if (isCurrent()) error.value = 'Failed to load orders: ' + err.message
      } finally {
        if (isCurrent()) loading.value = false
      }
    }

    // Watch for filter changes and reload data
    watch([selectedPeriod, selectedLocation, selectedCategory, selectedStatus], () => {
      loadOrders()
    })

    const getOrdersByStatus = (status) => {
      return orders.value.filter(order => order.status === status)
    }

    const getOrderStatusClass = (status) => {
      const statusMap = {
        'Delivered': 'success',
        'Shipped': 'info',
        'Processing': 'warning',
        'Backordered': 'danger'
      }
      return statusMap[status] || 'info'
    }

    const formatDate = (dateString) => {
      const { currentLocale } = useI18n()
      const locale = currentLocale.value === 'ja' ? 'ja-JP' : 'en-US'
      return formatLocalDate(dateString, locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    }

    const isPhone = useIsPhone()
    const field = (key, label, value) => ({ key, label: t(label), value })

    const orderCards = computed(() => orders.value.map(order => ({
      key: order.id,
      source: order,
      title: { label: t('orders.table.orderNumber'), value: order.order_number },
      badges: [{
        label: t('orders.table.status'),
        text: t(`status.${order.status.toLowerCase()}`),
        class: getOrderStatusClass(order.status)
      }],
      fields: [
        field('customer', 'orders.table.customer', translateCustomerName(order.customer)),
        field('value', 'orders.table.totalValue', formatMoney(order.total_value)),
        field('expected', 'orders.table.expectedDelivery', formatDate(order.expected_delivery)),
        field('items', 'orders.table.items', t('orders.itemsCount', { count: order.items.length }))
      ],
      more: [field('date', 'orders.table.orderDate', formatDate(order.order_date))]
    })))

    const submittedCards = computed(() => submittedOrders.value.map(order => ({
      key: order.id,
      source: order,
      title: { label: t('orders.table.orderNumber'), value: order.order_number },
      fields: [
        field('value', 'orders.table.totalValue', formatMoney(order.total_cost)),
        field('expected', 'orders.table.expectedDelivery', formatDate(order.expected_delivery)),
        field('items', 'orders.table.items', t('orders.itemsCount', { count: order.lines.length }))
      ],
      more: [
        field('submitted', 'orders.submitted.submittedDate', formatDate(order.created_date)),
        field('lead', 'orders.submitted.leadTime', t('orders.submitted.days', { count: order.lead_time_days }))
      ]
    })))

    onMounted(loadOrders)
    onMounted(loadSubmittedOrders)

    return {
      t,
      isPhone,
      orderCards,
      submittedCards,
      loading,
      error,
      orders,
      submittedOrders,
      submittedLoading,
      submittedError,
      getOrdersByStatus,
      getOrderStatusClass,
      formatDate,
      formatMoney,
      translateProductName,
      translateCustomerName
    }
  }
}
</script>

<style scoped>
/* Fixed table layout to prevent column shifting */
.orders-table {
  table-layout: fixed;
  width: 100%;
  /* Below this the card scrolls instead of crushing the columns */
  min-width: 820px;
}

/* Column widths are shares, so all seven fit beside the sidebar at 1024px */
.col-order-number {
  width: 16%;
}

.col-customer {
  width: 18%;
}

.col-items {
  width: 12%;
}

.col-status {
  width: 14%;
}

.col-date {
  width: 13%;
}

.col-value {
  width: 14%;
}

/* The submitted table has no customer or status, so its item list gets the spare width */
.submitted-table .col-items {
  width: 31%;
}

.submitted-table .col-date {
  width: 13%;
}

/* Items details styling */
.items-details {
  position: relative;
}

.items-summary {
  cursor: pointer;
  color: var(--color-accent);
  font-weight: 500;
  list-style: none;
  user-select: none;
  display: inline-block;
}

.items-summary::-webkit-details-marker {
  display: none;
}

.items-summary::before {
  content: '▶';
  display: inline-block;
  margin-right: 0.375rem;
  font-size: 0.75rem;
  transition: transform 0.2s;
}

.items-details[open] .items-summary::before {
  transform: rotate(90deg);
}

.items-summary:hover {
  color: var(--color-accent);
  text-decoration: underline;
}

/* Dropdown container */
.items-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 0.5rem;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 8px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
  padding: 0.75rem;
  z-index: 10;
  min-width: 300px;
  max-width: 400px;
}

.item-entry {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  padding: 0.5rem;
  border-bottom: 1px solid var(--color-subtle);
}

.item-entry:last-child {
  border-bottom: none;
}

.item-name {
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--color-text);
}

.item-meta {
  font-size: 0.813rem;
  color: var(--color-muted);
}

.section-note,
.section-empty {
  font-size: 0.813rem;
  color: var(--color-muted);
}

/* This table is short, so a floating dropdown would be clipped by the scroll container */
.submitted-table .items-dropdown {
  position: static;
  min-width: 0;
}

.submitted-table td {
  vertical-align: top;
}
</style>
