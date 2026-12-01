<template>
  <div class="restocking">
    <div class="page-header">
      <h2>{{ t('restocking.title') }}</h2>
      <p>{{ t('restocking.description') }}</p>
    </div>

    <div v-if="loadError" class="error" role="alert">
      {{ t('restocking.loadFailed') }}: {{ loadError }}
      <button type="button" class="btn btn-primary btn-sm retry-button" @click="reloadNow">{{ t('restocking.retry') }}</button>
    </div>

    <!-- Only the first load blanks the page; later reloads keep the slider mounted so a drag survives -->
    <div v-if="!data && pending" class="loading">{{ t('common.loading') }}</div>
    <template v-else-if="data">
      <div v-if="!loadError && data.lines.length === 0" class="card empty-state" :class="{ stale: pending }">
        {{ t('restocking.empty') }}
      </div>

      <template v-else>
        <div class="card">
          <div class="budget-header">
            <label class="card-title" for="restock-budget">{{ t('restocking.budget') }}</label>
            <span class="budget-value">{{ formatWhole(budget) }}</span>
          </div>
          <!-- min, max and step must stay ahead of value, or the browser clamps against the old range -->
          <input
            id="restock-budget"
            class="budget-slider"
            type="range"
            min="0"
            :max="sliderMax"
            :step="STEP"
            :value="budget"
            :disabled="submitting"
            :aria-valuetext="formatWhole(budget)"
            @input="onBudgetInput"
          />
          <div class="budget-range">
            <span>{{ formatWhole(0) }}</span>
            <span v-if="!loadError">{{ t('restocking.fullCoverage', { amount: formatMoney(data.full_coverage_cost) }) }}</span>
            <span>{{ formatWhole(sliderMax) }}</span>
          </div>
        </div>

        <!-- Figures from a failed reload belong to older inputs, so they are hidden -->
        <div v-if="!loadError" :class="{ stale: pending }" :aria-busy="pending">
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-label">{{ t('restocking.budget') }}</div>
              <div class="stat-value">{{ formatMoney(data.budget) }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">{{ t('restocking.orderCost') }}</div>
              <div class="stat-value">{{ formatMoney(data.total_cost) }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">{{ t('restocking.remaining') }}</div>
              <div class="stat-value">{{ formatMoney(data.remaining_budget) }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-label">{{ t('restocking.itemsToOrder') }}</div>
              <div class="stat-value">{{ orderableCount }}</div>
            </div>
          </div>

          <div class="card">
            <div class="card-header">
              <h3 class="card-title">{{ t('restocking.recommendations') }} ({{ data.lines.length }})</h3>
            </div>
            <RecordCards v-if="isPhone" :records="lineCards" :label="t('restocking.recommendations')" />
            <div v-else class="table-container">
              <table>
                <thead>
                  <tr>
                    <th>{{ t('restocking.table.item') }}</th>
                    <th>{{ t('restocking.table.sku') }}</th>
                    <th>{{ t('restocking.table.trend') }}</th>
                    <th class="num">{{ t('restocking.table.onHand') }}</th>
                    <th class="num">{{ t('restocking.table.reorderPoint') }}</th>
                    <th class="num">{{ t('restocking.table.forecast') }}</th>
                    <th class="num">{{ t('restocking.table.shortfall') }}</th>
                    <th class="num">{{ t('restocking.table.orderQty') }}</th>
                    <th class="num">{{ t('restocking.table.unitCost') }}</th>
                    <th class="num">{{ t('restocking.table.lineCost') }}</th>
                    <th class="num">{{ t('restocking.table.leadTime') }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="line in data.lines"
                    :key="line.sku"
                    :class="{ unfunded: line.quantity === 0, partial: isPartial(line) }"
                  >
                    <td>
                      <strong>{{ translateProductName(line.name) }}</strong>
                      <div class="warehouse">{{ translateWarehouse(line.warehouse) }}</div>
                    </td>
                    <td class="sku">{{ line.sku }}</td>
                    <td><span :class="['badge', line.trend]">{{ t(`trends.${line.trend}`) }}</span></td>
                    <td class="num">{{ line.quantity_on_hand }}</td>
                    <td class="num">{{ line.reorder_point }}</td>
                    <td class="num">{{ line.forecasted_demand }}</td>
                    <td class="num">{{ line.shortfall }}</td>
                    <td class="num">
                      <strong>{{ line.quantity }}</strong>
                      <div v-if="line.quantity === 0"><span class="badge danger">{{ t('restocking.unfunded') }}</span></div>
                      <div v-else-if="isPartial(line)"><span class="badge warning">{{ t('restocking.partial') }}</span></div>
                    </td>
                    <td class="num">{{ formatMoney(line.unit_cost) }}</td>
                    <td class="num">{{ formatMoney(line.line_cost) }}</td>
                    <td class="num">{{ t('orders.submitted.days', { count: line.lead_time_days }) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </template>
    </template>

    <!-- Outside the loading chain so the live regions exist before any message arrives,
         and an order result survives a filter change that empties the page -->
    <div class="actions">
      <div class="order-feedback">
        <div role="status">
          <div v-if="placedOrder" class="success-message">
            {{ t('restocking.success', { orderNumber: placedOrder.order_number }) }}
            <router-link to="/orders">{{ t('restocking.viewOrders') }}</router-link>
          </div>
        </div>
        <div role="alert">
          <div v-if="submitError" class="error">{{ t(submitError) }}</div>
        </div>
      </div>
      <template v-if="data && (loadError || data.lines.length > 0)">
        <span v-if="!pending && !loadError && orderableCount === 0" class="hint">
          {{ t('restocking.nothingAffordable') }}
        </span>
        <button type="button" class="btn btn-primary order-button" :disabled="!canSubmit" @click="placeOrder">
          {{ submitting ? t('restocking.placing') : t('restocking.placeOrder') }}
        </button>
      </template>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { api } from '../api'
import { useFilters } from '../composables/useFilters'
import { useI18n } from '../composables/useI18n'
import { useRequestGuard } from '../composables/useRequestGuard'
import { formatCurrencyWithDecimals } from '../utils/currency'
import { useIsPhone } from '../composables/useIsPhone'
import RecordCards from '../components/RecordCards.vue'

// Slider amounts are always USD; only the labels are converted for display
const STEP = 500
const DEFAULT_BUDGET = 25000
const DEBOUNCE_MS = 300

const roundUpToStep = (amount) => Math.ceil(amount / STEP) * STEP

export default {
  name: 'Restocking',
  components: { RecordCards },
  setup() {
    const { t, currentCurrency, translateProductName, translateWarehouse } = useI18n()
    const { selectedLocation, selectedCategory, getCurrentFilters } = useFilters()

    const formatMoney = (value) => formatCurrencyWithDecimals(value, currentCurrency.value, 2)
    const formatWhole = (value) => formatCurrencyWithDecimals(value, currentCurrency.value)

    // What the user asked for; only the slider changes it
    const chosenBudget = ref(DEFAULT_BUDGET)
    // The amount actually requested and shown: chosenBudget capped to the current maximum
    const budget = ref(DEFAULT_BUDGET)
    const data = ref(null)
    // True from the moment an input changes until its response arrives (debounce and request)
    const pending = ref(true)
    const loadError = ref(null)
    const submitting = ref(false)
    const submitError = ref(null)
    const placedOrder = ref(null)
    // True once the inputs on screen have been ordered, to prevent a duplicate
    const alreadyOrdered = ref(false)

    // The budget and filters that produced `data`; an order is submitted with exactly these
    let loadedRequest = null
    // Bumped on every input change, so a late submit failure is not shown against new inputs
    let inputVersion = 0
    let debounceTimer = null
    const nextRequest = useRequestGuard()

    const sliderMax = computed(() => roundUpToStep(data.value?.full_coverage_cost || 0))
    const orderableCount = computed(() => data.value?.lines.filter(line => line.quantity > 0).length || 0)
    // A placed order blocks resubmission until an input changes, which clears it
    const canSubmit = computed(() =>
      !pending.value && !submitting.value && !loadError.value && !alreadyOrdered.value && orderableCount.value > 0
    )
    const isPartial = (line) => line.quantity > 0 && line.quantity < line.shortfall

    const loadRecommendations = async () => {
      const isCurrent = nextRequest()
      const { warehouse, category } = getCurrentFilters()
      const filters = { warehouse, category }
      try {
        let requested = chosenBudget.value
        let result = await api.getRestockRecommendations(requested, filters)
        if (!isCurrent()) return

        // Filters can shrink the slider below the chosen budget. Request the capped amount
        // so the label, the figures and the order agree; chosenBudget is untouched, so
        // widening the filters restores it. With no shortfalls the slider is hidden.
        const max = roundUpToStep(result.full_coverage_cost)
        if (max > 0 && requested > max) {
          requested = max
          result = await api.getRestockRecommendations(requested, filters)
          if (!isCurrent()) return
        }

        budget.value = requested
        data.value = result
        loadedRequest = { budget: requested, filters }
        pending.value = false
      } catch (err) {
        if (!isCurrent()) return
        loadError.value = err.message
        pending.value = false
      }
    }

    const invalidate = () => {
      inputVersion++
      clearTimeout(debounceTimer)
      // Discard any in-flight response now; otherwise it could land during the debounce
      // window and re-enable the button for inputs that are no longer shown
      nextRequest()
      loadedRequest = null
      pending.value = true
      loadError.value = null
      submitError.value = null
      placedOrder.value = null
      alreadyOrdered.value = false
    }

    const reloadNow = () => {
      invalidate()
      loadRecommendations()
    }

    const onBudgetInput = (event) => {
      chosenBudget.value = Number(event.target.value)
      budget.value = chosenBudget.value
      invalidate()
      debounceTimer = setTimeout(loadRecommendations, DEBOUNCE_MS)
    }

    const placeOrder = async () => {
      if (!canSubmit.value || !loadedRequest) return
      submitting.value = true
      submitError.value = null
      const version = inputVersion
      try {
        // Shown even if filters changed meanwhile: the order exists and the user should know
        placedOrder.value = await api.createRestockOrder(loadedRequest.budget, loadedRequest.filters)
        // The order may finish after the inputs changed; only block the ones it was placed for
        if (version === inputVersion) alreadyOrdered.value = true
      } catch (err) {
        console.error('Failed to place restocking order', err)
        if (version === inputVersion) {
          submitError.value = err.response?.status === 400
            ? 'restocking.nothingAffordable'
            : 'restocking.submitFailed'
        }
      } finally {
        submitting.value = false
      }
    }

    const isPhone = useIsPhone()

    const lineCards = computed(() => (data.value?.lines || []).map(line => {
      const field = (key, value) => ({ key, label: t(`restocking.table.${key}`), value })
      const badges = [{ label: t('restocking.table.trend'), text: t(`trends.${line.trend}`), class: line.trend }]
      const unfunded = line.quantity === 0
      const partial = isPartial(line)
      if (unfunded || partial) {
        badges.unshift({
          label: t('inventory.table.status'),
          text: t(unfunded ? 'restocking.unfunded' : 'restocking.partial'),
          class: unfunded ? 'danger' : 'warning'
        })
      }
      return {
        key: line.sku,
        source: line,
        tone: unfunded ? 'unfunded' : partial ? 'partial' : '',
        title: { label: t('restocking.table.item'), value: translateProductName(line.name) },
        badges,
        fields: [
          field('orderQty', line.quantity),
          field('lineCost', formatMoney(line.line_cost)),
          field('shortfall', line.shortfall),
          field('sku', line.sku)
        ],
        more: [
          { key: 'warehouse', label: t('inventory.table.warehouse'), value: translateWarehouse(line.warehouse) },
          field('onHand', line.quantity_on_hand),
          field('reorderPoint', line.reorder_point),
          field('forecast', line.forecasted_demand),
          field('unitCost', formatMoney(line.unit_cost)),
          field('leadTime', t('orders.submitted.days', { count: line.lead_time_days }))
        ]
      }
    }))

    watch([selectedLocation, selectedCategory], reloadNow)

    onMounted(loadRecommendations)
    onBeforeUnmount(() => {
      clearTimeout(debounceTimer)
      nextRequest()
    })

    return {
      t,
      isPhone,
      lineCards,
      STEP,
      budget,
      data,
      pending,
      loadError,
      submitting,
      submitError,
      placedOrder,
      sliderMax,
      orderableCount,
      canSubmit,
      isPartial,
      reloadNow,
      onBudgetInput,
      placeOrder,
      formatMoney,
      formatWhole,
      translateProductName,
      translateWarehouse
    }
  }
}
</script>

<style scoped>
.budget-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 0.75rem;
}

.budget-value {
  font-size: var(--text-2xl);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.budget-slider {
  width: 100%;
  cursor: pointer;
}

.budget-range {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  font-size: 0.813rem;
  color: var(--color-muted);
}

.stale {
  opacity: 0.6;
}

.sku {
  white-space: nowrap;
}

/* Eleven columns: let item names wrap so less of the table needs scrolling */
td strong {
  white-space: normal;
}

.warehouse {
  font-size: 0.75rem;
  color: var(--color-muted);
}

tr.partial {
  background: #fffbeb;
}

tr.unfunded {
  background: var(--color-subtle);
}

tr.unfunded td {
  color: var(--color-muted);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 1rem;
}

.order-feedback .error {
  margin: 0;
}

.hint {
  font-size: 0.875rem;
  color: var(--color-muted);
}

.retry-button {
  margin-left: var(--space-3);
}

.success-message {
  background: var(--color-success-soft);
  border: 1px solid #a7f3d0;
  color: var(--color-success-text);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
}

@media (max-width: 639px) {
  .order-button {
    width: 100%;
    min-height: 44px;
  }
}

.success-message a {
  margin-left: var(--space-2);
  color: var(--color-success-text);
  font-weight: 600;
}
</style>
