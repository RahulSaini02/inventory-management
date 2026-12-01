<script setup>
/*
 * Phone rendering of a record table: one card per row. Views swap it in for their
 * <table> with useIsPhone(), so labels come from native <dt>/<dd> pairs instead of
 * restyled table cells (which would lose their table semantics).
 *
 * records: [{
 *   key,                              unique row id
 *   title: { label, value },          identifying field
 *   badges: [{ label, text, class }], status shown beside the title
 *   fields: [field],                  always visible
 *   more: [field],                    behind the expand button
 *   tone,                             optional extra class on the card
 *   source                            the row object, handed back to slots and events
 * }]
 * field: { key, label, value, color? }
 *
 * Slots: `actions` (row buttons), `details` (extra content in the expanded area).
 * Both receive { record }.
 */
import { ref, useId, useSlots } from 'vue'
import { useI18n } from '../composables/useI18n'

defineProps({
  records: { type: Array, required: true },
  label: { type: String, required: true },
  // Adds a "View details" button that emits `open`, replacing the table's row click
  openable: { type: Boolean, default: false }
})
const emit = defineEmits(['open'])

const { t } = useI18n()
const slots = useSlots()
const uid = useId()
const expanded = ref(new Set())

const toggle = (key) => {
  if (!expanded.value.delete(key)) expanded.value.add(key)
}
const hasMore = (record) => Boolean(record.more?.length || slots.details)
</script>

<template>
  <p v-if="records.length === 0" class="empty-state">{{ t('common.noData') }}</p>
  <!-- role="list": Safari drops list semantics when list-style is none -->
  <ul v-else class="record-list" role="list" :aria-label="label">
    <li v-for="record in records" :key="record.key" class="record-card" :class="record.tone">
      <div class="record-head">
        <h4 :id="`${uid}-title-${record.key}`" class="record-title">
          <span class="visually-hidden">{{ record.title.label }}: </span>{{ record.title.value }}
        </h4>
        <dl v-if="record.badges?.length" class="record-badges">
          <div v-for="badge in record.badges" :key="badge.label">
            <dt class="visually-hidden">{{ badge.label }}</dt>
            <dd><span :class="['badge', badge.class]">{{ badge.text }}</span></dd>
          </div>
        </dl>
      </div>

      <dl class="record-fields">
        <div v-for="field in record.fields" :key="field.key" class="record-field">
          <dt>{{ field.label }}</dt>
          <dd :style="{ color: field.color }">{{ field.value }}</dd>
        </div>
      </dl>

      <div v-if="hasMore(record)" v-show="expanded.has(record.key)" :id="`${uid}-more-${record.key}`">
        <dl v-if="record.more?.length" class="record-fields record-more">
          <div v-for="field in record.more" :key="field.key" class="record-field">
            <dt>{{ field.label }}</dt>
            <dd :style="{ color: field.color }">{{ field.value }}</dd>
          </div>
        </dl>
        <slot name="details" :record="record" />
      </div>

      <div v-if="hasMore(record) || openable || slots.actions" class="record-actions">
        <button
          v-if="hasMore(record)"
          type="button"
          class="btn btn-secondary"
          :aria-expanded="expanded.has(record.key)"
          :aria-controls="`${uid}-more-${record.key}`"
          :aria-describedby="`${uid}-title-${record.key}`"
          @click="toggle(record.key)"
        >
          {{ t(expanded.has(record.key) ? 'responsiveTable.showLess' : 'responsiveTable.showMore') }}
        </button>
        <button
          v-if="openable"
          type="button"
          class="btn btn-secondary"
          :aria-describedby="`${uid}-title-${record.key}`"
          @click="emit('open', record.source)"
        >
          {{ t('responsiveTable.viewDetails') }}
        </button>
        <slot name="actions" :record="record" />
      </div>
    </li>
  </ul>
</template>

<style scoped>
.record-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  list-style: none;
}

/* position: relative keeps the visually-hidden labels inside their card */
.record-card {
  position: relative;
  min-width: 0;
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  overflow-wrap: anywhere;
}

.record-card.partial {
  background: #fffbeb;
}

.record-card.unfunded {
  background: var(--color-subtle);
}

.record-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.record-title {
  min-width: 0;
  font-size: var(--text-sm);
  font-weight: 600;
}

.record-badges {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

/* Two columns where a card is wide enough, otherwise one */
.record-fields {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  gap: var(--space-2) var(--space-3);
  font-variant-numeric: tabular-nums;
}

.record-more {
  margin-top: var(--space-2);
  padding-top: var(--space-2);
  border-top: 1px solid var(--color-border);
}

.record-field dt {
  font-size: var(--text-xs);
  color: var(--color-muted);
}

.record-field dd {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--color-text-secondary);
}

.record-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

/* Touch targets: at least 44px, including buttons passed in by the view */
.record-actions .btn,
.record-actions :slotted(button) {
  flex: 1 1 6rem;
  min-height: 44px;
  padding-inline: var(--space-2);
  white-space: normal;
}
</style>
