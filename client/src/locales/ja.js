export default {
  // Navigation
  nav: {
    overview: '概要',
    inventory: '在庫',
    orders: '注文',
    restocking: '補充',
    finance: '財務',
    demandForecast: '需要予測',
    backlog: '受注残',
    reports: 'レポート',
    companyName: '触媒コンポーネンツ',
    subtitle: '在庫管理システム',
    // Sidebar group headings
    groups: {
      stock: '在庫管理',
      fulfilment: '受注・出荷',
      money: '収支'
    }
  },

  // Dashboard
  dashboard: {
    title: '概要',
    kpi: {
      deliveredOfTotal: '{total}件中の配達済み ({percent})',
      fillRateTarget: '固定目標: {target}%（バックオーダー以外の注文の割合）',
      staticTarget: '固定目標: {target}',
      companyTarget: '全社目標: {target}',
      avgDeliveryTime: '平均配達日数',
      basedOnDelivered: '配達済み{count}件に基づく',
      title: '主要業績評価指標',
      inventoryTurnover: '在庫回転率',
      ordersFulfilled: '注文履行数',
      orderFillRate: '注文充足率',
      revenue: '収益（注文）',
      revenueYTD: '収益（注文）年初来',
      revenueMTD: '収益（注文）月初来',
      avgProcessingTime: '平均処理時間（日）',
      goal: '目標'
    },
    summary: {
      title: '概要'
    },
    orderHealth: {
      title: '注文状況',
      totalOrders: '総注文数',
      revenue: '収益',
      avgOrderValue: '平均注文額',
      onTimeRate: '定時配達率',
      avgFulfillmentDays: '平均履行日数',
      total: '合計'
    },
    ordersByMonth: {
      title: '月別注文数'
    },
    inventoryValue: {
      title: 'カテゴリ別在庫価値'
    },
    inventoryShortages: {
      actions: '操作',
      filterNote: '期間と注文ステータスは在庫不足に適用されません',
      title: '在庫不足',
      noShortages: '在庫不足なし - すべての注文を履行できます！',
      noData: '選択したフィルターのデータがありません',
      orderId: '注文ID',
      sku: 'SKU',
      itemName: '品目名',
      quantityNeeded: '必要数量',
      quantityAvailable: '在庫数量',
      shortage: '不足',
      daysDelayed: '遅延日数',
      priority: '優先度',
      unitsShort: '単位不足',
      days: '日'
    },
    topProducts: {
      title: '収益別トップ製品',
      sku: 'SKU',
      product: '製品',
      category: 'カテゴリ',
      warehouse: '倉庫',
      stockStatus: '在庫状況',
      revenue: '収益',
      unitsOrdered: '注文数量',
      firstOrder: '初回注文',
      inStock: '在庫あり',
      lowStock: '在庫僅少'
    }
  },

  // Inventory
  inventory: {
    title: '在庫',
    description: 'すべての在庫品目の追跡と管理',
    stockLevels: '在庫レベル',
    skus: 'SKU',
    searchPlaceholder: '品目名で検索...',
    clearSearch: '検索をクリア',
    totalItems: '総品目数',
    totalValue: '総価値',
    lowStockItems: '在庫僅少品目',
    warehouses: '倉庫',
    table: {
      sku: 'SKU',
      itemName: '品目名',
      name: '名前',
      category: 'カテゴリ',
      warehouse: '倉庫',
      quantity: '数量',
      quantityOnHand: '手持在庫数',
      reorderPoint: '再注文点',
      unitCost: '単価',
      unitPrice: '単価',
      totalValue: '総価値',
      location: '場所',
      status: 'ステータス'
    }
  },

  // Orders
  orders: {
    title: '注文',
    description: '顧客注文の表示と管理',
    allOrders: 'すべての注文',
    totalOrders: '総注文数',
    totalRevenue: '総収益',
    avgOrderValue: '平均注文額',
    onTimeDelivery: '定時配達',
    itemsCount: '{count}件',
    quantity: '数量',
    table: {
      orderNumber: '注文番号',
      orderId: '注文ID',
      orderDate: '注文日',
      date: '日付',
      customer: '顧客',
      category: 'カテゴリ',
      warehouse: '倉庫',
      items: '品目',
      value: '価格',
      totalValue: '合計金額',
      status: 'ステータス',
      expectedDelivery: '予定配達日',
      actualDelivery: '実際の配達日'
    },
    submitted: {
      title: '発注済み注文',
      note: '補充注文です。このセクションには全体フィルターは適用されません。',
      empty: '補充注文はまだありません。',
      loadFailed: '発注済み注文を読み込めませんでした',
      submittedDate: '発注日',
      leadTime: 'リードタイム',
      days: '{count}日'
    }
  },

  // Restocking
  restocking: {
    title: '補充',
    description: '予算を緊急度の高い予測不足分に配分します',
    budget: '予算',
    fullCoverage: '全不足分の補充額: {amount}',
    orderCost: '注文金額',
    remaining: '残額',
    itemsToOrder: '発注品目数',
    recommendations: '推奨品目',
    empty: '選択した場所とカテゴリに不足はありません。',
    unfunded: '予算外',
    partial: '一部',
    placeOrder: '発注する',
    placing: '発注中...',
    success: '注文 {orderNumber} を発注しました。',
    viewOrders: '注文ページで確認',
    loadFailed: '推奨品目を読み込めませんでした',
    submitFailed: '発注できませんでした。もう一度お試しください。',
    nothingAffordable: 'この予算で発注できる品目はありません。',
    retry: '再試行',
    table: {
      item: '品目',
      sku: 'SKU',
      trend: '傾向',
      onHand: '手持在庫',
      reorderPoint: '再注文点',
      forecast: '予測需要',
      shortfall: '不足数',
      orderQty: '発注数',
      unitCost: '単価',
      lineCost: '小計',
      leadTime: 'リードタイム'
    }
  },

  // Finance/Spending
  finance: {
    companyWide: '全社',
    profitUnavailable: '非表示: 収益は絞り込まれていますが、コストは全社分です',
    revenueFilteredNote: '場所、カテゴリ、注文ステータスは収益のみを絞り込みます。コストは全社分です。',
    title: '財務ダッシュボード',
    description: '収益、コスト、財務パフォーマンスの追跡',
    totalRevenue: '総収益',
    totalCosts: '総コスト',
    netProfit: '純利益',
    avgOrderValue: '平均注文額',
    fromOrders: '{count}件の注文から',
    costBreakdown: '調達 + 運営 + 人件費 + 間接費',
    margin: 'マージン',
    perOrderRevenue: '注文あたりの収益',
    revenueVsCosts: {
      title: '月別収益対コスト',
      revenue: '収益',
      costs: '総コスト'
    },
    monthlyCostFlow: {
      title: '月別コストフロー',
      procurement: '調達',
      operational: '運営',
      labor: '人件費',
      overhead: '間接費'
    },
    categorySpending: {
      scope: '通年・全社',
      title: 'カテゴリ別支出',
      ofTotal: '全体の'
    },
    transactions: {
      scope: '期間と場所で絞り込み',
      empty: '選択した期間と場所の取引はありません。記録されている取引は2025年9月分です。',
      details: '取引詳細',
      title: '最近の取引',
      id: 'ID',
      description: '説明',
      vendor: 'ベンダー',
      date: '日付',
      amount: '金額'
    }
  },

  // Demand Forecast
  demand: {
    title: '需要予測',
    description: '需要動向の分析と将来のニーズの予測',
    increasingDemand: '需要増加',
    stableDemand: '需要安定',
    decreasingDemand: '需要減少',
    itemsCount: '{count}件',
    more: 'さらに...',
    demandForecasts: '需要予測',
    table: {
      sku: 'SKU',
      itemName: '品目名',
      currentDemand: '現在の需要',
      forecastedDemand: '予測需要',
      change: '変化',
      trend: 'トレンド',
      period: '期間'
    }
  },

  // Filters
  filters: {
    reset: 'すべてのフィルターをリセット',
    notApplicable: 'このページではこのフィルターは適用されません',
    timePeriod: '期間',
    location: '場所',
    category: 'カテゴリ',
    orderStatus: '注文ステータス',
    all: 'すべて',
    allMonths: 'すべての月'
  },

  // Statuses
  status: {
    delivered: '配達済み',
    shipped: '出荷済み',
    processing: '処理中',
    backordered: 'バックオーダー',
    inStock: '在庫あり',
    lowStock: '在庫僅少',
    adequate: '適量'
  },

  // Trends
  trends: {
    increasing: '増加',
    stable: '安定',
    decreasing: '減少'
  },

  // Priority
  priority: {
    high: '高',
    medium: '中',
    low: '低'
  },

  // Categories
  categories: {
    circuitBoards: '回路基板',
    sensors: 'センサー',
    actuators: 'アクチュエータ',
    controllers: 'コントローラー',
    powerSupplies: '電源'
  },

  // Spending Categories
  spendingCategories: {
    rawMaterials: '原材料',
    components: '部品',
    equipment: '設備',
    consumables: '消耗品'
  },

  // Warehouses
  warehouses: {
    sanFrancisco: 'サンフランシスコ',
    london: 'ロンドン',
    tokyo: '東京'
  },

  // Months
  months: {
    jan: '1月',
    feb: '2月',
    mar: '3月',
    apr: '4月',
    may: '5月',
    jun: '6月',
    jul: '7月',
    aug: '8月',
    sep: '9月',
    oct: '10月',
    nov: '11月',
    dec: '12月',
    january: '1月',
    february: '2月',
    march: '3月',
    april: '4月',
    june: '6月',
    july: '7月',
    august: '8月',
    september: '9月',
    october: '10月',
    november: '11月',
    december: '12月'
  },

  // Profile Menu
  profile: {
    profileDetails: 'プロフィール詳細',
    myTasks: 'マイタスク',
    logout: 'ログアウト'
  },

  // Profile Details Modal
  profileDetails: {
    title: 'プロフィール詳細',
    email: 'メールアドレス',
    department: '部署',
    location: '勤務地',
    phone: '電話番号',
    joinDate: '入社日',
    employeeId: '社員ID',
    close: '閉じる'
  },

  // Tasks Modal
  tasks: {
    deleteTask: 'タスクを削除',
    saveFailed: 'タスクを保存できませんでした。もう一度お試しください。',
    updateFailed: 'タスクを更新できませんでした。もう一度お試しください。',
    deleteFailed: 'タスクを削除できませんでした。もう一度お試しください。',
    title: 'マイタスク',
    taskTitle: 'タスク名',
    taskTitlePlaceholder: 'タスク名を入力...',
    priority: '優先度',
    dueDate: '期限',
    addTask: 'タスクを追加',
    noTasks: 'タスクがありません。上記からタスクを追加してください！'
  },

  // Language
  language: {
    english: 'English',
    japanese: '日本語',
    selectLanguage: '言語を選択'
  },

  purchaseOrder: {
    create: '発注書を作成',
    view: '発注書を表示',
    createTitle: '発注書の作成',
    statusPending: '保留中',
    viewTitle: '発注書',
    shortage: '不足: {count}単位',
    number: '発注番号',
    status: 'ステータス',
    supplier: '仕入先名',
    quantity: '数量',
    unitCost: '単価',
    unitCostUsd: '単価（米ドル）',
    total: '合計',
    expectedDelivery: '納品予定日',
    created: '作成日',
    notes: '備考',
    submit: '発注する',
    submitting: '作成中...',
    invalid: '仕入先、1以上の整数の数量、0より大きい単価、納品日を入力してください。',
    createFailed: '発注書を作成できませんでした',
    loadFailed: '発注書を読み込めませんでした'
  },

  backlog: {
    title: '受注残管理',
    description: '在庫不足の追跡と解消',
    highPriority: '優先度: 高',
    mediumPriority: '優先度: 中',
    lowPriority: '優先度: 低',
    totalItems: '受注残の総数',
    items: '受注残一覧'
  },

  reports: {
    title: '業績レポート',
    description: '四半期の業績指標と月次トレンドを表示',
    quarterly: '四半期業績',
    quarter: '四半期',
    totalOrders: '総注文数',
    totalRevenue: '総収益',
    avgOrderValue: '平均注文額',
    fulfillmentRate: '履行率',
    monthlyTrend: '月次収益トレンド',
    monthOverMonth: '前月比分析',
    month: '月',
    orders: '注文数',
    revenue: '収益',
    change: '増減',
    growthRate: '成長率',
    avgMonthlyRevenue: '月平均収益',
    bestQuarter: '最高実績の四半期'
  },

  // Row labels in chart tooltips
  chartTooltip: {
    amount: '金額',
    value: '在庫金額',
    orders: '注文数',
    shareOfTotal: '全体に占める割合'
  },

  // Phone and narrow-screen table controls
  responsiveTable: {
    showMore: '詳細を表示',
    showLess: '詳細を隠す',
    viewDetails: '詳細を見る',
    scrollHint: '横にスクロールすると他の列を表示できます。'
  },

  // Common
  common: {
    notAvailable: '該当なし',
    loading: '読み込み中...',
    error: 'エラー',
    noData: 'データがありません',
    viewDetails: '詳細を見る',
    close: '閉じる',
    save: '保存',
    cancel: 'キャンセル',
    search: '検索',
    filter: 'フィルター',
    export: 'エクスポート',
    items: '件'
  },

  // Product Names
  productNames: {
    'Single Layer PCB Assembly': '単層PCB組立',
    'Dual Layer PCB Assembly': '二層PCB組立',
    'Multi Layer PCB Assembly': '多層PCB組立',
    'Temperature Sensor Module': '温度センサーモジュール',
    'Humidity Sensor Module': '湿度センサーモジュール',
    'Pressure Sensor Module': '圧力センサーモジュール',
    'Proximity Sensor': '近接センサー',
    'Ultrasonic Distance Sensor': '超音波距離センサー',
    'Micro Servo Motor': 'マイクロサーボモータ',
    'Standard Servo Motor': '標準サーボモータ',
    'Stepper Motor NEMA 17': 'ステッピングモータNEMA 17',
    '8-bit Microcontroller': '8ビットマイコン',
    '32-bit ARM Microcontroller': '32ビットARMマイコン',
    'Digital Signal Processor': 'デジタル信号処理装置',
    '3-Axis Accelerometer': '3軸加速度センサー',
    'Gyroscope Module': 'ジャイロスコープモジュール',
    'Light Dependent Resistor': '光依存抵抗器',
    'Coil Spring Heavy Duty': 'コイルばね(重量用)',
    'Compression Spring': '圧縮ばね',
    'PWM Motor Controller': 'PWMモータコントローラ',
    'H-Bridge Motor Driver': 'Hブリッジモータドライバ',
    'Stepper Motor NEMA 23': 'ステッピングモータNEMA 23',
    'Drive Pulley': 'ドライブプーリー',
    'LED Driver IC': 'LEDドライバIC',
    '5V 10A Switching Power Supply': '5V 10Aスイッチング電源',
    '12V 5A Power Supply Module': '12V 5A電源モジュール',
    '24V 3A Industrial Power Supply': '24V 3A産業用電源',
    'Dual Output ±15V Power Supply': 'デュアル出力±15V電源',
    '48V DC Power Supply Unit': '48V DC電源ユニット',
    'USB-C PD 100W Power Supply': 'USB-C PD 100W電源',
    'Battery Backup Power Supply': 'バッテリバックアップ電源',
    'Adjustable Bench Power Supply': '可変ベンチ電源'
  },

  // Customer Names
  customerNames: {
    'MegaCorp Industries': 'メガコープ工業',
    'Elite Systems Corp': 'エリートシステムズ',
    'Horizon Technologies': 'ホライズン技術',
    'FastAssembly Ltd': 'ファストアセンブリー',
    'TechSolutions Group': 'テックソリューションズグループ',
    'Apex Engineering': 'アペックスエンジニアリング',
    'Superior Manufacturing': 'スーペリアマニュファクチャリング',
    'Cascade Manufacturing': 'カスケードマニュファクチャリング',
    'Acme Manufacturing Corp': 'アクメ製造',
    'TechBuild Industries': 'テックビルド工業',
    'Advanced Components Inc': 'アドバンストコンポーネンツ',
    'Premier Industries': 'プレミア工業',
    'Stellar Components Ltd': 'ステラコンポーネンツ',
    'Dynamic Systems Ltd': 'ダイナミックシステムズ'
  }
}
