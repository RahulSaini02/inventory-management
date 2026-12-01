<template>
  <aside class="sidebar">
    <div class="brand" :title="t('nav.companyName')">
      <!-- Stands in for the company name when the sidebar is an icon rail -->
      <svg class="brand-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" />
        <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
      </svg>
      <div class="brand-text">
        <h1>{{ t('nav.companyName') }}</h1>
        <span>{{ t('nav.subtitle') }}</span>
      </div>
    </div>

    <!-- Only this list scrolls, so the footer menus are never clipped by an overflow container -->
    <nav class="sidebar-nav">
      <div v-for="group in NAV_GROUPS" :key="group.id" class="nav-group">
        <div v-if="group.heading" :id="`nav-group-${group.id}`" class="nav-heading">
          {{ t(group.heading) }}
        </div>
        <ul :aria-labelledby="group.heading ? `nav-group-${group.id}` : undefined">
          <li v-for="link in group.links" :key="link.to">
            <router-link :to="link.to" class="nav-link" :title="t(link.label)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path :d="link.icon" />
              </svg>
              <span class="nav-label">{{ t(link.label) }}</span>
            </router-link>
          </li>
        </ul>
      </div>
    </nav>

    <div class="sidebar-footer">
      <LanguageSwitcher />
      <ProfileMenu
        @show-profile-details="emit('show-profile-details')"
        @show-tasks="emit('show-tasks')"
      />
    </div>
  </aside>
</template>

<script setup>
import { useI18n } from '../composables/useI18n'
import LanguageSwitcher from './LanguageSwitcher.vue'
import ProfileMenu from './ProfileMenu.vue'

const emit = defineEmits(['show-profile-details', 'show-tasks'])
const { t } = useI18n()

// Links are grouped by the job they serve; `icon` is a 24x24 stroke path
const NAV_GROUPS = [
  {
    id: 'overview',
    links: [
      { to: '/', label: 'nav.overview', icon: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z' }
    ]
  },
  {
    id: 'stock',
    heading: 'nav.groups.stock',
    links: [
      { to: '/inventory', label: 'nav.inventory', icon: 'M3 8l9-5 9 5v8l-9 5-9-5V8zM3 8l9 5 9-5M12 13v8' },
      { to: '/demand', label: 'nav.demandForecast', icon: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
      { to: '/restocking', label: 'nav.restocking', icon: 'M20 11a8 8 0 0 0-14.9-3M4 4v4h4M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4' }
    ]
  },
  {
    id: 'fulfilment',
    heading: 'nav.groups.fulfilment',
    links: [
      { to: '/orders', label: 'nav.orders', icon: 'M9 4H6a1 1 0 0 0-1 1v15a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1h-3M9 3h6v3H9zM9 11h6M9 15h6' },
      { to: '/backlog', label: 'nav.backlog', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2' }
    ]
  },
  {
    id: 'money',
    heading: 'nav.groups.money',
    links: [
      { to: '/spending', label: 'nav.finance', icon: 'M3 6h18v12H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.5 12h.01M17.5 12h.01' },
      { to: '/reports', label: 'nav.reports', icon: 'M4 20h16M7 20v-7M12 20V5M17 20v-10' }
    ]
  }
]
</script>

<style scoped>
.sidebar {
  position: sticky;
  top: 0;
  align-self: start;
  /* Above the sticky filter bar (90) so the footer menus can overlap the content column */
  z-index: 100;
  display: flex;
  flex-direction: column;
  height: 100vh;
  min-width: 0;
  background: var(--color-surface);
  border-right: 1px solid var(--color-border);
}

.brand {
  display: flex;
  align-items: center;
  padding: var(--space-5) var(--space-4) var(--space-4);
}

.brand-mark {
  display: none;
  width: 28px;
  height: 28px;
  color: var(--color-accent);
}

.brand h1 {
  font-size: var(--text-md);
  font-weight: 700;
  line-height: 1.3;
  letter-spacing: -0.01em;
}

.brand span {
  display: block;
  margin-top: 2px;
  font-size: var(--text-xs);
  color: var(--color-muted);
}

.sidebar-nav {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: var(--space-1) var(--space-3);
}

.nav-group + .nav-group {
  margin-top: var(--space-4);
}

.nav-heading {
  padding: 0 var(--space-3) var(--space-1);
  font-size: var(--text-xs);
  font-weight: 500;
  color: var(--color-muted);
}

ul {
  list-style: none;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: var(--control-height);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  font-weight: 500;
  text-decoration: none;
}

.nav-link:hover {
  background: var(--color-subtle);
  color: var(--color-text);
}

/* Inset ring: the scrolling list would otherwise crop an outer one */
.nav-link:focus-visible {
  outline-offset: -2px;
}

/* router-link adds this class, and aria-current="page", on the current route */
.nav-link.router-link-exact-active {
  background: var(--color-accent-soft);
  color: var(--color-accent);
  font-weight: 600;
}

.nav-link svg {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.sidebar-footer {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3);
  border-top: 1px solid var(--color-border);
}

/* Icon rail */
@media (max-width: 1100px) {
  .brand {
    justify-content: center;
    padding: var(--space-4) 0 var(--space-3);
  }

  .brand-mark {
    display: block;
  }

  /* Hidden from sight but still announced by screen readers */
  .brand-text,
  .nav-label,
  .nav-heading {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* position: contains the visually-hidden absolute labels within the scrolling list */
  .sidebar-nav {
    position: relative;
    padding: var(--space-1) var(--space-2);
  }

  /* A rule replaces the hidden heading as the group boundary */
  .nav-group + .nav-group {
    margin-top: var(--space-2);
    padding-top: var(--space-2);
    border-top: 1px solid var(--color-border);
  }

  .nav-link {
    justify-content: center;
    padding: var(--space-2);
  }

  .sidebar-footer {
    padding: var(--space-3) var(--space-2);
  }
}
</style>
