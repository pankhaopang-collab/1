import { Language, NavRoute, SettingsTab } from '../types/workstation';

export interface WorkstationCopy {
  nav: Record<NavRoute, string>;
  sidebar: {
    brandSubtitle: string;
    paperEngine: string;
    active: string;
    gatewayLabel: string;
  };
  topBar: {
    liveFeed: string;
    feedPaused: string;
    searchPlaceholder: string;
    notificationsTitle: string;
    unreadSuffix: string;
    markRead: string;
    croRole: string;
    langSwitchLabel: string;
    voiceTranscribeBtn: string;
    exportReportsBtn: string;
    exportMenuTitle: string;
    exportMenuSubtitle: string;
    formatLabel: string;
    pdfFormat: string;
    csvFormat: string;
  };
  commandPalette: {
    dialogLabel: string;
    placeholder: string;
    noResults: string;
    noResultsHint: string;
    groups: {
      views: string;
      assets: string;
      settings: string;
      actions: string;
    };
    actions: {
      switchLanguage: string;
      switchLanguageDesc: string;
      toggleFeed: string;
      toggleFeedDescOn: string;
      toggleFeedDescOff: string;
      openAudit: string;
      openAuditDesc: string;
      executeRebalance: string;
      executeRebalanceDesc: string;
    };
    hints: {
      navigate: string;
      select: string;
      close: string;
    };
  };
  settingsTabs: Record<SettingsTab, string>;
  dashboard: {
    totalNav: string;
    paperSandbox: string;
    realizedPnl: string;
    unrealizedPnl: string;
    markToMarket: string;
    allTime: string;
    driftAlertTitle: string;
    driftBreachSub: string;
    allOptimalSub: string;
    executeAutoRebalance: string;
    simulateVolatility: string;
    coreAllocation: string;
    viewAllHoldings: string;
    rebalanceTicket: string;
    recentExecutions: string;
    openRebalanceHub: string;
  };
  portfolio: {
    eyebrow: string;
    title: string;
    totalNav: string;
    unrealizedPnl: string;
    priceAlerts: string;
    exportCsv: string;
    exportPdf: string;
    exportingPdf: string;
    resetSandbox: string;
    rebalanceAll: string;
    allHoldings: string;
    searchPlaceholder: string;
    showingPrefix: string;
    showingMid: string;
    showingSuffix: string;
    allocatedTarget: string;
    cols: {
      asset: string;
      class: string;
      markPrice: string;
      change24h: string;
      quantity: string;
      marketValue: string;
      currentPct: string;
      targetPct: string;
      drift: string;
      unrealizedPnl: string;
      alert: string;
      trade: string;
    };
    quickTradeBtn: string;
    quickTradeTitle: string;
    quickTradeSubtitle: string;
    sideBuy: string;
    sideSell: string;
    orderType: string;
    marketOrder: string;
    limitOrder: string;
    limitPrice: string;
    notionalUsd: string;
    quantityUnits: string;
    availableCash: string;
    currentPosition: string;
    alignDrift: string;
    executionRoute: string;
    projectedWeight: string;
    submitOrder: string;
    cancel: string;
  };
  rebalance: {
    title: string;
    executeAutoSweep: string;
    generateTaxPdf: string;
    tabs: {
      monitor: string;
      bands: string;
      history: string;
    };
    targetModel: string;
    driftVisualizer: string;
    executionPaths: string;
    auditTrail: string;
    instantSweep: string;
    strategyParams: string;
  };
  insights: {
    badge: string;
    title: string;
    generateBtn: string;
    analyzingBtn: string;
    mandateAssessment: string;
    riskAlignment: string;
    recommendedRoute: string;
    adoptPath: string;
    suggestedAdjustments: string;
    actionableOnly: string;
    allHoldings: string;
    applyAll: string;
    appliedAll: string;
  };
  markets: {
    routeRebalance: string;
    orderBook: string;
    mevProtected: string;
    spread: string;
    rebalanceTrimBand: string;
  };
  stressTest: {
    eyebrow: string;
    title: string;
    runSim: string;
    runningSim: string;
    applyPreset: string;
    resetBaseline: string;
  };
  settings: {
    eyebrow: string;
    title: string;
    exportAuditCert: string;
    revokeAllKeys: string;
    activeKeysTitle: string;
    generateKeyTitle: string;
    riskMandateTitle: string;
    custodyTitle: string;
  };
  alerts: {
    title: string;
    armedSuffix: string;
    assetSleeve: string;
    triggerCondition: string;
    above: string;
    below: string;
    targetThreshold: string;
    armAlert: string;
    empty: string;
  };
  auditModal: {
    taxTitle: string;
    auditTitle: string;
    downloadCsv: string;
    printPdf: string;
    close: string;
  };
  voiceTranscribe: {
    title: string;
    subtitle: string;
    startRecording: string;
    stopRecording: string;
    idleLabel: string;
    recordingLabel: string;
    transcribingLabel: string;
    readyHint: string;
    transcriptLabel: string;
    placeholder: string;
    copy: string;
    copied: string;
    clear: string;
    sendToChat: string;
    recentNotes: string;
    toastSuccessTitle: string;
    toastSuccessDesc: string;
  };
}

export const TRANSLATIONS: Record<Language, WorkstationCopy> = {
  en: {
    nav: {
      'overview-dashboard': 'Overview / Dashboard',
      'portfolio-holdings': 'Portfolio & Holdings',
      'rebalance-hub': 'Rebalance Hub',
      'stress-test-quant': 'Stress Test & Quant',
      'markets-charts': 'Markets & Charts',
      'api-settings': 'API & Settings',
    },
    sidebar: {
      brandSubtitle: 'Institutional Desk',
      paperEngine: 'Paper Engine',
      active: 'ACTIVE',
      gatewayLabel: 'Gateway: CME FIX 4.4',
    },
    topBar: {
      liveFeed: 'Live Feed',
      feedPaused: 'Feed Paused',
      searchPlaceholder: 'Search assets, settings, views...',
      notificationsTitle: 'Desk Alerts',
      unreadSuffix: 'unread',
      markRead: 'Mark read',
      croRole: 'Chief Risk Officer',
      langSwitchLabel: 'Switch language',
      voiceTranscribeBtn: 'Voice Transcribe',
      exportReportsBtn: 'Export Reports',
      exportMenuTitle: 'Historical Portfolio Snapshots',
      exportMenuSubtitle: 'Choose PDF summary or CSV ledger format',
      formatLabel: 'Format',
      pdfFormat: 'PDF Report',
      csvFormat: 'CSV Ledger',
    },
    commandPalette: {
      dialogLabel: 'Global Command Palette',
      placeholder: 'Search portfolio assets, settings tabs, views, or commands...',
      noResults: 'No matching assets, views, or settings found.',
      noResultsHint: 'Try searching a ticker (NVDA, BTC), a settings module, or a view.',
      groups: {
        views: 'Workstation Views',
        assets: 'Portfolio Assets',
        settings: 'Settings & Governance',
        actions: 'Quick Commands',
      },
      actions: {
        switchLanguage: 'Switch Language to ไทย (Thai)',
        switchLanguageDesc: 'Switch workstation interface to Thai language',
        toggleFeed: 'Toggle Live Market Feed',
        toggleFeedDescOn: 'Pause 4-second live price ticks',
        toggleFeedDescOff: 'Resume 4-second live price ticks',
        openAudit: 'Open Audit & Compliance Certificate',
        openAuditDesc: 'View SHA-256 execution ledger & IRS 1099-B summary',
        executeRebalance: 'Execute Instant Rebalance Sweep',
        executeRebalanceDesc: 'Route queued drift orders via Flashbots MEV-Protect',
      },
      hints: {
        navigate: 'Navigate',
        select: 'Open',
        close: 'Close',
      },
    },
    settingsTabs: {
      'api-keys': 'API Key Management',
      'risk-mandate': 'Risk Profile & Mandate',
      custody: 'Custody & Security (Fireblocks)',
      webhooks: 'Notification & Webhooks',
      team: 'Team & Multi-Sig Permissions',
    },
    dashboard: {
      totalNav: 'Total Portfolio NAV',
      paperSandbox: 'Paper Sandbox',
      realizedPnl: 'Realized PnL',
      unrealizedPnl: 'Unrealized PnL',
      markToMarket: 'Mark-to-Market',
      allTime: 'All-Time',
      driftAlertTitle: 'Tolerance Breach Engine',
      driftBreachSub: 'Sleeve(s) exceeded ±tolerance band. Smart-Order Routing armed.',
      allOptimalSub: 'All sleeves operating cleanly inside target drift bands.',
      executeAutoRebalance: 'Execute Auto-Rebalance',
      simulateVolatility: 'Simulate Drift Shock',
      coreAllocation: 'Core Allocation & Weight Matrix',
      viewAllHoldings: 'View All 12 Holdings',
      rebalanceTicket: 'Execution Ticket',
      recentExecutions: 'Recent Institutional Executions',
      openRebalanceHub: 'Open Rebalance Hub',
    },
    portfolio: {
      eyebrow: 'Institutional Portfolio Ledger',
      title: 'Portfolio & 12-Asset Sleeve Holdings',
      totalNav: 'Total NAV',
      unrealizedPnl: 'Unrealized PnL',
      priceAlerts: 'Price Alerts',
      exportCsv: 'Export CSV',
      exportPdf: 'Export PDF Report',
      exportingPdf: 'Generating PDF...',
      resetSandbox: 'Reset Sandbox',
      rebalanceAll: 'Rebalance All Sleeves',
      allHoldings: 'All Holdings (12)',
      searchPlaceholder: 'Filter ticker or sleeve...',
      showingPrefix: 'Showing',
      showingMid: 'of',
      showingSuffix: 'institutional positions',
      allocatedTarget: 'Allocated Target Total',
      cols: {
        asset: 'Asset / Venue',
        class: 'Class',
        markPrice: 'Mark Price',
        change24h: '24h',
        quantity: 'Quantity',
        marketValue: 'Market Value',
        currentPct: 'Current %',
        targetPct: 'Target %',
        drift: 'Drift',
        unrealizedPnl: 'Unrealized PnL',
        alert: 'Alert',
        trade: 'Trade',
      },
      quickTradeBtn: 'Quick Trade',
      quickTradeTitle: 'Quick Trade Execution Ticket',
      quickTradeSubtitle: 'Instant institutional order routing against your live paper ledger',
      sideBuy: 'BUY',
      sideSell: 'SELL',
      orderType: 'Order Type',
      marketOrder: 'Market (Instant)',
      limitOrder: 'Limit Price',
      limitPrice: 'Limit Price (USD)',
      notionalUsd: 'Order Value (USD)',
      quantityUnits: 'Quantity (Units)',
      availableCash: 'Available USD YIELD',
      currentPosition: 'Current Position',
      alignDrift: 'Align to Target',
      executionRoute: 'Execution Route',
      projectedWeight: 'Projected Weight',
      submitOrder: 'Execute Order',
      cancel: 'Cancel',
    },
    rebalance: {
      title: 'Rebalance Hub & Execution Strategy Engine',
      executeAutoSweep: 'Execute Auto-Sweep',
      generateTaxPdf: 'Generate Tax & Audit PDF',
      tabs: {
        monitor: 'Active Drift Monitor & Execution',
        bands: 'Dynamic Band Configuration',
        history: 'Execution History & Audit Trail',
      },
      targetModel: 'Target Model',
      driftVisualizer: 'Active Drift & Tolerance Band Visualizer',
      executionPaths: 'Strategy Execution Paths & Rules',
      auditTrail: 'Institutional Audit Trail & Execution Log',
      instantSweep: 'Instant Rebalance Sweep',
      strategyParams: 'Strategy Engine Parameters',
    },
    insights: {
      badge: 'Rebalance Insights Engine',
      title: 'Quantitative Portfolio Allocation & Trade Optimizer',
      generateBtn: 'Generate AI Insights',
      analyzingBtn: 'Analyzing Holdings...',
      mandateAssessment: 'Executive Mandate Assessment',
      riskAlignment: 'Risk Alignment',
      recommendedRoute: 'Recommended Route',
      adoptPath: 'Adopt Path',
      suggestedAdjustments: 'Suggested Optimal Trade Adjustments',
      actionableOnly: 'Actionable Trades Only',
      allHoldings: 'All 12 Holdings',
      applyAll: 'Apply All Suggested Weights',
      appliedAll: 'Target Weights Applied',
    },
    markets: {
      routeRebalance: 'Route Rebalance Order',
      orderBook: 'L2 Order Book Depth',
      mevProtected: 'MEV-Protected',
      spread: 'Spread',
      rebalanceTrimBand: 'Rebalance Trim Band',
    },
    stressTest: {
      eyebrow: 'Historical Black Swan & Monte Carlo Lab',
      title: 'Crisis Stress Test & Tail-Risk Simulation Lab',
      runSim: 'Run 10,000-Path Monte Carlo',
      runningSim: 'Simulating Paths...',
      applyPreset: 'Apply Defensive Preset',
      resetBaseline: 'Reset Baseline',
    },
    settings: {
      eyebrow: 'Governance, Cryptographic Access & Compliance',
      title: 'System Settings, API Security & Risk Governance',
      exportAuditCert: 'Export Audit Certificate',
      revokeAllKeys: 'Revoke All Keys',
      activeKeysTitle: 'Active Programmatic Access Keys',
      generateKeyTitle: 'Generate Restricted Execution Key',
      riskMandateTitle: 'Quantitative Risk Mandate',
      custodyTitle: 'Fireblocks MPC & Multi-Sig',
    },
    alerts: {
      title: 'Automated Price Alerts',
      armedSuffix: 'Armed',
      assetSleeve: 'Asset Sleeve',
      triggerCondition: 'Trigger Condition',
      above: 'Above ≥',
      below: 'Below ≤',
      targetThreshold: 'Target Threshold (USD)',
      armAlert: 'Arm Alert',
      empty: 'No price thresholds armed. Set a target above to receive instant toast alerts.',
    },
    auditModal: {
      taxTitle: 'IRS Form 1099-B & HIFO Tax Harvest Summary (FY 2025)',
      auditTitle: 'Institutional Compliance & Cryptographic Audit Certificate',
      downloadCsv: 'Download CSV Ledger',
      printPdf: 'Print / Save PDF',
      close: 'Close',
    },
    voiceTranscribe: {
      title: 'Microphone Audio Transcriber',
      subtitle:
        'Record spoken desk notes, risk briefings, or portfolio questions via your microphone and transcribe them with Gemini.',
      startRecording: 'Start recording',
      stopRecording: 'Stop and transcribe',
      idleLabel: 'Tap microphone to record',
      recordingLabel: 'Listening — tap stop to transcribe',
      transcribingLabel: 'Transcribing speech...',
      readyHint: 'Press microphone to start capturing audio',
      transcriptLabel: 'Transcribed Text',
      placeholder: 'Your spoken audio transcription will appear here...',
      copy: 'Copy',
      copied: 'Copied',
      clear: 'Clear',
      sendToChat: 'Ask Desk AI Chat',
      recentNotes: 'Recent Session Transcriptions',
      toastSuccessTitle: 'Audio Transcribed',
      toastSuccessDesc: 'Speech converted to text via gemini-3.5-transcribe.',
    },
  },
  th: {
    nav: {
      'overview-dashboard': 'ภาพรวม / แดชบอร์ด',
      'portfolio-holdings': 'พอร์ตโฟลิโอและสินทรัพย์',
      'rebalance-hub': 'ศูนย์ปรับสมดุลพอร์ต',
      'stress-test-quant': 'ทดสอบภาวะวิกฤต & Quant',
      'markets-charts': 'ตลาดและกราฟราคา',
      'api-settings': 'API และการตั้งค่า',
    },
    sidebar: {
      brandSubtitle: 'โต๊ะบริหารความเสี่ยงสถาบัน',
      paperEngine: 'ระบบจำลองพอร์ต',
      active: 'ทำงานอยู่',
      gatewayLabel: 'เกตเวย์: CME FIX 4.4',
    },
    topBar: {
      liveFeed: 'ข้อมูลสด',
      feedPaused: 'หยุดฟีดชั่วคราว',
      searchPlaceholder: 'ค้นหาสินทรัพย์ ตั้งค่า หรือหน้าจอ...',
      notificationsTitle: 'การแจ้งเตือนระบบ',
      unreadSuffix: 'ยังไม่อ่าน',
      markRead: 'อ่านทั้งหมด',
      croRole: 'ประธานเจ้าหน้าที่บริหารความเสี่ยง',
      langSwitchLabel: 'สลับภาษา',
      voiceTranscribeBtn: 'ถอดความเสียง',
      exportReportsBtn: 'ส่งออกรายงาน',
      exportMenuTitle: 'สแนปช็อตพอร์ตย้อนหลัง',
      exportMenuSubtitle: 'เลือกรูปแบบรายงาน PDF หรือไฟล์ CSV',
      formatLabel: 'รูปแบบ',
      pdfFormat: 'รายงาน PDF',
      csvFormat: 'ไฟล์ CSV',
    },
    commandPalette: {
      dialogLabel: 'หน้าต่างค้นหาคำสั่งด่วน',
      placeholder: 'ค้นหาสินทรัพย์ในพอร์ต แท็บตั้งค่า หน้าจอ หรือคำสั่ง...',
      noResults: 'ไม่พบสินทรัพย์ หน้าจอ หรือการตั้งค่าที่ตรงกัน',
      noResultsHint: 'ลองค้นหาด้วยชื่อย่อสินทรัพย์ (NVDA, BTC) เมนูตั้งค่า หรือชื่อหน้าจอ',
      groups: {
        views: 'หน้าจอหลัก',
        assets: 'สินทรัพย์ในพอร์ต',
        settings: 'การตั้งค่าและความปลอดภัย',
        actions: 'คำสั่งด่วน',
      },
      actions: {
        switchLanguage: 'Switch Language to English (อังกฤษ)',
        switchLanguageDesc: 'สลับภาษาหน้าจอเป็นภาษาอังกฤษ',
        toggleFeed: 'สลับสถานะข้อมูลราคาเรียลไทม์',
        toggleFeedDescOn: 'หยุดอัปเดตราคาสดชั่วคราว (ทุก 4 วินาที)',
        toggleFeedDescOff: 'เปิดใช้งานการอัปเดตราคาสดอีกครั้ง',
        openAudit: 'เปิดใบรับรองการตรวจสอบบัญชี',
        openAuditDesc: 'ดูบันทึกคำสั่ง SHA-256 และสรุปภาษี HIFO 1099-B',
        executeRebalance: 'ดำเนินการปรับสมดุลพอร์ตทันที',
        executeRebalanceDesc: 'ส่งคำสั่งปรับสมดุลผ่าน Flashbots MEV-Protect',
      },
      hints: {
        navigate: 'เลื่อน',
        select: 'เปิด',
        close: 'ปิด',
      },
    },
    settingsTabs: {
      'api-keys': 'จัดการ API Key',
      'risk-mandate': 'โปรไฟล์ความเสี่ยงและ Mandate',
      custody: 'การเก็บรักษาและความปลอดภัย (Fireblocks)',
      webhooks: 'การแจ้งเตือนและ Webhook',
      team: 'ทีมงานและสิทธิ์ Multi-Sig',
    },
    dashboard: {
      totalNav: 'มูลค่าสินทรัพย์สุทธิ (NAV)',
      paperSandbox: 'โหมดจำลอง Sandbox',
      realizedPnl: 'กำไร/ขาดทุนที่รับรู้แล้ว',
      unrealizedPnl: 'กำไร/ขาดทุนที่ยังไม่รับรู้',
      markToMarket: 'ประเมินตามราคาตลาด',
      allTime: 'สะสมทั้งหมด',
      driftAlertTitle: 'ระบบตรวจจับค่าเบี่ยงเบน (Drift)',
      driftBreachSub: 'มีสินทรัพย์เกินกรอบสัดส่วนที่กำหนด พร้อมส่งคำสั่งปรับสมดุลอัตโนมัติ',
      allOptimalSub: 'สินทรัพย์ทั้งหมดอยู่ในกรอบเป้าหมายความเสี่ยงที่กำหนด',
      executeAutoRebalance: 'ปรับสมดุลอัตโนมัติทันที',
      simulateVolatility: 'จำลองความผันผวนตลาด',
      coreAllocation: 'โครงสร้างสัดส่วนการลงทุนหลัก',
      viewAllHoldings: 'ดูสินทรัพย์ทั้งหมด 12 รายการ',
      rebalanceTicket: 'ใบคำสั่งปรับสมดุล',
      recentExecutions: 'ประวัติการส่งคำสั่งระดับสถาบันล่าสุด',
      openRebalanceHub: 'ไปยังศูนย์ปรับสมดุล',
    },
    portfolio: {
      eyebrow: 'บัญชีแยกประเภทพอร์ตสถาบัน',
      title: 'พอร์ตโฟลิโอและสินทรัพย์ 12 กลุ่ม',
      totalNav: 'NAV รวม',
      unrealizedPnl: 'กำไร/ขาดทุนยังไม่รับรู้',
      priceAlerts: 'แจ้งเตือนราคา',
      exportCsv: 'ส่งออก CSV',
      exportPdf: 'ส่งออกรายงาน PDF',
      exportingPdf: 'กำลังสร้าง PDF...',
      resetSandbox: 'รีเซ็ต Sandbox',
      rebalanceAll: 'ปรับสมดุลทั้งหมด',
      allHoldings: 'สินทรัพย์ทั้งหมด (12)',
      searchPlaceholder: 'กรองตามชื่อย่อหรือสินทรัพย์...',
      showingPrefix: 'แสดง',
      showingMid: 'จาก',
      showingSuffix: 'รายการในพอร์ต',
      allocatedTarget: 'สัดส่วนเป้าหมายรวม',
      cols: {
        asset: 'สินทรัพย์ / ตลาด',
        class: 'ประเภท',
        markPrice: 'ราคาตลาด',
        change24h: '24 ชม.',
        quantity: 'จำนวน',
        marketValue: 'มูลค่าตลาด',
        currentPct: 'สัดส่วน %',
        targetPct: 'เป้าหมาย %',
        drift: 'เบี่ยงเบน',
        unrealizedPnl: 'PnL ยังไม่รับรู้',
        alert: 'แจ้งเตือน',
        trade: 'เทรด',
      },
      quickTradeBtn: 'ซื้อขายด่วน',
      quickTradeTitle: 'หน้าต่างส่งคำสั่งซื้อขายด่วน (Quick Trade)',
      quickTradeSubtitle: 'ส่งคำสั่งซื้อขายทันทีเชื่อมต่อกับพอร์ตจำลองของคุณแบบเรียลไทม์',
      sideBuy: 'ซื้อ (BUY)',
      sideSell: 'ขาย (SELL)',
      orderType: 'ประเภทคำสั่ง',
      marketOrder: 'ราคาตลาด (Market)',
      limitOrder: 'กำหนดราคา (Limit)',
      limitPrice: 'ราคาที่ต้องการ (USD)',
      notionalUsd: 'มูลค่าคำสั่ง (USD)',
      quantityUnits: 'จำนวนหน่วย (Shares)',
      availableCash: 'เงินสด USD YIELD คงเหลือ',
      currentPosition: 'สถานะถือครองปัจจุบัน',
      alignDrift: 'ปรับตามเป้าหมาย',
      executionRoute: 'เส้นทางส่งคำสั่ง',
      projectedWeight: 'สัดส่วนหลังเทรด',
      submitOrder: 'ยืนยันส่งคำสั่ง',
      cancel: 'ยกเลิก',
    },
    rebalance: {
      title: 'ศูนย์ปรับสมดุลพอร์ตและกลยุทธ์ส่งคำสั่ง',
      executeAutoSweep: 'ส่งคำสั่งปรับสมดุลอัตโนมัติ',
      generateTaxPdf: 'สร้างรายงานภาษีและ Audit PDF',
      tabs: {
        monitor: 'ติดตามค่าเบี่ยงเบนและส่งคำสั่ง',
        bands: 'ตั้งค่ากรอบสัดส่วนเป้าหมาย',
        history: 'ประวัติการส่งคำสั่งและบันทึก Audit',
      },
      targetModel: 'โมเดลเป้าหมาย',
      driftVisualizer: 'แผนภาพแสดงค่าเบี่ยงเบนและกรอบความคลาดเคลื่อน',
      executionPaths: 'เส้นทางและกฎการส่งคำสั่งกลยุทธ์',
      auditTrail: 'บันทึกการตรวจสอบและประวัติคำสั่งระดับสถาบัน',
      instantSweep: 'ส่งคำสั่งปรับสมดุลแบบทันที',
      strategyParams: 'พารามิเตอร์เครื่องยนต์กลยุทธ์',
    },
    insights: {
      badge: 'เครื่องยนต์วิเคราะห์ Rebalance Insights',
      title: 'ระบบวิเคราะห์สัดส่วนพอร์ตและแนะนำการปรับเทรดด้วย AI',
      generateBtn: 'วิเคราะห์ด้วย AI',
      analyzingBtn: 'กำลังวิเคราะห์พอร์ต...',
      mandateAssessment: 'บทสรุปการประเมินตามนโยบายความเสี่ยง',
      riskAlignment: 'ความสอดคล้องความเสี่ยง',
      recommendedRoute: 'เส้นทางที่แนะนำ',
      adoptPath: 'ใช้เส้นทางนี้',
      suggestedAdjustments: 'รายการปรับสัดส่วนและคำสั่งซื้อขายที่แนะนำ',
      actionableOnly: 'เฉพาะรายการที่ต้องปรับ',
      allHoldings: 'สินทรัพย์ทั้งหมด 12 รายการ',
      applyAll: 'นำสัดส่วนเป้าหมายทั้งหมดไปใช้',
      appliedAll: 'อัปเดตสัดส่วนเป้าหมายแล้ว',
    },
    markets: {
      routeRebalance: 'ส่งคำสั่งปรับสมดุล',
      orderBook: 'ความลึก Order Book (L2)',
      mevProtected: 'ป้องกัน MEV',
      spread: 'ส่วนต่างราคา',
      rebalanceTrimBand: 'โซนตัดขายปรับสมดุล',
    },
    stressTest: {
      eyebrow: 'ห้องทดลองวิกฤตตลาดและ Monte Carlo',
      title: 'ทดสอบภาวะวิกฤตและความเสี่ยงหาง (Tail-Risk Lab)',
      runSim: 'รันจำลอง Monte Carlo 10,000 เส้นทาง',
      runningSim: 'กำลังจำลองเส้นทาง...',
      applyPreset: 'ใช้ค่าป้องกันความเสี่ยง',
      resetBaseline: 'รีเซ็ตค่าเริ่มต้น',
    },
    settings: {
      eyebrow: 'ธรรมาภิบาล การเข้าถึงเชิงรหัส และคอมพลายแอนซ์',
      title: 'ตั้งค่าระบบ ความปลอดภัย API และการกำกับความเสี่ยง',
      exportAuditCert: 'ส่งออกใบรับรอง Audit',
      revokeAllKeys: 'ยกเลิก Key ทั้งหมด',
      activeKeysTitle: 'API Key ที่เปิดใช้งานอยู่',
      generateKeyTitle: 'สร้าง Execution Key แบบจำกัดสิทธิ์',
      riskMandateTitle: 'นโยบายความเสี่ยงเชิงปริมาณ',
      custodyTitle: 'ระบบ Custody Fireblocks MPC และ Multi-Sig',
    },
    alerts: {
      title: 'ระบบแจ้งเตือนราคาอัตโนมัติ',
      armedSuffix: 'ตั้งเตือนแล้ว',
      assetSleeve: 'สินทรัพย์',
      triggerCondition: 'เงื่อนไขแจ้งเตือน',
      above: 'สูงกว่า ≥',
      below: 'ต่ำกว่า ≤',
      targetThreshold: 'ราคาเป้าหมาย (USD)',
      armAlert: 'ตั้งแจ้งเตือน',
      empty: 'ยังไม่มีรายการแจ้งเตือนราคา ตั้งเป้าหมายด้านบนเพื่อรับการแจ้งเตือนทันที',
    },
    auditModal: {
      taxTitle: 'สรุปภาษี IRS 1099-B และการเก็บเกี่ยวขาดทุน HIFO (FY 2025)',
      auditTitle: 'ใบรับรองการตรวจสอบคอมพลายแอนซ์และรหัส SHA-256',
      downloadCsv: 'ดาวน์โหลด CSV',
      printPdf: 'พิมพ์ / บันทึก PDF',
      close: 'ปิด',
    },
    voiceTranscribe: {
      title: 'ระบบถอดความเสียงจากไมโครโฟน',
      subtitle:
        'บันทึกเสียงพูด บันทึกความเสี่ยง หรือคำถามเกี่ยวกับพอร์ตผ่านไมโครโฟนเพื่อถอดความเป็นข้อความด้วย Gemini',
      startRecording: 'เริ่มบันทึกเสียง',
      stopRecording: 'หยุดและถอดความ',
      idleLabel: 'กดปุ่มไมโครโฟนเพื่อเริ่มพูด',
      recordingLabel: 'กำลังบันทึกเสียง — กดหยุดเพื่อถอดความ',
      transcribingLabel: 'กำลังถอดความเสียง...',
      readyHint: 'กดปุ่มไมโครโฟนเพื่อเริ่มบันทึกเสียง',
      transcriptLabel: 'ข้อความที่ถอดความได้',
      placeholder: 'ข้อความจากการถอดความเสียงพูดจะปรากฏที่นี่...',
      copy: 'คัดลอก',
      copied: 'คัดลอกแล้ว',
      clear: 'ล้างข้อความ',
      sendToChat: 'ส่งถาม Desk AI Chat',
      recentNotes: 'ประวัติการถอดความล่าสุด',
      toastSuccessTitle: 'ถอดความเสียงสำเร็จ',
      toastSuccessDesc: 'แปลงเสียงพูดเป็นข้อความผ่าน gemini-3.5-transcribe แล้ว',
    },
  },
};
