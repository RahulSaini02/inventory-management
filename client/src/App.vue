<template>
  <div class="app">
    <AppSidebar
      @show-profile-details="showProfileDetails = true"
      @show-tasks="showTasks = true"
    />
    <!-- Content column: the filter toolbar and the page scroll together beside the sidebar -->
    <div class="app-content">
      <FilterBar />
      <main class="main-content">
        <router-view />
      </main>
    </div>

    <ProfileDetailsModal
      :is-open="showProfileDetails"
      @close="showProfileDetails = false"
    />

    <TasksModal
      :is-open="showTasks"
      @close="showTasks = false"
    />
  </div>
</template>

<script>
import { onMounted, ref, watch } from 'vue'
import { useI18n } from './composables/useI18n'
import { useTasks } from './composables/useTasks'
import FilterBar from './components/FilterBar.vue'
import AppSidebar from './components/AppSidebar.vue'
import ProfileDetailsModal from './components/ProfileDetailsModal.vue'
import TasksModal from './components/TasksModal.vue'

export default {
  name: 'App',
  components: {
    AppSidebar,
    FilterBar,
    ProfileDetailsModal,
    TasksModal
  },
  setup() {
    const { t } = useI18n()
    const { loadTasks } = useTasks()
    const showProfileDetails = ref(false)
    const showTasks = ref(false)

    onMounted(loadTasks)
    // Retry on open, in case the backend was unavailable at page load
    watch(showTasks, open => { if (open) loadTasks() })

    return {
      t,
      showProfileDetails,
      showTasks
    }
  }
}
</script>

<style>
/* Design tokens: every shared color, space, radius and shadow comes from here */
:root {
  /* 4px spacing scale */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.5rem;
  --space-6: 2rem;

  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-md: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.5rem;
  --text-2xl: 1.75rem;

  --color-bg: #f8fafc;
  --color-surface: #ffffff;
  --color-subtle: #f1f5f9;
  --color-border: #e2e8f0;
  --color-border-strong: #cbd5e1;
  --color-text: #0f172a;
  --color-text-secondary: #334155;
  --color-muted: #64748b;
  --color-faint: #94a3b8;

  /* The single accent */
  --color-accent: #2563eb;
  --color-accent-hover: #1d4ed8;
  --color-accent-soft: #eff6ff;

  /* Status only: always paired with text */
  --color-success: #047857;
  --color-success-fill: #10b981;
  --color-success-soft: #d1fae5;
  --color-success-text: #065f46;
  --color-warning: #b45309;
  --color-warning-fill: #f59e0b;
  --color-warning-soft: #fef3c7;
  --color-warning-text: #92400e;
  --color-danger: #dc2626;
  --color-danger-fill: #ef4444;
  --color-danger-soft: #fee2e2;
  --color-danger-text: #991b1b;
  --color-info-soft: #dbeafe;
  --color-info-text: #1e40af;

  /* Chart series that are not statuses: one blue ramp ending in neutral */
  --chart-1: #1e3a8a;
  --chart-2: #2563eb;
  --chart-3: #93c5fd;
  --chart-4: #cbd5e1;

  --radius-sm: 6px;
  --radius-md: 10px;
  --shadow-sm: 0 1px 2px rgba(15, 23, 42, 0.05);
  --shadow-md: 0 8px 24px rgba(15, 23, 42, 0.12);

  --control-height: 36px;
  --sidebar-width: 240px;
  --sidebar-width-collapsed: 68px;
  --content-max-width: 1440px;

  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Hiragino Sans', 'Yu Gothic UI', Meiryo, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: var(--font-sans);
  background: var(--color-bg);
  color: var(--color-text);
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Shell */
.app {
  display: grid;
  /* minmax(0, 1fr) stops wide tables from stretching the page sideways */
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  min-height: 100vh;
}

.app-content {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.main-content {
  flex: 1;
  width: 100%;
  /* Left-aligned so content keeps a fixed relationship to the sidebar on wide screens */
  max-width: var(--content-max-width);
  padding: var(--space-5) var(--space-5) var(--space-6);
}

/* Below this width the sidebar becomes an icon rail (see AppSidebar.vue) */
@media (max-width: 1100px) {
  .app {
    grid-template-columns: var(--sidebar-width-collapsed) minmax(0, 1fr);
  }
}

/* Page header */
.page-header {
  margin-bottom: var(--space-5);
}

.page-header h2 {
  font-size: var(--text-xl);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.page-header p {
  margin-top: var(--space-1);
  color: var(--color-muted);
  font-size: var(--text-sm);
}

/* Stat cards: always four across, then two by two, so a fourth card is never orphaned */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}

@media (max-width: 860px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.stat-card {
  /* Lets the value size itself to the card, so long amounts stay on one line */
  container-type: inline-size;
  min-width: 0;
  background: var(--color-surface);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
}

.stat-label {
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 500;
  margin-bottom: var(--space-2);
}

.stat-value {
  font-size: var(--text-2xl);
  font-size: clamp(1.125rem, 11cqi, 1.75rem);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.stat-meta {
  margin-top: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-muted);
}

.stat-card.warning .stat-value { color: var(--color-warning); }
.stat-card.success .stat-value { color: var(--color-success); }
.stat-card.danger .stat-value { color: var(--color-danger); }
.stat-card.info .stat-value { color: var(--color-accent); }

/* Cards */
.card {
  min-width: 0;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  padding: var(--space-5);
  margin-bottom: var(--space-5);
}

.card-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  margin-bottom: var(--space-4);
}

.card-title {
  font-size: var(--text-md);
  font-weight: 600;
  color: var(--color-text);
}

.card-note {
  font-size: var(--text-xs);
  color: var(--color-muted);
}

/* Tables: wide ones scroll inside their card */
.table-container {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-variant-numeric: tabular-nums;
}

th {
  text-align: left;
  vertical-align: bottom;
  padding: var(--space-2) var(--space-3);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--color-muted);
  border-bottom: 1px solid var(--color-border);
}

td {
  padding: 0.625rem var(--space-3);
  border-bottom: 1px solid var(--color-subtle);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

/* Emphasised cells are identifiers and totals, which must not break mid-value */
td strong {
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
}

tbody tr:last-child td {
  border-bottom: none;
}

tbody tr:hover {
  background: var(--color-bg);
}

tr.clickable-row {
  cursor: pointer;
}

tr.clickable-row:hover {
  background: var(--color-accent-soft);
}

/* Tighter cells beside the icon rail, so more columns fit before a card has to scroll */
@media (max-width: 1100px) {
  th,
  td {
    padding-inline: var(--space-2);
  }
}

/* Numeric columns line up on the right */
th.num,
td.num {
  text-align: right;
}

/* Read by screen readers, not shown. The parent should be positioned if it scrolls */
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* Phones: the icon rail still takes 68px, so give the content back some padding */
@media (max-width: 639px) {
  .main-content {
    padding: var(--space-4) var(--space-3) var(--space-5);
  }

  .card {
    padding: var(--space-3);
  }
}

/* Badges */
.badge {
  display: inline-block;
  padding: 0.125rem var(--space-2);
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.5;
  white-space: nowrap;
}

/* Some values arrive lower-case from the data; this gives sentence case without touching them */
.badge::first-letter {
  text-transform: uppercase;
}

.badge.success,
.badge.increasing {
  background: var(--color-success-soft);
  color: var(--color-success-text);
}

.badge.warning,
.badge.medium {
  background: var(--color-warning-soft);
  color: var(--color-warning-text);
}

.badge.danger,
.badge.decreasing,
.badge.high {
  background: var(--color-danger-soft);
  color: var(--color-danger-text);
}

.badge.info,
.badge.stable,
.badge.low {
  background: var(--color-info-soft);
  color: var(--color-info-text);
}

/* Form controls. :where() keeps specificity at zero so a component can adjust spacing */
:where(input:not([type='checkbox'], [type='radio'], [type='range']), select, textarea) {
  min-height: var(--control-height);
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background-color: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: var(--text-sm);
}

:where(textarea) {
  padding-block: var(--space-2);
}

:where(input, select, textarea)::placeholder {
  color: var(--color-faint);
}

:where(input[type='checkbox'], input[type='range']) {
  accent-color: var(--color-accent);
}

:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* Buttons */
.btn,
.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--control-height);
  padding: 0 var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-sm);
  font-family: inherit;
  font-size: var(--text-sm);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.btn-primary {
  background: var(--color-accent);
  border-color: var(--color-accent);
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--color-accent-hover);
  border-color: var(--color-accent-hover);
}

.btn-secondary {
  background: var(--color-surface);
  border-color: var(--color-border-strong);
  color: var(--color-text-secondary);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--color-subtle);
}

.btn:disabled,
.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-sm {
  min-height: 28px;
  padding: 0 var(--space-3);
  font-size: var(--text-xs);
}

/* Modals (components set only their own max-width and body content) */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background: rgba(15, 23, 42, 0.45);
}

.modal-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 700px;
  max-height: 90vh;
  overflow: hidden;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

.modal-title {
  font-size: var(--text-lg);
  font-weight: 600;
}

.close-button {
  display: flex;
  padding: var(--space-2);
  background: none;
  border: none;
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  cursor: pointer;
}

.close-button:hover {
  background: var(--color-subtle);
  color: var(--color-text);
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-5);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  border-top: 1px solid var(--color-border);
}

/* Label and value pairs inside detail modals */
.modal-body .info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--space-5);
}

.modal-body .info-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.modal-body .info-label {
  font-size: var(--text-xs);
  font-weight: 500;
  color: var(--color-muted);
}

.modal-body .info-value {
  font-size: var(--text-sm);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-container,
.modal-leave-active .modal-container {
  transition: transform 0.2s ease;
}

.modal-enter-from .modal-container,
.modal-leave-to .modal-container {
  transform: scale(0.97);
}

/* Loading, empty and error states */
.loading,
.empty-state {
  text-align: center;
  padding: var(--space-6) var(--space-4);
  color: var(--color-muted);
  font-size: var(--text-sm);
}

/* Page-level loading gets its own surface; inside a card or modal it already has one */
.main-content .loading {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.main-content .card .loading {
  background: none;
  border: none;
}

.error {
  margin: 0 0 var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--color-danger-soft);
  border: 1px solid #fecaca;
  border-radius: var(--radius-sm);
  color: var(--color-danger-text);
  font-size: var(--text-sm);
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
</style>
