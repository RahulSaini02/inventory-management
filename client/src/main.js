import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import App from './App.vue'
import Dashboard from './views/Dashboard.vue'
import Inventory from './views/Inventory.vue'
import Orders from './views/Orders.vue'
import Demand from './views/Demand.vue'
import Spending from './views/Spending.vue'
import Reports from './views/Reports.vue'
import Backlog from './views/Backlog.vue'
import Restocking from './views/Restocking.vue'

// meta.filters lists the global filters a view can apply; FilterBar disables the rest
const ALL_FILTERS = ['period', 'location', 'category', 'status']
const STOCK_FILTERS = ['location', 'category']

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Dashboard, meta: { filters: ALL_FILTERS } },
    { path: '/inventory', component: Inventory, meta: { filters: STOCK_FILTERS } },
    { path: '/orders', component: Orders, meta: { filters: ALL_FILTERS } },
    { path: '/restocking', component: Restocking, meta: { filters: STOCK_FILTERS } },
    { path: '/demand', component: Demand, meta: { filters: STOCK_FILTERS } },
    { path: '/backlog', component: Backlog, meta: { filters: STOCK_FILTERS } },
    { path: '/spending', component: Spending, meta: { filters: ALL_FILTERS } },
    { path: '/reports', component: Reports, meta: { filters: ALL_FILTERS } },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

const app = createApp(App)
app.use(router)
app.mount('#app')
