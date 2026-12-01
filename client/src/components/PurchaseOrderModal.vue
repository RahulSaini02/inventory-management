<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="isOpen && backlogItem" class="modal-overlay" @click="close">
        <div class="modal-container" role="dialog" aria-modal="true" @click.stop>
          <div class="modal-header">
            <h3 class="modal-title">
              {{ t(mode === 'view' ? 'purchaseOrder.viewTitle' : 'purchaseOrder.createTitle') }}
            </h3>
            <button type="button" class="close-button" :aria-label="t('common.close')" @click="close">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M15 5L5 15M5 5L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <div class="item-summary">
              <strong>{{ translateProductName(backlogItem.item_name) }}</strong>
              <span>{{ backlogItem.item_sku }} / {{ backlogItem.order_id }}</span>
              <span>{{ t('purchaseOrder.shortage', { count: shortage }) }}</span>
            </div>

            <div v-if="error" class="form-error" role="alert">{{ error }}</div>

            <template v-if="mode === 'view'">
              <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
              <dl v-else-if="purchaseOrder" class="details-grid">
                <div><dt>{{ t('purchaseOrder.number') }}</dt><dd>{{ purchaseOrder.id }}</dd></div>
                <div><dt>{{ t('purchaseOrder.status') }}</dt><dd>{{ purchaseOrder.status === 'Pending' ? t('purchaseOrder.statusPending') : purchaseOrder.status }}</dd></div>
                <div><dt>{{ t('purchaseOrder.supplier') }}</dt><dd>{{ purchaseOrder.supplier_name }}</dd></div>
                <div><dt>{{ t('purchaseOrder.quantity') }}</dt><dd>{{ purchaseOrder.quantity }}</dd></div>
                <div><dt>{{ t('purchaseOrder.unitCost') }}</dt><dd>{{ formatMoney(purchaseOrder.unit_cost) }}</dd></div>
                <div><dt>{{ t('purchaseOrder.total') }}</dt><dd>{{ formatMoney(purchaseOrder.quantity * purchaseOrder.unit_cost) }}</dd></div>
                <div><dt>{{ t('purchaseOrder.expectedDelivery') }}</dt><dd>{{ formatDate(purchaseOrder.expected_delivery_date) }}</dd></div>
                <div><dt>{{ t('purchaseOrder.created') }}</dt><dd>{{ formatDate(purchaseOrder.created_date) }}</dd></div>
                <div class="full"><dt>{{ t('purchaseOrder.notes') }}</dt><dd>{{ purchaseOrder.notes || '-' }}</dd></div>
              </dl>
            </template>

            <form v-else id="po-form" class="po-form" novalidate @submit.prevent="submit">
              <label class="full">
                {{ t('purchaseOrder.supplier') }}
                <input v-model="form.supplier_name" type="text" maxlength="200" />
              </label>
              <label>
                {{ t('purchaseOrder.quantity') }}
                <input v-model.number="form.quantity" type="number" min="1" step="1" />
              </label>
              <label>
                {{ t('purchaseOrder.unitCostUsd') }}
                <input v-model.number="form.unit_cost" type="number" min="0.01" step="0.01" />
              </label>
              <label class="full">
                {{ t('purchaseOrder.expectedDelivery') }}
                <input v-model="form.expected_delivery_date" type="date" />
              </label>
              <label class="full">
                {{ t('purchaseOrder.notes') }}
                <textarea v-model="form.notes" rows="3" maxlength="1000"></textarea>
              </label>
              <div v-if="formTotal > 0" class="full form-total">
                {{ t('purchaseOrder.total') }}: <strong>{{ formatMoney(formTotal) }}</strong>
              </div>
            </form>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn-secondary" @click="close">{{ t('common.close') }}</button>
            <button
              v-if="mode === 'create'"
              type="submit"
              form="po-form"
              class="btn-primary"
              :disabled="submitting"
            >
              {{ t(submitting ? 'purchaseOrder.submitting' : 'purchaseOrder.submit') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { useRequestGuard } from '../composables/useRequestGuard'
import { formatCurrencyWithDecimals } from '../utils/currency'
import { formatLocalDate } from '../utils/date'

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  backlogItem: { type: Object, default: null },
  mode: { type: String, default: 'create' }
})

const emit = defineEmits(['close', 'po-created', 'po-exists'])

const { t, currentLocale, currentCurrency, translateProductName } = useI18n()

const form = ref({})
const purchaseOrder = ref(null)
const loading = ref(false)
const submitting = ref(false)
const error = ref(null)
const nextRequest = useRequestGuard()
// One token per modal opening, so a late response cannot write into a reopened form
let isCurrentSession = () => false

const shortage = computed(() => {
  if (!props.backlogItem) return 0
  return Math.max(props.backlogItem.quantity_needed - props.backlogItem.quantity_available, 0)
})

const formTotal = computed(() => (Number(form.value.quantity) || 0) * (Number(form.value.unit_cost) || 0))

const formatMoney = (value) => formatCurrencyWithDecimals(value, currentCurrency.value, 2)

const formatDate = (value) => formatLocalDate(value, currentLocale.value === 'ja' ? 'ja-JP' : 'en-US', {
  year: 'numeric',
  month: 'short',
  day: 'numeric'
})

// FastAPI sends `detail` as a string, or as a list of field errors for 422
const describeError = (err) => {
  const detail = err.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map(d => `${d.loc?.[d.loc.length - 1]}: ${d.msg}`).join('; ')
  }
  return detail || err.message
}

const loadPurchaseOrder = async (isCurrent) => {
  loading.value = true
  try {
    const data = await api.getPurchaseOrderByBacklogItem(props.backlogItem.id)
    if (isCurrent()) purchaseOrder.value = data
  } catch (err) {
    if (isCurrent()) error.value = `${t('purchaseOrder.loadFailed')}: ${describeError(err)}`
  } finally {
    if (isCurrent()) loading.value = false
  }
}

// Start fresh each time the modal opens
watch(() => [props.isOpen, props.backlogItem?.id, props.mode], () => {
  isCurrentSession = nextRequest()
  if (!props.isOpen || !props.backlogItem) return

  error.value = null
  purchaseOrder.value = null
  loading.value = false
  submitting.value = false
  form.value = {
    supplier_name: '',
    quantity: shortage.value || 1,
    unit_cost: '',
    expected_delivery_date: '',
    notes: ''
  }
  if (props.mode === 'view') loadPurchaseOrder(isCurrentSession)
}, { immediate: true })

const submit = async () => {
  if (submitting.value) return
  const { supplier_name, quantity, unit_cost, expected_delivery_date, notes } = form.value

  if (!supplier_name.trim() || !Number.isInteger(quantity) || quantity <= 0 ||
      !(unit_cost > 0) || !expected_delivery_date) {
    error.value = t('purchaseOrder.invalid')
    return
  }

  const isCurrent = isCurrentSession
  const backlogItemId = props.backlogItem.id
  submitting.value = true
  error.value = null
  try {
    const created = await api.createPurchaseOrder({
      backlog_item_id: props.backlogItem.id,
      supplier_name: supplier_name.trim(),
      quantity,
      unit_cost,
      expected_delivery_date,
      notes: notes.trim() || null
    })
    // Emitted even if the modal was closed meanwhile: the order now exists
    emit('po-created', created)
  } catch (err) {
    // 409: created elsewhere, so let the parent offer View PO
    if (err.response?.status === 409) emit('po-exists', backlogItemId)
    if (isCurrent()) error.value = `${t('purchaseOrder.createFailed')}: ${describeError(err)}`
  } finally {
    if (isCurrent()) submitting.value = false
  }
}

const close = () => emit('close')
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 1rem;
}

.modal-container {
  background: white;
  border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.15);
  max-width: 560px;
  width: 100%;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.modal-header,
.modal-footer {
  display: flex;
  align-items: center;
  padding: 1.25rem 1.5rem;
}

.modal-header {
  justify-content: space-between;
  border-bottom: 1px solid #e2e8f0;
}

.modal-footer {
  justify-content: flex-end;
  gap: 0.75rem;
  border-top: 1px solid #e2e8f0;
}

.modal-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
}

.close-button {
  background: none;
  border: none;
  color: #64748b;
  cursor: pointer;
  padding: 0.5rem;
  display: flex;
  border-radius: 6px;
}

.close-button:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.modal-body {
  padding: 1.5rem;
  overflow-y: auto;
}

.item-summary {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 0.875rem 1rem;
  margin-bottom: 1rem;
  font-size: 0.875rem;
  color: #64748b;
}

.item-summary strong {
  color: #0f172a;
}

.form-error {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #991b1b;
  border-radius: 8px;
  padding: 0.75rem 1rem;
  margin-bottom: 1rem;
  font-size: 0.875rem;
}

.po-form,
.details-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.full {
  grid-column: 1 / -1;
}

label {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  font-size: 0.813rem;
  font-weight: 600;
  color: #475569;
}

input,
textarea {
  padding: 0.5rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font: inherit;
  font-weight: 400;
  font-size: 0.875rem;
  color: #0f172a;
}

input:focus,
textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-total {
  font-size: 0.875rem;
  color: #475569;
}

dt {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #64748b;
  margin-bottom: 0.25rem;
}

dd {
  font-size: 0.938rem;
  color: #0f172a;
  overflow-wrap: anywhere;
}

.btn-secondary,
.btn-primary {
  padding: 0.625rem 1.25rem;
  border-radius: 8px;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
}

.btn-secondary {
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  color: #334155;
}

.btn-primary {
  background: #3b82f6;
  border: 1px solid #3b82f6;
  color: white;
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
