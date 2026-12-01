export default {
  // Navigation
  nav: {
    overview: 'Overview',
    inventory: 'Inventory',
    orders: 'Orders',
    restocking: 'Restocking',
    finance: 'Finance',
    demandForecast: 'Demand Forecast',
    backlog: 'Backlog',
    reports: 'Reports',
    companyName: 'Catalyst Components',
    subtitle: 'Inventory Management System',
    // Sidebar group headings
    groups: {
      stock: 'Stock',
      fulfilment: 'Fulfilment',
      money: 'Money'
    }
  },

  // Dashboard
  dashboard: {
    title: 'Overview',
    kpi: {
      deliveredOfTotal: 'delivered of {total} orders ({percent})',
      fillRateTarget: 'Static target: {target}% (share of orders not backordered)',
      staticTarget: 'Static target: {target}',
      companyTarget: 'Company-wide target: {target}',
      avgDeliveryTime: 'Avg Delivery Time (Days)',
      basedOnDelivered: 'Based on {count} delivered orders',
      title: 'Key Performance Indicators',
      inventoryTurnover: 'Inventory Turnover Rate',
      ordersFulfilled: 'Orders Fulfilled',
      orderFillRate: 'Order Fill Rate',
      revenue: 'Revenue (Orders)',
      revenueYTD: 'Revenue (Orders) YTD',
      revenueMTD: 'Revenue (Orders) MTD',
      avgProcessingTime: 'Avg Processing Time (Days)',
      goal: 'Goal'
    },
    summary: {
      title: 'Summary'
    },
    orderHealth: {
      title: 'Order Health',
      totalOrders: 'Total Orders',
      revenue: 'Revenue',
      avgOrderValue: 'Avg Order Value',
      onTimeRate: 'On-Time Rate',
      avgFulfillmentDays: 'Avg Fulfillment (Days)',
      total: 'Total'
    },
    ordersByMonth: {
      title: 'Orders by Month'
    },
    inventoryValue: {
      title: 'Inventory Value by Category'
    },
    inventoryShortages: {
      actions: 'Actions',
      filterNote: 'Time period and order status do not apply to shortages',
      title: 'Inventory Shortages',
      noShortages: 'No inventory shortages - all orders can be fulfilled!',
      noData: 'No inventory data for selected filters',
      orderId: 'Order ID',
      sku: 'SKU',
      itemName: 'Item Name',
      quantityNeeded: 'Quantity Needed',
      quantityAvailable: 'Quantity Available',
      shortage: 'Shortage',
      daysDelayed: 'Days Delayed',
      priority: 'Priority',
      unitsShort: 'units short',
      days: 'days'
    },
    topProducts: {
      title: 'Top Products by Revenue',
      sku: 'SKU',
      product: 'Product',
      category: 'Category',
      warehouse: 'Warehouse',
      stockStatus: 'Stock Status',
      revenue: 'Revenue',
      unitsOrdered: 'Units Ordered',
      firstOrder: 'First Order',
      inStock: 'In Stock',
      lowStock: 'Low Stock'
    }
  },

  // Inventory
  inventory: {
    title: 'Inventory',
    description: 'Track and manage all inventory items',
    stockLevels: 'Stock Levels',
    skus: 'SKUs',
    searchPlaceholder: 'Search by item name...',
    clearSearch: 'Clear search',
    totalItems: 'Total Items',
    totalValue: 'Total Value',
    lowStockItems: 'Low Stock Items',
    warehouses: 'Warehouses',
    table: {
      sku: 'SKU',
      itemName: 'Item Name',
      name: 'Name',
      category: 'Category',
      warehouse: 'Warehouse',
      quantity: 'Quantity',
      quantityOnHand: 'Quantity on Hand',
      reorderPoint: 'Reorder Point',
      unitCost: 'Unit Cost',
      unitPrice: 'Unit Price',
      totalValue: 'Total Value',
      location: 'Location',
      status: 'Status'
    }
  },

  // Orders
  orders: {
    title: 'Orders',
    description: 'View and manage customer orders',
    allOrders: 'All Orders',
    totalOrders: 'Total Orders',
    totalRevenue: 'Total Revenue',
    avgOrderValue: 'Avg Order Value',
    onTimeDelivery: 'On-Time Delivery',
    itemsCount: '{count} items',
    quantity: 'Qty',
    table: {
      orderNumber: 'Order Number',
      orderId: 'Order ID',
      orderDate: 'Order Date',
      date: 'Date',
      customer: 'Customer',
      category: 'Category',
      warehouse: 'Warehouse',
      items: 'Items',
      value: 'Value',
      totalValue: 'Total Value',
      status: 'Status',
      expectedDelivery: 'Expected Delivery',
      actualDelivery: 'Actual Delivery'
    },
    submitted: {
      title: 'Submitted Orders',
      note: 'Restocking orders. Global filters do not apply to this section.',
      empty: 'No restocking orders have been submitted yet.',
      loadFailed: 'Could not load submitted orders',
      submittedDate: 'Submitted',
      leadTime: 'Lead Time',
      days: '{count} days'
    }
  },

  // Restocking
  restocking: {
    title: 'Restocking',
    description: 'Spend a budget on the most urgent forecast shortfalls',
    budget: 'Budget',
    fullCoverage: 'Full coverage: {amount}',
    orderCost: 'Order Cost',
    remaining: 'Remaining',
    itemsToOrder: 'Items to Order',
    recommendations: 'Recommendations',
    empty: 'No shortfalls for the selected location and category.',
    unfunded: 'Unfunded',
    partial: 'Partial',
    placeOrder: 'Place Order',
    placing: 'Placing order...',
    success: 'Order {orderNumber} was placed.',
    viewOrders: 'View in Orders',
    loadFailed: 'Could not load recommendations',
    submitFailed: 'Could not place the order. Please try again.',
    nothingAffordable: 'Nothing can be ordered within this budget.',
    retry: 'Retry',
    table: {
      item: 'Item',
      sku: 'SKU',
      trend: 'Trend',
      onHand: 'On Hand',
      reorderPoint: 'Reorder Point',
      forecast: 'Forecast',
      shortfall: 'Shortfall',
      orderQty: 'Order Qty',
      unitCost: 'Unit Cost',
      lineCost: 'Line Cost',
      leadTime: 'Lead Time'
    }
  },

  // Finance/Spending
  finance: {
    companyWide: 'Company-wide',
    profitUnavailable: 'Not shown: revenue is filtered but costs are company-wide',
    revenueFilteredNote: 'Location, category and order status filter revenue only. Costs are company-wide.',
    title: 'Finance Dashboard',
    description: 'Track revenue, costs, and financial performance',
    totalRevenue: 'Total Revenue',
    totalCosts: 'Total Costs',
    netProfit: 'Net Profit',
    avgOrderValue: 'Avg Order Value',
    fromOrders: 'From {count} orders',
    costBreakdown: 'Procurement + Operational + Labor + Overhead',
    margin: 'margin',
    perOrderRevenue: 'Per order revenue',
    revenueVsCosts: {
      title: 'Monthly Revenue vs Costs',
      revenue: 'Revenue',
      costs: 'Total Costs'
    },
    monthlyCostFlow: {
      title: 'Monthly Cost Flow',
      procurement: 'Procurement',
      operational: 'Operational',
      labor: 'Labor',
      overhead: 'Overhead'
    },
    categorySpending: {
      scope: 'Full year, company-wide',
      title: 'Spending by Category',
      ofTotal: 'of total'
    },
    transactions: {
      scope: 'Filtered by period and location',
      empty: 'No transactions for the selected period and location. Recorded transactions are from September 2025.',
      details: 'Transaction Details',
      title: 'Recent Transactions',
      id: 'ID',
      description: 'Description',
      vendor: 'Vendor',
      date: 'Date',
      amount: 'Amount'
    }
  },

  // Demand Forecast
  demand: {
    title: 'Demand Forecast',
    description: 'Analyze demand trends and forecasts',
    increasingDemand: 'Increasing Demand',
    stableDemand: 'Stable Demand',
    decreasingDemand: 'Decreasing Demand',
    itemsCount: '{count} items',
    more: 'more...',
    demandForecasts: 'Demand Forecasts',
    table: {
      sku: 'SKU',
      itemName: 'Item Name',
      currentDemand: 'Current Demand',
      forecastedDemand: 'Forecasted Demand',
      change: 'Change',
      trend: 'Trend',
      period: 'Period'
    }
  },

  // Filters
  filters: {
    reset: 'Reset all filters',
    notApplicable: 'This filter does not apply to this page',
    timePeriod: 'Time Period',
    location: 'Location',
    category: 'Category',
    orderStatus: 'Order Status',
    all: 'All',
    allMonths: 'All Months'
  },

  // Statuses
  status: {
    delivered: 'Delivered',
    shipped: 'Shipped',
    processing: 'Processing',
    backordered: 'Backordered',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    adequate: 'Adequate'
  },

  // Trends
  trends: {
    increasing: 'increasing',
    stable: 'stable',
    decreasing: 'decreasing'
  },

  // Priority
  priority: {
    high: 'High',
    medium: 'Medium',
    low: 'Low'
  },

  // Categories
  categories: {
    circuitBoards: 'Circuit Boards',
    sensors: 'Sensors',
    actuators: 'Actuators',
    controllers: 'Controllers',
    powerSupplies: 'Power Supplies'
  },

  // Spending Categories
  spendingCategories: {
    rawMaterials: 'Raw Materials',
    components: 'Components',
    equipment: 'Equipment',
    consumables: 'Consumables'
  },

  // Warehouses
  warehouses: {
    sanFrancisco: 'San Francisco',
    london: 'London',
    tokyo: 'Tokyo'
  },

  // Months
  months: {
    jan: 'Jan',
    feb: 'Feb',
    mar: 'Mar',
    apr: 'Apr',
    may: 'May',
    jun: 'Jun',
    jul: 'Jul',
    aug: 'Aug',
    sep: 'Sep',
    oct: 'Oct',
    nov: 'Nov',
    dec: 'Dec',
    january: 'January',
    february: 'February',
    march: 'March',
    april: 'April',
    june: 'June',
    july: 'July',
    august: 'August',
    september: 'September',
    october: 'October',
    november: 'November',
    december: 'December'
  },

  // Profile Menu
  profile: {
    profileDetails: 'Profile Details',
    myTasks: 'My Tasks',
    logout: 'Logout'
  },

  // Profile Details Modal
  profileDetails: {
    title: 'Profile Details',
    email: 'Email',
    department: 'Department',
    location: 'Location',
    phone: 'Phone',
    joinDate: 'Join Date',
    employeeId: 'Employee ID',
    close: 'Close'
  },

  // Tasks Modal
  tasks: {
    deleteTask: 'Delete task',
    saveFailed: 'Could not save the task. Please try again.',
    updateFailed: 'Could not update the task. Please try again.',
    deleteFailed: 'Could not delete the task. Please try again.',
    title: 'My Tasks',
    taskTitle: 'Task Title',
    taskTitlePlaceholder: 'Enter task title...',
    priority: 'Priority',
    dueDate: 'Due Date',
    addTask: 'Add Task',
    noTasks: 'No tasks yet. Add your first task above!'
  },

  // Language
  language: {
    english: 'English',
    japanese: 'Japanese',
    selectLanguage: 'Select Language'
  },

  purchaseOrder: {
    create: 'Create PO',
    view: 'View PO',
    createTitle: 'Create Purchase Order',
    statusPending: 'Pending',
    viewTitle: 'Purchase Order',
    shortage: 'Shortage: {count} units',
    number: 'PO Number',
    status: 'Status',
    supplier: 'Supplier Name',
    quantity: 'Quantity',
    unitCost: 'Unit Cost',
    unitCostUsd: 'Unit Cost (USD)',
    total: 'Total',
    expectedDelivery: 'Expected Delivery Date',
    created: 'Created',
    notes: 'Notes',
    submit: 'Create Order',
    submitting: 'Creating...',
    invalid: 'Enter a supplier, a whole quantity above 0, a unit cost above 0 and a delivery date.',
    createFailed: 'Could not create the purchase order',
    loadFailed: 'Could not load the purchase order'
  },

  backlog: {
    title: 'Backlog Management',
    description: 'Track and resolve inventory shortages',
    highPriority: 'High Priority',
    mediumPriority: 'Medium Priority',
    lowPriority: 'Low Priority',
    totalItems: 'Total Backlog Items',
    items: 'Backlog Items'
  },

  reports: {
    title: 'Performance Reports',
    description: 'View quarterly performance metrics and monthly trends',
    quarterly: 'Quarterly Performance',
    quarter: 'Quarter',
    totalOrders: 'Total Orders',
    totalRevenue: 'Total Revenue',
    avgOrderValue: 'Avg Order Value',
    fulfillmentRate: 'Fulfillment Rate',
    monthlyTrend: 'Monthly Revenue Trend',
    monthOverMonth: 'Month-over-Month Analysis',
    month: 'Month',
    orders: 'Orders',
    revenue: 'Revenue',
    change: 'Change',
    growthRate: 'Growth Rate',
    avgMonthlyRevenue: 'Avg Monthly Revenue',
    bestQuarter: 'Best Performing Quarter'
  },

  // Row labels in chart tooltips
  chartTooltip: {
    amount: 'Amount',
    value: 'Value',
    orders: 'Orders',
    shareOfTotal: 'Share of total'
  },

  // Phone and narrow-screen table controls
  responsiveTable: {
    showMore: 'More details',
    showLess: 'Fewer details',
    viewDetails: 'View details',
    scrollHint: 'Scroll sideways to see more columns.'
  },

  // Common
  common: {
    notAvailable: 'N/A',
    loading: 'Loading...',
    error: 'Error',
    noData: 'No data available',
    viewDetails: 'View Details',
    close: 'Close',
    save: 'Save',
    cancel: 'Cancel',
    search: 'Search',
    filter: 'Filter',
    export: 'Export',
    items: 'items'
  }
}
