// URL Web App Google Apps Script
const SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbwZdH0id1CDnvoJmnncbUugLIbQ7rnAfzKfPkwEjfc3KrBKOZmFKU5evFkj3HrCZtSa/exec';

// Data Preset Kategori Eceran & Sampingan Kios Imam Broiler
let categories = [
  { id: 'campur', name: 'Ayam Campur', type: 'offset', offset: 0, unit: 'kg' },
  {
    id: 'paha-sayap',
    name: 'Paha + Sayap',
    type: 'offset',
    offset: 2000,
    unit: 'kg',
  },
  { id: 'paha', name: 'Paha Saja', type: 'offset', offset: 2000, unit: 'kg' },
  { id: 'dada', name: 'Dada Saja', type: 'offset', offset: 1000, unit: 'kg' },
  { id: 'sayap', name: 'Sayap Saja', type: 'offset', offset: 2000, unit: 'kg' },
  { id: 'fillet', name: 'Fillet', type: 'offset', offset: 10000, unit: 'kg' },

  {
    id: 'kepala',
    name: 'Kepala Ayam',
    type: 'fixed',
    price: 10000,
    unit: 'kg',
  },
  {
    id: 'tungir',
    name: 'Tungir Ayam',
    type: 'fixed',
    price: 18000,
    unit: 'kg',
  },
  { id: 'ceker', name: 'Ceker Ayam', type: 'fixed', price: 20000, unit: 'kg' },
  {
    id: 'jantung',
    name: 'Jantung Ayam',
    type: 'fixed',
    price: 20000,
    unit: 'kg',
  },
  { id: 'kulit', name: 'Kulit Ayam', type: 'fixed', price: 22000, unit: 'kg' },
  {
    id: 'tulang',
    name: 'Tulang Ayam',
    type: 'fixed',
    price: 13000,
    unit: 'kg',
  },

  { id: 'ati', name: 'Ati Ayam', type: 'fixed', price: 2000, unit: 'pcs' },
];

// State Aplikasi (Tersimpan otomatis & offline di LocalStorage)
let basePrice = parseInt(localStorage.getItem('ib_base_price')) || 35000;
let cart = JSON.parse(localStorage.getItem('ib_cart')) || [];
let debts = JSON.parse(localStorage.getItem('ib_debts')) || [];
let sales = JSON.parse(localStorage.getItem('ib_sales')) || [];
let expenses = JSON.parse(localStorage.getItem('ib_expenses')) || [];
let orders = JSON.parse(localStorage.getItem('ib_orders')) || [];
let stocks = JSON.parse(localStorage.getItem('ib_stocks')) || [];
let salaries = JSON.parse(localStorage.getItem('ib_salaries')) || [];
let remainingStocks =
  JSON.parse(localStorage.getItem('ib_remaining_stocks')) || [];
let subscribers = JSON.parse(localStorage.getItem('ib_subscribers')) || [];

// Menu Baru 1: Buku Utang Kios (Terpisah)
let utangList = JSON.parse(localStorage.getItem('ib_utang')) || [];

let selectedCategoryId = 'campur';
let activeTab = 'kasir';
let activeDebtFilter = 'all';
let activeUtangFilter = 'unpaid';
let activeOrderFilter = 'pending';
let activeInputMode = 'weight'; // 'weight' (kg/pcs) atau 'nominal' (Rupiah)

// Filter tanggal laporan keuangan, simulasi, & pesanan
let selectedReportDate = getTodayDateString();
let selectedSimDate = getTodayDateString();
let selectedOrderFilterDate = '';

// State pencarian filter log transaksi penjualan baru
let selectedSalesMethod = 'ALL';
let selectedSalesTimeQuery = '';

// State temporary untuk pengeditan / pembuatan pesanan
let editingOrderId = null;
let editingOrderItemsTemp = [];
let orderModalCart = [];
let orderModalOpenedFromCashier = false;

// State temporary untuk pelunasan/pengambilan pesanan
let fulfillingOrderId = null;
let activeFulfillOrder = null;

// State temporary untuk kalkulator melayang
let calcInput = '';

// DOM Elements - Kasir
const basePriceInput = document.getElementById('base-price');
const categoryGrid = document.getElementById('category-grid');
const weightInput = document.getElementById('weight-input');
const specialPriceInput = document.getElementById('special-price-input');
const cartItemsContainer = document.getElementById('cart-items');
const cartTotalEl = document.getElementById('cart-total');
const addToCartBtn = document.getElementById('add-to-cart-btn');
const clearCartBtn = document.getElementById('clear-cart-btn');

// Mode Switcher Kasir
const modeWeightBtn = document.getElementById('mode-weight-btn');
const modeNominalBtn = document.getElementById('mode-nominal-btn');

// DOM Elements - Checkout Actions
const checkoutCashBtn = document.getElementById('checkout-cash');
const checkoutQrisBtn = document.getElementById('checkout-qris');
const checkoutOrderTrigger = document.getElementById('checkout-order-trigger');
const checkoutDebtTrigger = document.getElementById('checkout-debt-trigger');

// DOM Elements - Modals
const debtModal = document.getElementById('debt-modal');
const debtModalCancel = document.getElementById('debt-modal-cancel');
const debtModalConfirm = document.getElementById('debt-modal-confirm');
const debtCustomerName = document.getElementById('debt-customer-name');
const debtCustomerNote = document.getElementById('debt-customer-note');

// Modal Pesanan (Buat Pesanan Baru / Booking)
const orderModal = document.getElementById('order-modal');
const orderModalCancel = document.getElementById('order-modal-cancel');
const orderModalConfirm = document.getElementById('order-modal-confirm');
const orderModalClose = document.getElementById('order-modal-close');
const orderCustomerName = document.getElementById('order-customer-name');
const orderPickupDate = document.getElementById('order-pickup-date');
const orderDpInput = document.getElementById('order-dp-input');
const orderDpMethod = document.getElementById('order-dp-method');
const orderNoteInput = document.getElementById('order-note');

// DOM Elements - Fitur Langganan Pesanan
const btnShowSubscribers = document.getElementById('btn-show-subscribers');
const btnAddSubscriber = document.getElementById('btn-add-subscriber');
const subscribersContainer = document.getElementById('subscribers-container');
const subscribersListItems = document.getElementById('subscribers-list-items');

// Kalkulator internal di dalam Modal Pesanan
const orderCalcCategory = document.getElementById('order-calc-category');
const orderCalcUnitLabel = document.getElementById('order-calc-unit-label');
const orderCalcWeight = document.getElementById('order-calc-weight');
const orderCalcSpecialPrice = document.getElementById(
  'order-calc-special-price'
);
const orderCalcAddBtn = document.getElementById('order-calc-add-btn');
const orderCartItems = document.getElementById('order-cart-items');
const orderCartTotal = document.getElementById('order-cart-total');
const directOrderCreateBtn = document.getElementById('direct-order-create-btn');

// DOM Elements - Filter Pesanan & Ekspor WA
const orderDateFilter = document.getElementById('order-date-filter');
const orderDateResetBtn = document.getElementById('order-date-reset-btn');
const exportWaBtn = document.getElementById('export-wa-btn');

// DOM Elements - Filter Log Transaksi Baru
const salesFilterMethod = document.getElementById('sales-filter-method');
const salesFilterTime = document.getElementById('sales-filter-time');
const salesFilterReset = document.getElementById('sales-filter-reset');

// Modal Edit Pesanan
const editOrderModal = document.getElementById('edit-order-modal');
const editOrderClose = document.getElementById('edit-order-close');
const editOrderName = document.getElementById('edit-order-name');
const editOrderDate = document.getElementById('edit-order-date');
const editOrderDp = document.getElementById('edit-order-dp');
const editOrderDpMethod = document.getElementById('edit-order-dp-method');
const editOrderNote = document.getElementById('edit-order-note');
const editOrderItemsContainer = document.getElementById(
  'edit-order-items-container'
);
const editOrderTotalDisplay = document.getElementById(
  'edit-order-total-display'
);
const editOrderSaveBtn = document.getElementById('edit-order-save-btn');
const editOrderAddItemBtn = document.getElementById('edit-order-add-item-btn');

// Modal Ambil / Fulfill & Kurang Bayar
const fulfillOrderModal = document.getElementById('fulfill-order-modal');
const fulfillCustomerName = document.getElementById('fulfill-customer-name');
const fulfillTotalAmount = document.getElementById('fulfill-total-amount');
const fulfillItemsDetails = document.getElementById('fulfill-items-details');
const fulfillPayCash = document.getElementById('fulfill-pay-cash');
const fulfillPayQris = document.getElementById('fulfill-pay-qris');
const fulfillPayDebt = document.getElementById('fulfill-pay-debt');
const fulfillClose = document.getElementById('fulfill-close');
const fulfillPaidCash = document.getElementById('fulfill-paid-cash');
const fulfillPartialMethod = document.getElementById('fulfill-partial-method');
const fulfillDebtRemaining = document.getElementById('fulfill-debt-remaining');
const fulfillPayPartial = document.getElementById('fulfill-pay-partial');

// DOM Elements - STOK
const tabStockBtn = document.getElementById('tab-stock-btn');
const sectionStock = document.getElementById('section-stock');
const simDateFilter = document.getElementById('sim-date-filter');
const stockForm = document.getElementById('stock-form');
const stockWeightInput = document.getElementById('stock-weight-input');
const stockBudgetInput = document.getElementById('stock-budget-input');
const stockNoteInput = document.getElementById('stock-note-input');
const salaryForm = document.getElementById('salary-form');
const stockHistoryRows = document.getElementById('stock-history-rows');

// DOM Elements - Sisa Stok Belum Terjual
const remainingStockForm = document.getElementById('remaining-stock-form');

// DOM Elements - Gaji Karyawan Inputs
const salaryLemburDadan = document.getElementById('salary-lembur-dadan');
const salaryLemburRafli = document.getElementById('salary-lembur-rafli');
const salaryLemburHadad = document.getElementById('salary-lembur-hadad');
const salaryDwName = document.getElementById('salary-dw-name');
const salaryDwBase = document.getElementById('salary-dw-base');
const salaryDwLembur = document.getElementById('salary-dw-lembur');
const salaryNoteInput = document.getElementById('salary-note-input');

// DOM Elements - Forms & Filters
const kiosExpenseForm = document.getElementById('kios-expense-form');

const tabKasirBtn = document.getElementById('tab-kasir-btn');
const tabPesananBtn = document.getElementById('tab-pesanan-btn');
const tabKasbonBtn = document.getElementById('tab-kasbon-btn');
const tabLaporanBtn = document.getElementById('tab-laporan-btn');

// DOM Elements - Menu Baru 1: Buku Utang
const tabUtangBtn = document.getElementById('tab-utang-btn');
const sectionUtang = document.getElementById('section-utang');
const utangForm = document.getElementById('utang-form');
const utangFilterUnpaid = document.getElementById('utang-filter-unpaid');
const utangFilterPaid = document.getElementById('utang-filter-paid');

const sectionKasir = document.getElementById('section-kasir');
const sectionPesanan = document.getElementById('section-pesanan');
const sectionKasbon = document.getElementById('section-kasbon');
const sectionLaporan = document.getElementById('section-laporan');

const filterAllBtn = document.getElementById('filter-all-btn');
const filterKonsumenBtn = document.getElementById('filter-konsumen-btn');
const filterPegawaiBtn = document.getElementById('filter-pegawai-btn');

const orderFilterPending = document.getElementById('order-filter-pending');
const orderFilterCompleted = document.getElementById('order-filter-completed');
const orderFilterAll = document.getElementById('order-filter-all');

const reportDateFilter = document.getElementById('report-date-filter');
const resetDateFilterBtn = document.getElementById('reset-date-filter-btn');
const exportReportWaBtn = document.getElementById('export-report-wa-btn');

// DOM Tombol Sinkronisasi ke Google Sheets
const syncGsheetBtn = document.getElementById('sync-gsheet-btn');

// DOM Kalkulator Melayang
const toggleCalcBtn = document.getElementById('toggle-calc-btn');
const floatingCalc = document.getElementById('floating-calc');
const closeCalcBtn = document.getElementById('close-calc-btn');
const calcDisplay = document.getElementById('calc-display');

// --- ENGINE INPUT NOMINAL SHORTHAND & REAL-TIME DOT FORMATTER ---

function parseNominalInput(valStr) {
  if (!valStr) return 0;
  let cleanStr = valStr.toString().replace(/\./g, '').trim();
  let parsedNum = parseFloat(cleanStr) || 0;

  // Fitur Cerdas Singkatan Ribuan (Shorthand):
  // Jika nilai di bawah 10.000 (misal mengetik 500 atau 100), otomatis dikalikan 1.000
  if (parsedNum > 0 && parsedNum < 10000) {
    parsedNum = parsedNum * 1000;
  }
  return parsedNum;
}

function formatNominalToInput(val) {
  if (val === undefined || val === null || isNaN(val) || val === 0) return '';
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function setupShorthandNominalInput(inputEl) {
  if (!inputEl) return;

  // Ubah tipe input menjadi text agar dapat mendukung penulisan titik pemisah ribuan secara visual
  inputEl.type = 'text';

  inputEl.addEventListener('input', (e) => {
    let selectionStart = e.target.selectionStart;
    let value = e.target.value.replace(/\D/g, ''); // Ambil angka saja
    if (value) {
      let formatted = value.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      let dotsBefore = (
        e.target.value.substring(0, selectionStart).match(/\./g) || []
      ).length;
      e.target.value = formatted;
      let dotsAfter = (
        e.target.value.substring(0, selectionStart).match(/\./g) || []
      ).length;
      let cursorDiff = dotsAfter - dotsBefore;
      e.target.setSelectionRange(
        selectionStart + cursorDiff,
        selectionStart + cursorDiff
      );
    } else {
      e.target.value = '';
    }
  });

  inputEl.addEventListener('blur', () => {
    let valStr = inputEl.value.replace(/\./g, '').trim();
    let parsedNum = parseFloat(valStr);
    if (!isNaN(parsedNum) && parsedNum > 0) {
      if (parsedNum < 10000) {
        parsedNum = parsedNum * 1000;
      }
      inputEl.value = parsedNum
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    }
  });
}

function parseWeightInput(valStr) {
  if (!valStr) return 0;
  let cleanStr = valStr.toString().replace(/,/g, '.').trim();
  return parseFloat(cleanStr) || 0;
}

// --- FORMATTER BAHASA INDONESIA ---

function formatNumberId(num, decimals = null) {
  if (num === null || isNaN(num) || num === undefined) return '0';
  let parsedNum = parseFloat(num);
  if (decimals !== null) {
    parsedNum = parseFloat(parsedNum.toFixed(decimals));
  }
  let parts = parsedNum.toString().split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  if (parts[1]) {
    return parts[0] + ',' + parts[1];
  }
  return parts[0];
}

function formatRupiah(num) {
  return 'Rp ' + formatNumberId(Math.round(num));
}

// --- HELPER WAKTU ---

function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTomorrowDateString() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatIndonesiaDateTime(isoString, includeTime = true) {
  if (!isoString) return '-';
  const dateObj = new Date(isoString);

  const dateStr = dateObj.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  if (!includeTime) return dateStr;

  const timeStr = dateObj.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return `${dateStr}, ${timeStr}`;
}

function formatIndonesiaSimpleDate(dateString) {
  if (!dateString) return '-';
  const parts = dateString.split('-');
  if (parts.length !== 3) return dateString;
  const dateObj = new Date(parts[0], parts[1] - 1, parts[2]);
  return dateObj.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function isSameDay(isoString, filterDateStr) {
  if (!filterDateStr) return true;
  const d = new Date(isoString);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}` === filterDateStr;
}

// --- KALKULATOR MELAYANG ENGINE ---

function handleCalcPress(val) {
  if (val === 'C') {
    calcInput = '';
  } else if (val === '=') {
    try {
      let sanitized = calcInput.replace(/x/g, '*').replace(/:/g, '/');
      let res = eval(sanitized);
      if (res === undefined || isNaN(res)) {
        calcInput = 'Error';
      } else {
        calcInput = Number(res.toFixed(4)).toString();
      }
    } catch (e) {
      calcInput = 'Error';
    }
  } else {
    if (calcInput === 'Error') calcInput = '';
    calcInput += val;
  }
  updateCalcDisplay();
}

function updateCalcDisplay() {
  if (calcDisplay) {
    calcDisplay.value = calcInput || '0';
  }
}

if (toggleCalcBtn && floatingCalc) {
  toggleCalcBtn.addEventListener('click', () => {
    floatingCalc.classList.toggle('hidden');
  });
}

if (closeCalcBtn && floatingCalc) {
  closeCalcBtn.addEventListener('click', () => {
    floatingCalc.classList.add('hidden');
  });
}

document.querySelectorAll('.calc-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const val = btn.getAttribute('data-val');
    handleCalcPress(val);
  });
});

// --- ENGINE REKAP STATS BUKU KAS & KASBON ---
function updateKasbonTabStats() {
  const activeDebtsTotal = debts
    .filter((d) => d.status === 'belum')
    .reduce((sum, d) => sum + d.amount, 0);
  const todayStr = getTodayDateString();
  const todayExpensesTotal = expenses
    .filter((exp) => isSameDay(exp.isoDate, todayStr))
    .reduce((sum, e) => sum + e.amount, 0);

  const totalActiveEl = document.getElementById('kasbon-total-active');
  const totalExpensesTodayEl = document.getElementById(
    'kasbon-total-expenses-today'
  );

  if (totalActiveEl) totalActiveEl.innerText = formatRupiah(activeDebtsTotal);
  if (totalExpensesTodayEl)
    totalExpensesTodayEl.innerText = formatRupiah(todayExpensesTotal);
}

// --- CENTRAL KASBON CONSOLIDATION ENGINE ---
function addOrUpdateDebt(type, name, amount, note, customDateStr = null) {
  const cleanName = name.trim().toLowerCase();

  // 1. Ambil jam, menit, dan detik saat ini secara real-time
  const now = new Date();
  const jam = String(now.getHours()).padStart(2, '0');
  const menit = String(now.getMinutes()).padStart(2, '0');
  const detik = String(now.getSeconds()).padStart(2, '0');
  const waktuAktif = `T${jam}:${menit}:${detik}`;

  // 2. Gabungkan tanggal pilihan dengan waktu aktual saat ini
  const isoDateString = customDateStr
    ? new Date(customDateStr + waktuAktif).toISOString()
    : now.toISOString();

  // Jika diinput secara langsung dengan tanggal custom, hindari penggabungan agar data terpisah rapi
  if (customDateStr) {
    debts.push({
      id: Date.now() + Math.random(),
      isoDate: isoDateString,
      type: type,
      name: name.trim(),
      amount: amount,
      note: note,
      status: 'belum',
    });
  } else {
    // Logic penggabungan otomatis dari kasir dipertahankan jika pencatatan berjalan real-time hari ini
    const existingIndex = debts.findIndex(
      (d) =>
        d.status === 'belum' &&
        d.type === type &&
        d.name.trim().toLowerCase() === cleanName
    );

    if (existingIndex !== -1) {
      debts[existingIndex].amount += amount;
      debts[existingIndex].note = `${debts[existingIndex].note} | ${note}`;
      debts[existingIndex].isoDate = isoDateString;
    } else {
      debts.push({
        id: Date.now() + Math.random(),
        isoDate: isoDateString,
        type: type,
        name: name.trim(),
        amount: amount,
        note: note,
        status: 'belum',
      });
    }
  }

  localStorage.setItem('ib_debts', JSON.stringify(debts));
  updateKasbonTabStats();
}

// --- CALCULATE DAILY SALARY ---
function getDailySalaryTotal(dateStr) {
  const salaryEntry = salaries.find((s) => s.date === dateStr);
  const baseSalaryTotal = 105000 * 3; // Dadan, Rafli, Hadad tetap 105k (105k * 3 = 315k)
  if (salaryEntry) {
    const permanentOvertime =
      (salaryEntry.dadanLembur || 0) +
      (salaryEntry.rafliLembur || 0) +
      (salaryEntry.hadadLembur || 0);
    const dwTotal = (salaryEntry.dwBase || 0) + (salaryEntry.dwLembur || 0);
    return baseSalaryTotal + permanentOvertime + dwTotal;
  }
  return baseSalaryTotal;
}

// --- SINKRONISASI KE GOOGLE SHEETS ---
async function syncToGoogleSheets() {
  if (!SCRIPT_URL) {
    alert('URL Web App Google Script belum dideklarasikan!');
    return;
  }

  const originalText = syncGsheetBtn.innerHTML;
  syncGsheetBtn.disabled = true;
  syncGsheetBtn.innerHTML = '<span>⏳</span> Mengirim...';

  // Menyusun payload dengan menyertakan metadata harga aktif kategori untuk mempermudah kalkulasi sisa stok
  const payload = {
    sales: sales,
    expenses: expenses,
    debts: debts,
    orders: orders,
    stocks: stocks,
    salaries: salaries,
    remainingStocks: remainingStocks,
    subscribers: subscribers,
    utang: utangList, // Mengirim data Buku Utang Baru ke Sheets
    categories: categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      unit: cat.unit,
      price: getCategoryPrice(cat),
    })),
  };

  try {
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const result = await response.json();
      if (result.status === 'success') {
        alert(
          'Sinkronisasi Berhasil!\nSeluruh data kasir & utang Anda telah diperbarui ke Google Sheets.'
        );
      } else {
        alert(
          'Gagal Sinkronisasi:\n' +
            (result.message || 'Respons error tidak dikenal.')
        );
      }
    } else {
      alert('Data terkirim!\nSilakan periksa lembar kerja Google Sheets Anda.');
    }
  } catch (error) {
    console.error('Error Sinkronisasi:', error);
    alert('Koneksi Gagal!\nPastikan Anda terhubung ke internet.');
  } finally {
    syncGsheetBtn.disabled = false;
    syncGsheetBtn.innerHTML = originalText;
  }
}

if (syncGsheetBtn) {
  syncGsheetBtn.addEventListener('click', syncToGoogleSheets);
}

// --- NAVIGATION SWITCHER ---
function switchTab(tab) {
  activeTab = tab;
  [
    tabKasirBtn,
    tabPesananBtn,
    tabKasbonBtn,
    tabUtangBtn, // Added
    tabStockBtn,
    tabLaporanBtn,
  ].forEach((btn) => {
    if (btn) {
      btn.className =
        'px-5 py-2.5 rounded-xl font-bold text-sm bg-primary hover:bg-teal-600 text-white transition';
    }
  });
  sectionKasir.classList.add('hidden');
  sectionPesanan.classList.add('hidden');
  sectionKasbon.classList.add('hidden');
  if (sectionUtang) sectionUtang.classList.add('hidden'); // Added
  sectionStock.classList.add('hidden');
  sectionLaporan.classList.add('hidden');

  if (tab === 'kasir') {
    tabKasirBtn.className =
      'px-5 py-2.5 rounded-xl font-bold text-sm bg-white text-primary shadow-sm transition';
    sectionKasir.classList.remove('hidden');
  } else if (tab === 'pesanan') {
    tabPesananBtn.className =
      'px-5 py-2.5 rounded-xl font-bold text-sm bg-white text-primary shadow-sm transition';
    sectionPesanan.classList.remove('hidden');
    renderOrders();
  } else if (tab === 'kasbon') {
    tabKasbonBtn.className =
      'px-5 py-2.5 rounded-xl font-bold text-sm bg-white text-primary shadow-sm transition';
    sectionKasbon.classList.remove('hidden');
    renderDebts();
    renderExpenses();
    updateKasbonTabStats();
  } else if (tab === 'utang') { // Added
    if (tabUtangBtn) {
      tabUtangBtn.className =
        'px-5 py-2.5 rounded-xl font-bold text-sm bg-white text-primary shadow-sm transition';
    }
    if (sectionUtang) sectionUtang.classList.remove('hidden');
    renderUtang();
  } else if (tab === 'stock') {
    tabStockBtn.className =
      'px-5 py-2.5 rounded-xl font-bold text-sm bg-white text-primary shadow-sm transition';
    sectionStock.classList.remove('hidden');
    renderStockAndSimulation();
    updateRemainingStockUI();
  } else if (tab === 'laporan') {
    tabLaporanBtn.className =
      'px-5 py-2.5 rounded-xl font-bold text-sm bg-white text-primary shadow-sm transition';
    sectionLaporan.classList.remove('hidden');
    renderLaporan();
  }
}

tabKasirBtn.addEventListener('click', () => switchTab('kasir'));
tabPesananBtn.addEventListener('click', () => switchTab('pesanan'));
tabKasbonBtn.addEventListener('click', () => switchTab('kasbon'));
if (tabUtangBtn) tabUtangBtn.addEventListener('click', () => switchTab('utang')); // Added
tabStockBtn.addEventListener('click', () => switchTab('stock'));
tabLaporanBtn.addEventListener('click', () => switchTab('laporan'));

// --- LOGIKA HARGA & TIMBANGAN (TAB KASIR) ---
function getCategoryPrice(cat) {
  if (cat.type === 'fixed') return cat.price;
  return basePrice + cat.offset;
}

function renderCategories() {
  categoryGrid.innerHTML = '';
  categories.forEach((cat) => {
    const price = getCategoryPrice(cat);
    const isSelected = cat.id === selectedCategoryId;

    const btn = document.createElement('button');
    btn.className = `p-4 rounded-xl text-left border-2 transition ${
      isSelected
        ? 'border-primary bg-sky-50 text-dark shadow-sm'
        : 'border-slate-100 bg-white text-slate-600 hover:border-slate-300'
    }`;

    btn.innerHTML = `
      <p class="font-bold text-sm">${cat.name}</p>
      <p class="text-xs font-black text-primary mt-1">${formatRupiah(price)}/${
      cat.unit
    }</p>
    `;

    btn.addEventListener('click', () => {
      selectedCategoryId = cat.id;
      renderCategories();
      updateInputPanel();
    });
    categoryGrid.appendChild(btn);
  });
}

basePriceInput.addEventListener('input', (e) => {
  basePrice = parseNominalInput(e.target.value);
  localStorage.setItem('ib_base_price', basePrice);
  renderCategories();
});

if (modeWeightBtn && modeNominalBtn) {
  modeWeightBtn.addEventListener('click', () => {
    activeInputMode = 'weight';
    modeWeightBtn.className =
      'w-1/2 py-2.5 rounded-lg font-bold text-xs bg-primary text-white shadow-sm transition';
    modeNominalBtn.className =
      'w-1/2 py-2.5 rounded-lg font-bold text-xs text-slate-600 hover:bg-slate-200 transition';
    updateInputPanel();
  });

  modeNominalBtn.addEventListener('click', () => {
    activeInputMode = 'nominal';
    modeNominalBtn.className =
      'w-1/2 py-2.5 rounded-lg font-bold text-xs bg-primary text-white shadow-sm transition';
    modeWeightBtn.className =
      'w-1/2 py-2.5 rounded-lg font-bold text-xs text-slate-600 hover:bg-slate-200 transition';
    updateInputPanel();
  });
}

function updateInputPanel() {
  const category = categories.find((c) => c.id === selectedCategoryId);
  const label = document.getElementById('input-unit-label');
  const quickContainer = document.getElementById('quick-input-buttons');

  specialPriceInput.value = '';
  weightInput.value = '';

  if (activeInputMode === 'nominal') {
    label.innerText = 'Input Nominal Uang (Rp)';
    weightInput.placeholder = 'Contoh: 20.000 atau 100';

    quickContainer.innerHTML = `
      <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition text-xs" data-val="5000">+5rb</button>
      <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition text-xs" data-val="10000">+10rb</button>
      <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition text-xs" data-val="20000">+20rb</button>
      <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition text-xs" data-val="50000">+50rb</button>
      <button id="weight-clear" class="bg-red-50 text-red-600 hover:bg-red-100 py-3 rounded-lg font-bold transition text-xs">Reset</button>
    `;
  } else {
    if (category.unit === 'pcs') {
      label.innerText = 'Input Jumlah (Pcs)';
      weightInput.placeholder = '0';

      quickContainer.innerHTML = `
        <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition" data-val="1">+1</button>
        <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition" data-val="5">+5</button>
        <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition" data-val="10">+10</button>
        <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition" data-val="20">+20</button>
        <button id="weight-clear" class="bg-red-50 text-red-600 hover:bg-red-100 py-3 rounded-lg font-bold transition">Reset</button>
      `;
    } else {
      label.innerText = 'Input Berat (Kg)';
      weightInput.placeholder = '0.00';

      quickContainer.innerHTML = `
        <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition text-xs" data-val="0.25">1/4 kg</button>
        <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition text-xs" data-val="0.5">+0,5</button>
        <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition text-xs" data-val="0.75">3/4 kg</button>
        <button class="weight-quick bg-slate-100 hover:bg-slate-200 text-slate-800 py-3 rounded-lg font-bold transition text-xs" data-val="1">+1,0</button>
        <button id="weight-clear" class="bg-red-50 text-red-600 hover:bg-red-100 py-3 rounded-lg font-bold transition text-xs">Reset</button>
      `;
    }
  }

  // Bind Event Listeners ke Tombol Cepat
  document.querySelectorAll('.weight-quick').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (activeInputMode === 'nominal') {
        let current = parseNominalInput(weightInput.value) || 0;
        let add = parseFloat(btn.getAttribute('data-val'));
        let finalVal = current + add;
        weightInput.value = finalVal
          .toString()
          .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      } else {
        let current = parseWeightInput(weightInput.value) || 0;
        let add = parseFloat(btn.getAttribute('data-val'));
        if (category.unit === 'pcs') {
          weightInput.value = Math.round(current + add);
        } else {
          weightInput.value = formatNumberId(current + add);
        }
      }
    });
  });

  document.getElementById('weight-clear').addEventListener('click', () => {
    weightInput.value = '';
  });
}

// Listener Pemformatan Titik Pemisah Ribuan Real-Time Tanpa Jumping Cursor (Khusus Nominal Kasir)
weightInput.addEventListener('input', (e) => {
  if (activeInputMode === 'nominal') {
    let selectionStart = e.target.selectionStart;
    let value = e.target.value.replace(/\D/g, ''); // Ambil angka saja
    if (value) {
      let formatted = value.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      let dotsBefore = (
        e.target.value.substring(0, selectionStart).match(/\./g) || []
      ).length;
      e.target.value = formatted;
      let dotsAfter = (
        e.target.value.substring(0, selectionStart).match(/\./g) || []
      ).length;
      let cursorDiff = dotsAfter - dotsBefore;
      e.target.setSelectionRange(
        selectionStart + cursorDiff,
        selectionStart + cursorDiff
      );
    } else {
      e.target.value = '';
    }
  }
});

// --- KERANJANG BELANJA (NOTA HITUNGAN) ---
function updateCartUI() {
  cartItemsContainer.innerHTML = '';
  let total = 0;

  if (cart.length === 0) {
    cartItemsContainer.innerHTML =
      '<p class="text-center text-slate-400 py-8 text-sm">Belum ada timbangan dimasukkan</p>';
    cartTotalEl.innerText = 'Rp 0';
    return;
  }

  cart.forEach((item, index) => {
    total += item.total;
    const div = document.createElement('div');
    div.className =
      'flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100 text-sm';

    const isSpecialText = item.isSpecial
      ? `<span class="bg-amber-100 text-amber-800 text-[10px] px-1.5 py-0.5 rounded font-bold">Spesial</span>`
      : '';

    const normalPriceCrossed = item.isSpecial
      ? `<span class="line-through text-slate-400 mr-1">${formatRupiah(
          item.normalPrice
        )}</span>`
      : '';

    const isNominalText = item.isNominal
      ? `<span class="bg-sky-100 text-sky-800 text-[10px] px-1.5 py-0.5 rounded font-bold">Nominal</span>`
      : '';

    div.innerHTML = `
      <div>
        <p class="font-bold text-dark flex items-center gap-1.5">
          ${item.name} ${isSpecialText} ${isNominalText}
        </p>
        <p class="text-xs text-slate-500 mt-0.5">
          ${formatNumberId(item.weight)} ${
      item.unit
    } x ${normalPriceCrossed}${formatRupiah(item.price)}
        </p>
      </div>
      <div class="flex items-center gap-3">
        <span class="font-black text-primary">${formatRupiah(item.total)}</span>
        <button class="text-red-500 font-bold text-xs hover:text-red-700" data-index="${index}">✖</button>
      </div>
    `;

    div.querySelector('button').addEventListener('click', () => {
      cart.splice(index, 1);
      saveCart();
      updateCartUI();
    });

    cartItemsContainer.appendChild(div);
  });

  cartTotalEl.innerText = formatRupiah(total);
}

function saveCart() {
  localStorage.setItem('ib_cart', JSON.stringify(cart));
}

addToCartBtn.addEventListener('click', () => {
  const category = categories.find((c) => c.id === selectedCategoryId);
  const rawValue = weightInput.value.trim();

  if (!rawValue) {
    alert(
      activeInputMode === 'nominal'
        ? 'Harap isi nominal uang rupiah terlebih dahulu!'
        : category.unit === 'pcs'
        ? 'Harap isi jumlah pcs ati terlebih dahulu!'
        : 'Harap isi timbangan berat ayam terlebih dahulu!'
    );
    return;
  }

  const normalPrice = getCategoryPrice(category);
  const customPrice = parseNominalInput(specialPriceInput.value);

  const isSpecial = !isNaN(customPrice) && customPrice > 0;
  const finalPrice = isSpecial ? customPrice : normalPrice;

  let weight = 0;
  let total = 0;

  if (activeInputMode === 'nominal') {
    // Mode Pembelian Nominal (Membeli berdasarkan Rupiah + Fitur Shorthand)
    let parsedNominal = parseNominalInput(rawValue);
    if (parsedNominal <= 0) {
      alert('Harap isi nominal uang rupiah yang valid!');
      return;
    }
    total = Math.round(parsedNominal);
    weight = parseFloat((total / finalPrice).toFixed(3)); // Menghitung berat proporsional
  } else {
    // Mode Timbangan Kg/Pcs biasa
    let parsedWeight = parseWeightInput(rawValue);
    if (parsedWeight <= 0) {
      alert('Harap isi timbangan/jumlah yang valid!');
      return;
    }
    weight = parsedWeight;
    total = Math.round(weight * finalPrice);
  }

  cart.push({
    id: Date.now(),
    name: category.name,
    price: finalPrice,
    weight: weight,
    total: total,
    unit: category.unit,
    isSpecial: isSpecial,
    normalPrice: normalPrice,
    isNominal: activeInputMode === 'nominal',
  });

  saveCart();
  updateCartUI();

  weightInput.value = '';
  specialPriceInput.value = '';
});

clearCartBtn.addEventListener('click', () => {
  if (confirm('Yakin ingin menghapus seluruh hitungan transaksi ini?')) {
    cart = [];
    saveCart();
    updateCartUI();
  }
});

function getCartGrandTotal() {
  return cart.reduce((sum, item) => sum + item.total, 0);
}

// --- CHECKOUT 1: SIMPAN LUNAS (CASH) ---
checkoutCashBtn.addEventListener('click', () => {
  if (cart.length === 0) {
    alert('Keranjang belanja kosong!');
    return;
  }

  const total = getCartGrandTotal();
  const detail = cart
    .map((item) => `${item.name} (${formatNumberId(item.weight)}${item.unit})`)
    .join(', ');

  const transaction = {
    id: Date.now(),
    isoDate: new Date().toISOString(),
    detail: detail,
    method: 'Cash',
    total: total,
  };

  sales.push(transaction);
  localStorage.setItem('ib_sales', JSON.stringify(sales));

  cart = [];
  saveCart();
  updateCartUI();
  alert('Transaksi cash berhasil disimpan!');
});

// --- CHECKOUT 1.5: SIMPAN LUNAS (QRIS) ---
checkoutQrisBtn.addEventListener('click', () => {
  if (cart.length === 0) {
    alert('Keranjang belanja kosong!');
    return;
  }

  const total = getCartGrandTotal();
  const detail = cart
    .map((item) => `${item.name} (${formatNumberId(item.weight)}${item.unit})`)
    .join(', ');

  const transaction = {
    id: Date.now(),
    isoDate: new Date().toISOString(),
    detail: detail,
    method: 'QRIS',
    total: total,
  };

  sales.push(transaction);
  localStorage.setItem('ib_sales', JSON.stringify(sales));

  cart = [];
  saveCart();
  updateCartUI();
  alert('Transaksi QRIS berhasil disimpan!');
});

// --- CHECKOUT 2: SIMPAN JADI KASBON KONSUMEN ---
checkoutDebtTrigger.addEventListener('click', () => {
  if (cart.length === 0) {
    alert('Keranjang belanja kosong!');
    return;
  }
  debtModal.classList.remove('hidden');
  debtCustomerName.focus();
});

debtModalCancel.addEventListener('click', () => {
  debtModal.classList.add('hidden');
});

debtModalConfirm.addEventListener('click', () => {
  const name = debtCustomerName.value.trim();
  if (!name) {
    alert('Harap isi nama pelanggan terlebih dahulu!');
    return;
  }

  const amount = getCartGrandTotal();
  const note = debtCustomerNote.value.trim() || 'Kasbon Belanjaan Ayam';

  addOrUpdateDebt('konsumen', name, amount, note);

  cart = [];
  saveCart();
  updateCartUI();

  debtCustomerName.value = '';
  debtCustomerNote.value = '';
  debtModal.classList.add('hidden');
  alert('Kasbon Konsumen berhasil dicatat!');
});

// --- SYSTEM ENGINE - DAFTAR LANGGANAN ---
function renderSubscribers() {
  if (!subscribersListItems) return;
  subscribersListItems.innerHTML = '';

  if (subscribers.length === 0) {
    subscribersListItems.innerHTML =
      '<p class="text-[11px] text-slate-400">Belum ada data langganan tersimpan.</p>';
    return;
  }

  subscribers.forEach((sub, idx) => {
    const div = document.createElement('div');
    div.className =
      'inline-flex items-center bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-bold shadow-sm gap-2';
    div.innerHTML = `
      <button type="button" class="sub-select-btn text-slate-800 hover:text-primary text-left focus:outline-none">${sub}</button>
      <button type="button" class="sub-delete-btn text-rose-500 hover:text-rose-700 font-bold focus:outline-none">×</button>
    `;

    div.querySelector('.sub-select-btn').addEventListener('click', () => {
      orderCustomerName.value = sub;
      subscribersContainer.classList.add('hidden');
    });

    div.querySelector('.sub-delete-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm(`Hapus "${sub}" dari daftar langganan?`)) {
        subscribers.splice(idx, 1);
        localStorage.setItem('ib_subscribers', JSON.stringify(subscribers));
        renderSubscribers();
      }
    });

    subscribersListItems.appendChild(div);
  });
}

if (btnShowSubscribers) {
  btnShowSubscribers.addEventListener('click', () => {
    subscribersContainer.classList.toggle('hidden');
    if (!subscribersContainer.classList.contains('hidden')) {
      renderSubscribers();
    }
  });
}

if (btnAddSubscriber) {
  btnAddSubscriber.addEventListener('click', () => {
    const name = orderCustomerName.value.trim();
    if (!name) {
      alert(
        'Tulis nama pelanggan di kolom input terlebih dahulu untuk disimpan sebagai langganan!'
      );
      return;
    }

    if (subscribers.includes(name)) {
      alert('Nama pelanggan ini sudah terdaftar dalam langganan!');
      return;
    }

    subscribers.push(name);
    localStorage.setItem('ib_subscribers', JSON.stringify(subscribers));
    renderSubscribers();
    subscribersContainer.classList.remove('hidden');
    alert(`"${name}" berhasil ditambahkan ke daftar langganan!`);
  });
}

// --- CHECKOUT 3 / DIRECT: SIMPAN JADI BOOKING PESANAN ---

function populateOrderCalcCategory() {
  if (!orderCalcCategory) return;
  orderCalcCategory.innerHTML = '';
  categories.forEach((cat) => {
    const price = getCategoryPrice(cat);
    const opt = document.createElement('option');
    opt.value = cat.id;
    opt.innerText = `${cat.name} (${formatRupiah(price)}/${cat.unit})`;
    orderCalcCategory.appendChild(opt);
  });
}

if (orderCalcCategory) {
  orderCalcCategory.addEventListener('change', () => {
    const catId = orderCalcCategory.value;
    const category = categories.find((c) => c.id === catId);
    if (category) {
      if (category.unit === 'pcs') {
        orderCalcUnitLabel.innerText = 'Input Jumlah (Pcs)';
        orderCalcWeight.placeholder = '0';
        orderCalcWeight.step = '1';
      } else {
        orderCalcUnitLabel.innerText = 'Input Berat (Kg)';
        orderCalcWeight.placeholder = '0.00';
        orderCalcWeight.step = '0.01';
      }
    }
  });
}

if (orderCalcAddBtn) {
  orderCalcAddBtn.addEventListener('click', () => {
    const catId = orderCalcCategory.value;
    const category = categories.find((c) => c.id === catId);
    const weight = parseFloat(orderCalcWeight.value);

    if (!weight || weight <= 0) {
      alert(
        category.unit === 'pcs'
          ? 'Harap isi jumlah pcs terlebih dahulu!'
          : 'Harap isi berat terlebih dahulu!'
      );
      return;
    }

    const normalPrice = getCategoryPrice(category);
    const customPrice = parseNominalInput(orderCalcSpecialPrice.value);
    const isSpecial = !isNaN(customPrice) && customPrice > 0;
    const finalPrice = isSpecial ? customPrice : normalPrice;
    const total = Math.round(weight * finalPrice);

    orderModalCart.push({
      id: Date.now() + Math.random(),
      name: category.name,
      price: finalPrice,
      weight: weight,
      total: total,
      unit: category.unit,
      isSpecial: isSpecial,
      normalPrice: normalPrice,
    });

    orderCalcTopic = '';
    orderCalcWeight.value = '';
    orderCalcSpecialPrice.value = '';

    renderOrderModalCart();
  });
}

function renderOrderModalCart() {
  orderCartItems.innerHTML = '';
  let total = 0;

  if (orderModalCart.length === 0) {
    orderCartItems.innerHTML =
      '<p class="text-center text-slate-400 py-8 text-xs">Belum ada rincian ayam dimasukkan</p>';
    orderCartTotal.innerText = 'Rp 0';
    return;
  }

  orderModalCart.forEach((item, index) => {
    total += item.total;
    const div = document.createElement('div');
    div.className =
      'flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs';

    const isSpecialText = item.isSpecial
      ? `<span class="bg-amber-100 text-amber-800 text-[9px] px-1.5 py-0.5 rounded font-bold">Spesial</span>`
      : '';

    const normalPriceCrossed = item.isSpecial
      ? `<span class="line-through text-slate-400 mr-1">${formatRupiah(
          item.normalPrice
        )}</span>`
      : '';

    div.innerHTML = `
      <div>
        <p class="font-bold text-dark flex items-center gap-1.5">
          ${item.name} ${isSpecialText}
        </p>
        <p class="text-[11px] text-slate-500 mt-0.5">
          ${formatNumberId(item.weight)} ${
      item.unit
    } x ${normalPriceCrossed}${formatRupiah(item.price)}
        </p>
      </div>
      <div class="flex items-center gap-3">
        <span class="font-black text-primary">${formatRupiah(item.total)}</span>
        <button class="text-red-500 font-bold text-[11px] hover:text-red-700" data-index="${index}">✖</button>
      </div>
    `;

    div.querySelector('button').addEventListener('click', () => {
      orderModalCart.splice(index, 1);
      renderOrderModalCart();
    });

    orderCartItems.appendChild(div);
  });

  orderCartTotal.innerText = formatRupiah(total);
}

checkoutOrderTrigger.addEventListener('click', () => {
  if (cart.length === 0) {
    alert('Timbang ayam dulu baru disimpan sebagai pesanan!');
    return;
  }

  document.getElementById('order-modal-title').innerText =
    'Simpan Booking Pesanan (Dari Kasir)';
  orderCustomerName.value = '';
  orderNoteInput.value = '';
  orderDpInput.value = '';
  orderDpMethod.value = 'Cash';
  orderPickupDate.value = getTomorrowDateString();

  orderModalCart = JSON.parse(JSON.stringify(cart));
  orderModalOpenedFromCashier = true;

  populateOrderCalcCategory();
  renderOrderModalCart();

  if (subscribersContainer) subscribersContainer.classList.add('hidden');
  orderModal.classList.remove('hidden');
  orderCustomerName.focus();
});

if (directOrderCreateBtn) {
  directOrderCreateBtn.addEventListener('click', () => {
    document.getElementById('order-modal-title').innerText =
      'Buat Pesanan Baru';
    orderCustomerName.value = '';
    orderNoteInput.value = '';
    orderDpInput.value = '';
    orderDpMethod.value = 'Cash';
    orderPickupDate.value = getTomorrowDateString();

    orderModalCart = [];
    orderModalOpenedFromCashier = false;

    populateOrderCalcCategory();
    renderOrderModalCart();

    if (subscribersContainer) subscribersContainer.classList.add('hidden');
    orderModal.classList.remove('hidden');
    orderCustomerName.focus();
  });
}

orderModalCancel.addEventListener('click', () => {
  orderModal.classList.add('hidden');
  if (subscribersContainer) subscribersContainer.classList.add('hidden');
});
if (orderModalClose) {
  orderModalClose.addEventListener('click', () => {
    orderModal.classList.add('hidden');
    if (subscribersContainer) subscribersContainer.classList.add('hidden');
  });
}

orderModalConfirm.addEventListener('click', () => {
  const name = orderCustomerName.value.trim();
  const date = orderPickupDate.value;
  const dpPaid = parseNominalInput(orderDpInput.value) || 0;
  const dpMethodVal = orderDpMethod.value;

  if (!name) {
    alert('Tulis nama pemesan terlebih dahulu!');
    return;
  }
  if (!date) {
    alert('Pilih tanggal rencana pengambilan pesanan!');
    return;
  }
  if (orderModalCart.length === 0) {
    alert('Daftar item belanja pesanan/booking masih kosong!');
    return;
  }

  const total = orderModalCart.reduce((sum, item) => sum + item.total, 0);
  const note = orderNoteInput.value.trim() || '';

  if (dpPaid > total) {
    alert('Nominal uang muka (DP) tidak boleh melebihi total belanja!');
    return;
  }

  orders.push({
    id: Date.now(),
    isoDate: new Date().toISOString(),
    pickupDate: date,
    customerName: name,
    items: [...orderModalCart],
    total: total,
    dpPaid: dpPaid,
    dpMethod: dpMethodVal,
    note: note,
    status: 'pending',
  });

  if (dpPaid > 0) {
    sales.push({
      id: Date.now() + 1,
      isoDate: new Date().toISOString(),
      detail: `Uang Muka / DP Booking - ${name}`,
      method: dpMethodVal,
      total: dpPaid,
    });
    localStorage.setItem('ib_sales', JSON.stringify(sales));
  }

  localStorage.setItem('ib_orders', JSON.stringify(orders));

  if (orderModalOpenedFromCashier) {
    cart = [];
    saveCart();
    updateCartUI();
  }

  orderCustomerName.value = '';
  orderNoteInput.value = '';
  orderDpInput.value = '';
  orderModal.classList.add('hidden');
  if (subscribersContainer) subscribersContainer.classList.add('hidden');

  if (activeTab === 'pesanan') {
    renderOrders();
  }
  alert(
    `Pesanan atas nama ${name} berhasil dibooking untuk tanggal ${formatIndonesiaSimpleDate(
      date
    )}!`
  );
});

// --- INPUT KASBON PEGAWAI & PENGELUARAN OPERASIONAL ---

kiosExpenseForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('expense-name').value.trim();
  const amount = parseNominalInput(
    document.getElementById('expense-amount').value
  );
  const note = document.getElementById('expense-note').value.trim() || '';

  if (!name || !amount) return;

  expenses.push({
    id: Date.now(),
    isoDate: new Date().toISOString(),
    name: name,
    amount: amount,
    note: note,
  });

  localStorage.setItem('ib_expenses', JSON.stringify(expenses));

  kiosExpenseForm.reset();
  renderExpenses();
  updateKasbonTabStats();
  alert('Pengeluaran operasional berhasil disimpan!');
});

// --- INPUT KASBON SECARA LANGSUNG (FITUR BARU 2) ---
const directDebtForm = document.getElementById('direct-debt-form');
if (directDebtForm) {
  // Set default input tanggal kasbon langsung ke hari ini saat reload
  const directDebtDateEl = document.getElementById('direct-debt-date');
  if (directDebtDateEl) {
    directDebtDateEl.value = getTodayDateString();
  }

  directDebtForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('direct-debt-name').value.trim();
    const type = document.getElementById('direct-debt-type').value;
    const dateVal = document.getElementById('direct-debt-date').value;
    const amount = parseNominalInput(document.getElementById('direct-debt-amount').value);
    const note = document.getElementById('direct-debt-note').value.trim() || 'Kasbon Langsung';

    if (!name || !amount || !dateVal) return;

    // Memasukkan data kasbon dengan parameter kustom tanggal agar dicatat spesifik berdasarkan tanggal pilihan
    addOrUpdateDebt(type, name, amount, note, dateVal);

    directDebtForm.reset();
    if (directDebtDateEl) directDebtDateEl.value = getTodayDateString();

    renderDebts();
    updateKasbonTabStats();
    if (activeTab === 'laporan') renderLaporan();
    alert('Kasbon baru berhasil disimpan secara langsung!');
  });
}

// --- RENDER DAFTAR KASBON ---
function renderDebts() {
  const rows = document.getElementById('debt-list-rows');
  rows.innerHTML = '';

  const activeDebts = debts.filter((d) => d.status === 'belum');
  const filteredDebts = activeDebts.filter((d) => {
    if (activeDebtFilter === 'konsumen') return d.type === 'konsumen';
    if (activeDebtFilter === 'pegawai') return d.type === 'pegawai';
    return true;
  });

  if (filteredDebts.length === 0) {
    rows.innerHTML = `<tr><td colspan="6" class="text-center text-slate-400 py-6">Tidak ada kasbon aktif</td></tr>`;
    return;
  }

  filteredDebts.forEach((d) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b hover:bg-slate-50 text-xs sm:text-sm';

    tr.innerHTML = `
      <td class="py-3 text-slate-500 font-medium">${formatIndonesiaDateTime(
        d.isoDate
      )}</td>
      <td class="py-3 font-bold text-dark">${d.name}</td>
      <td class="py-3">
        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
          d.type === 'konsumen'
            ? 'bg-amber-100 text-amber-800'
            : 'bg-rose-100 text-rose-800'
        }">${d.type.toUpperCase()}</span>
      </td>
      <td class="py-3 text-right font-black text-primary">${formatRupiah(
        d.amount
      )}</td>
      <td class="py-3 pl-4 text-slate-500 text-xs max-w-[150px] truncate" title="${
        d.note
      }">${d.note}</td>
      <td class="py-3 text-right">
        <button class="pay-debt-btn bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] px-2.5 py-1.5 rounded-lg font-bold shadow-sm transition" data-id="${
          d.id
        }">LUNASKAN</button>
      </td>
    `;

    tr.querySelector('.pay-debt-btn').addEventListener('click', () => {
      if (
        confirm(
          `Apakah Anda yakin kasbon atas nama "${
            d.name
          }" senilai ${formatRupiah(d.amount)} sudah lunas dibayar?`
        )
      ) {
        let payMethod = confirm(
          'Lunaskan kasbon ini dengan QRIS?\n\n(Klik OK untuk QRIS, Klik Batal untuk Cash)'
        )
          ? 'QRIS'
          : 'Cash';

        d.status = 'lunas';

        if (d.type === 'konsumen') {
          sales.push({
            id: Date.now(),
            isoDate: new Date().toISOString(),
            detail: `Pelunasan Kasbon - ${d.name}`,
            method: payMethod,
            total: d.amount,
          });
          localStorage.setItem('ib_sales', JSON.stringify(sales));
        }

        localStorage.setItem('ib_debts', JSON.stringify(debts));
        renderDebts();
        updateKasbonTabStats();
      }
    });

    rows.appendChild(tr);
  });
}

// --- RENDER DAFTAR PENGELUARAN HARI INI ---
function renderExpenses() {
  const rows = document.getElementById('expense-list-rows');
  rows.innerHTML = '';

  const todayStr = getTodayDateString();
  const todayExpenses = expenses.filter((exp) =>
    isSameDay(exp.isoDate, todayStr)
  );

  if (todayExpenses.length === 0) {
    rows.innerHTML = `<tr><td colspan="5" class="text-center text-slate-400 py-6">Belum ada pengeluaran hari ini</td></tr>`;
    return;
  }

  [...todayExpenses].reverse().forEach((exp) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b hover:bg-slate-50 text-xs sm:text-sm';

    tr.innerHTML = `
      <td class="py-3 text-slate-500 font-medium">${
        formatIndonesiaDateTime(exp.isoDate).split(',')[1]
      }</td>
      <td class="py-3 font-bold text-slate-800">${exp.name}</td>
      <td class="py-3 pl-4 text-slate-500 text-xs max-w-[200px] truncate" title="${
        exp.note
      }">${exp.note || '-'}</td>
      <td class="py-3 text-right font-black text-rose-700">${formatRupiah(
        exp.amount
      )}</td>
      <td class="py-3 text-right">
        <button class="delete-expense-btn text-red-500 hover:text-red-700 text-xs font-bold px-2 py-1" data-id="${
          exp.id
        }">Hapus</button>
      </td>
    `;

    tr.querySelector('.delete-expense-btn').addEventListener('click', () => {
      if (
        confirm(
          `Hapus catatan pengeluaran "${exp.name}" senilai ${formatRupiah(
            exp.amount
          )}?`
        )
      ) {
        expenses = expenses.filter((e) => e.id !== exp.id);
        localStorage.setItem('ib_expenses', JSON.stringify(expenses));
        renderExpenses();
        updateKasbonTabStats();
      }
    });

    rows.appendChild(tr);
  });
}

function setDebtFilter(filter) {
  activeDebtFilter = filter;
  [filterAllBtn, filterKonsumenBtn, filterPegawaiBtn].forEach(
    (btn) =>
      (btn.className =
        'px-2.5 py-1.5 bg-slate-100 text-slate-600 rounded-lg font-bold')
  );

  if (filter === 'all')
    filterAllBtn.className =
      'px-2.5 py-1.5 bg-slate-200 text-dark rounded-lg font-bold';
  if (filter === 'konsumen')
    filterKonsumenBtn.className =
      'px-2.5 py-1.5 bg-slate-200 text-dark rounded-lg font-bold';
  if (filter === 'pegawai')
    filterPegawaiBtn.className =
      'px-2.5 py-1.5 bg-slate-200 text-dark rounded-lg font-bold';

  renderDebts();
}

filterAllBtn.addEventListener('click', () => setDebtFilter('all'));
filterKonsumenBtn.addEventListener('click', () => setDebtFilter('konsumen'));
filterPegawaiBtn.addEventListener('click', () => setDebtFilter('pegawai'));

// ==================== LOGIKA FITUR PESANAN / BOOKING ====================

// Filter Berdasarkan Tanggal Pengambilan
if (orderDateFilter) {
  orderDateFilter.addEventListener('change', (e) => {
    selectedOrderFilterDate = e.target.value;
    renderOrders();
  });
}

if (orderDateResetBtn) {
  orderDateResetBtn.addEventListener('click', () => {
    orderDateFilter.value = '';
    selectedOrderFilterDate = '';
    renderOrders();
  });
}

// Aksi Ekspor WhatsApp
if (exportWaBtn) {
  exportWaBtn.addEventListener('click', () => {
    exportBookingsToWhatsApp();
  });
}

function exportBookingsToWhatsApp() {
  let pendingBookings = orders.filter((o) => o.status === 'pending');

  if (selectedOrderFilterDate) {
    pendingBookings = pendingBookings.filter(
      (o) => o.pickupDate === selectedOrderFilterDate
    );
  }

  if (pendingBookings.length === 0) {
    alert('Tidak ada pesanan aktif (Menunggu) untuk diekspor!');
    return;
  }

  pendingBookings.sort((a, b) =>
    a.customerName.localeCompare(b.customerName, 'id', { sensitivity: 'base' })
  );

  let messageText = `*REKAP DATA BOOKING IMAM BROILER*\n`;
  if (selectedOrderFilterDate) {
    messageText += `Rencana Ambil: ${formatIndonesiaSimpleDate(
      selectedOrderFilterDate
    )}\n`;
  }
  messageText += `----------------------------------------------\n\n`;

  pendingBookings.forEach((o) => {
    let totalKg = 0;
    o.items.forEach((item) => {
      if (item.unit === 'kg') {
        totalKg += item.weight;
      }
    });

    const weightString = totalKg > 0 ? ` (${formatNumberId(totalKg)}kg)` : '';

    messageText += `*${o.customerName.toLowerCase()}*${weightString}\n`;

    o.items.forEach((item) => {
      messageText += `-${item.name.toLowerCase()} (${formatNumberId(
        item.weight
      )}${item.unit})\n`;
    });

    if (o.note && o.note.trim() !== '') {
      messageText += `- ${o.note.trim()} (catatan)\n`;
    }

    messageText += `\n`;
  });

  messageText = messageText.trim();

  const phoneWA = '6282127711793';
  const url = `https://api.whatsapp.com/send?phone=${phoneWA}&text=${encodeURIComponent(
    messageText
  )}`;
  window.open(url, '_blank');
}

function renderOrders() {
  const rows = document.getElementById('order-list-rows');
  rows.innerHTML = '';

  const filteredOrders = orders.filter((o) => {
    let matchStatus = true;
    if (activeOrderFilter === 'pending') matchStatus = o.status === 'pending';
    else if (activeOrderFilter === 'completed')
      matchStatus = o.status === 'selesai' || o.status === 'batal';

    let matchDate = true;
    if (selectedOrderFilterDate)
      matchDate = o.pickupDate === selectedOrderFilterDate;

    return matchStatus && matchDate;
  });

  if (filteredOrders.length === 0) {
    rows.innerHTML = `<tr><td colspan="8" class="text-center text-slate-400 py-12">Tidak ada data pesanan saat ini</td></tr>`;
    return;
  }

  filteredOrders.sort(
    (a, b) => new Date(a.pickupDate) - new Date(b.pickupDate)
  );

  filteredOrders.forEach((o) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b hover:bg-slate-50 text-xs sm:text-sm';

    let statusBadge = '';
    if (o.status === 'pending') {
      statusBadge = `<span class="bg-sky-100 text-sky-800 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase">Menunggu</span>`;
    } else if (o.status === 'selesai') {
      statusBadge = `<span class="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase">Selesai</span>`;
    } else {
      statusBadge = `<span class="bg-rose-100 text-rose-800 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase">Batal</span>`;
    }

    const itemDetails = o.items
      .map(
        (item) => `${item.name} (${formatNumberId(item.weight)}${item.unit})`
      )
      .join(', ');
    const dpText = o.dpPaid
      ? `${formatRupiah(o.dpPaid)} (${o.dpMethod || 'Cash'})`
      : '-';

    let actionButtons = '';
    if (o.status === 'pending') {
      actionButtons = `
        <div class="flex justify-end gap-1.5">
          <button class="fulfill-order-btn bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] px-2.5 py-1.5 rounded-lg font-bold transition" data-id="${o.id}">AMBIL</button>
          <button class="edit-order-btn bg-sky-500 hover:bg-sky-600 text-white text-[11px] px-2.5 py-1.5 rounded-lg font-bold transition" data-id="${o.id}">EDIT</button>
          <button class="cancel-order-btn bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] px-2.5 py-1.5 rounded-lg font-bold transition" data-id="${o.id}">BATAL</button>
        </div>
      `;
    } else {
      actionButtons = `
        <div class="flex justify-end">
          <button class="delete-order-btn text-red-500 hover:underline text-xs font-bold" data-id="${o.id}">Hapus Log</button>
        </div>
      `;
    }

    tr.innerHTML = `
      <td class="py-4 font-black text-slate-800">${formatIndonesiaSimpleDate(
        o.pickupDate
      )}</td>
      <td class="py-4 font-bold text-dark">${o.customerName}</td>
      <td class="py-4 text-slate-600 max-w-xs truncate" title="${itemDetails}">${itemDetails}</td>
      <td class="py-4 text-right font-black text-primary">${formatRupiah(
        o.total
      )}</td>
      <td class="py-4 text-right font-bold text-emerald-600">${dpText}</td>
      <td class="py-4 pl-4 text-xs text-slate-500 italic max-w-[120px] truncate" title="${
        o.note
      }">${o.note || '-'}</td>
      <td class="py-4">${statusBadge}</td>
      <td class="py-4">${actionButtons}</td>
    `;

    const editBtn = tr.querySelector('.edit-order-btn');
    if (editBtn) {
      editBtn.addEventListener('click', () => openEditOrderModal(o));
    }

    const cancelBtn = tr.querySelector('.cancel-order-btn');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        if (
          confirm(
            `Apakah Anda yakin ingin membatalkan pesanan Bpk/Ibu "${o.customerName}"?`
          )
        ) {
          o.status = 'batal';
          localStorage.setItem('ib_orders', JSON.stringify(orders));
          renderOrders();
        }
      });
    }

    const fulfillBtn = tr.querySelector('.fulfill-order-btn');
    if (fulfillBtn) {
      fulfillBtn.addEventListener('click', () => openFulfillModal(o));
    }

    const deleteBtn = tr.querySelector('.delete-order-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        if (confirm('Hapus histori pesanan ini dari database?')) {
          orders = orders.filter((x) => x.id !== o.id);
          localStorage.setItem('ib_orders', JSON.stringify(orders));
          renderOrders();
        }
      });
    }

    rows.appendChild(tr);
  });
}

function setOrderFilter(filter) {
  activeOrderFilter = filter;
  [orderFilterPending, orderFilterCompleted, orderFilterAll].forEach((btn) => {
    btn.className =
      'px-3 py-2 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200';
  });

  if (filter === 'pending')
    orderFilterPending.className =
      'px-3 py-2 bg-primary text-white rounded-xl font-bold';
  if (filter === 'completed')
    orderFilterCompleted.className =
      'px-3 py-2 bg-primary text-white rounded-xl font-bold';
  if (filter === 'all')
    orderFilterAll.className =
      'px-3 py-2 bg-primary text-white rounded-xl font-bold';

  renderOrders();
}

orderFilterPending.addEventListener('click', () => setOrderFilter('pending'));
orderFilterCompleted.addEventListener('click', () =>
  setOrderFilter('completed')
);
orderFilterAll.addEventListener('click', () => setOrderFilter('all'));

// --- MODAL: EDIT PESANAN ---

function openEditOrderModal(order) {
  editingOrderId = order.id;
  editingOrderItemsTemp = JSON.parse(JSON.stringify(order.items));

  editOrderName.value = order.customerName;
  editOrderDate.value = order.pickupDate;
  editOrderDp.value = formatNominalToInput(order.dpPaid);
  editOrderDpMethod.value = order.dpMethod || 'Cash';
  editOrderNote.value = order.note;

  renderEditOrderItems();
  editOrderModal.classList.remove('hidden');
}

editOrderClose.addEventListener('click', () => {
  editOrderModal.classList.add('hidden');
  editingOrderId = null;
});

function renderEditOrderItems() {
  editOrderItemsContainer.innerHTML = '';
  let subtotal = 0;

  editingOrderItemsTemp.forEach((item, index) => {
    subtotal += item.total;
    const row = document.createElement('div');
    row.className =
      'flex flex-col sm:flex-row gap-2 items-center bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs';

    row.innerHTML = `
      <div class="w-full sm:w-1/3">
        <span class="font-bold text-dark text-sm">${item.name}</span>
      </div>
      <div class="flex items-center gap-2 w-full sm:w-2/3">
        <div class="w-1/3">
          <input type="number" step="0.01" class="item-qty-input w-full p-2 border border-slate-300 rounded text-center font-bold" value="${
            item.weight
          }" />
          <span class="block text-center text-[9px] text-slate-400 mt-0.5">${item.unit.toUpperCase()}</span>
        </div>
        <div class="w-1/3">
          <input type="text" class="item-price-input w-full p-2 border border-slate-300 rounded text-center font-bold text-primary" value="" />
          <span class="block text-center text-[9px] text-slate-400 mt-0.5">Rp / ${
            item.unit
          }</span>
        </div>
        <div class="w-1/3 flex items-center justify-between pl-2">
          <span class="font-black text-dark">${formatRupiah(item.total)}</span>
          <button class="remove-edit-item-btn text-red-500 hover:text-red-700 font-bold text-sm px-1.5" data-index="${index}">✖</button>
        </div>
      </div>
    `;

    const qtyInput = row.querySelector('.item-qty-input');
    const priceInput = row.querySelector('.item-price-input');

    // Inisialisasi format ribuan & setup shorthand nominal cerdas
    priceInput.value = formatNominalToInput(item.price);
    setupShorthandNominalInput(priceInput);

    const updateItemTotals = () => {
      const q = parseFloat(qtyInput.value) || 0;
      const p = parseNominalInput(priceInput.value) || 0;
      item.weight = q;
      item.price = p;
      item.total = Math.round(q * p);
      renderEditOrderItems();
    };

    qtyInput.addEventListener('change', updateItemTotals);
    priceInput.addEventListener('change', updateItemTotals);

    row.querySelector('.remove-edit-item-btn').addEventListener('click', () => {
      editingOrderItemsTemp.splice(index, 1);
      renderEditOrderItems();
    });

    editOrderItemsContainer.appendChild(row);
  });

  editOrderTotalDisplay.innerText = formatRupiah(subtotal);
}

editOrderAddItemBtn.addEventListener('click', () => {
  editingOrderItemsTemp.push({
    id: Date.now() + Math.random(),
    name: 'Ayam Campur',
    price: basePrice,
    weight: 1.0,
    total: basePrice,
    unit: 'kg',
    isSpecial: false,
    normalPrice: basePrice,
  });
  renderEditOrderItems();
});

editOrderSaveBtn.addEventListener('click', () => {
  if (editingOrderItemsTemp.length === 0) {
    alert(
      'Pesanan tidak boleh kosong! Jika dibatalkan, silakan klik tombol "Batal" di tabel.'
    );
    return;
  }

  const orderIndex = orders.findIndex((o) => o.id === editingOrderId);
  if (orderIndex === -1) return;

  const revisedTotal = editingOrderItemsTemp.reduce(
    (sum, item) => sum + item.total,
    0
  );
  const oldDp = orders[orderIndex].dpPaid || 0;
  const newDp = parseNominalInput(editOrderDp.value) || 0;
  const newDpMethod = editOrderDpMethod.value;

  if (newDp > revisedTotal) {
    alert('Nominal uang muka (DP) tidak boleh melebihi total belanja pesanan!');
    return;
  }

  if (newDp !== oldDp) {
    const diff = newDp - oldDp;
    sales.push({
      id: Date.now() + 2,
      isoDate: new Date().toISOString(),
      detail: `Penyesuaian DP Booking - ${editOrderName.value.trim()}`,
      method: newDpMethod,
      total: diff,
    });
    localStorage.setItem('ib_sales', JSON.stringify(sales));
  }

  orders[orderIndex].customerName =
    editOrderName.value.trim() || orders[orderIndex].customerName;
  orders[orderIndex].pickupDate = editOrderDate.value;
  orders[orderIndex].note = editOrderNote.value.trim();
  orders[orderIndex].items = editingOrderItemsTemp;
  orders[orderIndex].total = revisedTotal;
  orders[orderIndex].dpPaid = newDp;
  orders[orderIndex].dpMethod = newDpMethod;

  localStorage.setItem('ib_orders', JSON.stringify(orders));
  renderOrders();
  editOrderModal.classList.add('hidden');
  editingOrderId = null;
  alert('Data pesanan berhasil disesuaikan!');
});

// --- MODAL: PENGAMBILAN PESANAN (FULFILL & LOGIKA DP) ---

function openFulfillModal(order) {
  activeFulfillOrder = order;
  fulfillingOrderId = order.id;

  const dpPaid = order.dpPaid || 0;
  const remainingToPay = order.total - dpPaid;

  fulfillCustomerName.innerText = order.customerName;

  fulfillTotalAmount.innerHTML = `
    <span class="block text-xs text-slate-500 font-medium">Total Harga Booking: ${formatRupiah(
      order.total
    )}</span>
    <span class="block text-xs text-emerald-600 font-bold">Uang Muka / DP (${
      order.dpMethod || 'Cash'
    }): ${formatRupiah(dpPaid)}</span>
    <span class="block text-sm font-black text-primary mt-1 border-t border-dashed pt-1">Sisa Pembayaran: ${formatRupiah(
      remainingToPay
    )}</span>
  `;

  const itemDetails = order.items
    .map((item) => `${item.name} (${formatNumberId(item.weight)} ${item.unit})`)
    .join(', ');
  fulfillItemsDetails.innerText = itemDetails;

  fulfillPaidCash.value = '';
  fulfillDebtRemaining.value = formatRupiah(remainingToPay);

  fulfillOrderModal.classList.remove('hidden');
}

fulfillClose.addEventListener('click', () => {
  fulfillOrderModal.classList.add('hidden');
  fulfillingOrderId = null;
  activeFulfillOrder = null;
});

fulfillPayPartial.addEventListener('click', () => {
  if (!activeFulfillOrder) return;

  const paidCash = parseNominalInput(fulfillPaidCash.value) || 0;
  const total = activeFulfillOrder.total;
  const dpPaid = activeFulfillOrder.dpPaid || 0;
  const remainingToPay = total - dpPaid;
  const methodUsed = fulfillPartialMethod.value;

  if (paidCash <= 0) {
    alert('Masukkan nominal uang sisa yang dibayarkan terlebih dahulu!');
    return;
  }
  if (paidCash >= remainingToPay) {
    alert(
      'Uang yang dimasukkan menyamai atau melebihi sisa tagihan. Silakan gunakan tombol pelunasan sisa penuh.'
    );
    return;
  }

  const debtAmount = remainingToPay - paidCash;
  const detail = activeFulfillOrder.items
    .map((item) => `${item.name} (${formatNumberId(item.weight)}${item.unit})`)
    .join(', ');

  sales.push({
    id: Date.now(),
    isoDate: new Date().toISOString(),
    detail: `Pelunasan Sebagian Pesanan - ${activeFulfillOrder.customerName} (${detail})`,
    method: methodUsed,
    total: paidCash,
  });

  addOrUpdateDebt(
    'konsumen',
    activeFulfillOrder.customerName,
    debtAmount,
    `Kurang bayar sisa pesanan: ${detail} (Sisa tagihan: ${formatRupiah(
      remainingToPay
    )}, Dibayar: ${formatRupiah(paidCash)})`
  );

  activeFulfillOrder.status = 'selesai';

  localStorage.setItem('ib_sales', JSON.stringify(sales));
  localStorage.setItem('ib_orders', JSON.stringify(orders));

  renderOrders();
  fulfillOrderModal.classList.add('hidden');
  fulfillingOrderId = null;
  activeFulfillOrder = null;
  alert(
    `Pembayaran dicatat! Pelunasan sisa sebesar ${formatRupiah(
      paidCash
    )} masuk melalui ${methodUsed}, sisa kurang bayar ${formatRupiah(
      debtAmount
    )} dicatat ke Buku Kasbon.`
  );
});

fulfillPayCash.addEventListener('click', () => {
  const order = orders.find((o) => o.id === fulfillingOrderId);
  if (!order) return;

  const dpPaid = order.dpPaid || 0;
  const remainingToPay = order.total - dpPaid;
  const detail = order.items
    .map((item) => `${item.name} (${formatNumberId(item.weight)}${item.unit})`)
    .join(', ');

  if (remainingToPay > 0) {
    sales.push({
      id: Date.now(),
      isoDate: new Date().toISOString(),
      detail: `Pelunasan Sisa Booking - ${order.customerName} (${detail})`,
      method: 'Cash',
      total: remainingToPay,
    });
    localStorage.setItem('ib_sales', JSON.stringify(sales));
  }

  order.status = 'selesai';
  localStorage.setItem('ib_orders', JSON.stringify(orders));

  renderOrders();
  fulfillOrderModal.classList.add('hidden');
  fulfillingOrderId = null;
  activeFulfillOrder = null;
  alert('Pelunasan sisa tagihan berhasil diterima secara tunai!');
});

fulfillPayQris.addEventListener('click', () => {
  const order = orders.find((o) => o.id === fulfillingOrderId);
  if (!order) return;

  const dpPaid = order.dpPaid || 0;
  const remainingToPay = order.total - dpPaid;
  const detail = order.items
    .map((item) => `${item.name} (${formatNumberId(item.weight)}${item.unit})`)
    .join(', ');

  if (remainingToPay > 0) {
    sales.push({
      id: Date.now(),
      isoDate: new Date().toISOString(),
      detail: `Pelunasan Sisa Booking - ${order.customerName} (${detail})`,
      method: 'QRIS',
      total: remainingToPay,
    });
    localStorage.setItem('ib_sales', JSON.stringify(sales));
  }

  order.status = 'selesai';
  localStorage.setItem('ib_orders', JSON.stringify(orders));

  renderOrders();
  fulfillOrderModal.classList.add('hidden');
  fulfillingOrderId = null;
  activeFulfillOrder = null;
  alert('Pelunasan sisa tagihan berhasil diterima secara QRIS!');
});

fulfillPayDebt.addEventListener('click', () => {
  const order = orders.find((o) => o.id === fulfillingOrderId);
  if (!order) return;

  const dpPaid = order.dpPaid || 0;
  const remainingToPay = order.total - dpPaid;
  const detail = order.items
    .map((item) => `${item.name} (${formatNumberId(item.weight)}${item.unit})`)
    .join(', ');

  if (remainingToPay > 0) {
    addOrUpdateDebt(
      'konsumen',
      order.customerName,
      remainingToPay,
      `Sisa Ambil Pesanan: ${detail}`
    );
  }

  order.status = 'selesai';
  localStorage.setItem('ib_orders', JSON.stringify(orders));

  renderOrders();
  fulfillOrderModal.classList.add('hidden');
  fulfillingOrderId = null;
  activeFulfillOrder = null;
  alert(
    `Pesanan diambil! Sisa tagihan sebesar ${formatRupiah(
      remainingToPay
    )} telah dipindahkan ke Buku Kasbon.`
  );
});

// ==================== LOGIKA TAB BARU: STOK, GAJI & SISA STOK KARYAWAN ====================

// --- RENDER FORM INPUT SISA STOK BELUM TERJUAL SECARA DINAMIS (Anti-Cacat Sinkronisasi Kategori) ---
function renderRemainingStockFields() {
  const container = document.getElementById('remaining-stock-fields');
  if (!container) return;
  container.innerHTML = '';

  categories.forEach((cat) => {
    const div = document.createElement('div');
    div.className =
      'bg-slate-50 p-2.5 rounded-xl border border-slate-200 shadow-sm';
    div.innerHTML = `
      <label class="block text-[10px] font-black text-slate-500 mb-1 truncate" title="${
        cat.name
      }">
        ${cat.name} (${cat.unit})
      </label>
      <input 
        type="number" 
        step="${cat.unit === 'pcs' ? '1' : '0.01'}" 
        id="rem-${cat.id}" 
        class="rem-input w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-black text-center text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500" 
        placeholder="0" 
      />
    `;
    container.appendChild(div);
  });

  // Daftarkan ulang event listener kalkulasi setiap ada perubahan input sisa stok
  document.querySelectorAll('.rem-input').forEach((input) => {
    input.addEventListener('input', calculateRemainingStockValue);
  });
}

function calculateRemainingStockValue() {
  let totalValue = 0;
  categories.forEach((cat) => {
    const el = document.getElementById(`rem-${cat.id}`);
    if (el) {
      const qty = parseFloat(el.value) || 0;
      const price = getCategoryPrice(cat);
      totalValue += qty * price;
    }
  });

  const display = document.getElementById('rem-total-money-display');
  if (display) {
    display.innerText = formatRupiah(totalValue);
  }
  return totalValue;
}

function loadRemainingStockForDate(dateStr) {
  const entry = remainingStocks.find((item) => item.date === dateStr);
  categories.forEach((cat) => {
    const el = document.getElementById(`rem-${cat.id}`);
    if (el) {
      if (
        entry &&
        entry.items &&
        entry.items[cat.id] !== undefined &&
        entry.items[cat.id] > 0
      ) {
        el.value = entry.items[cat.id];
      } else {
        el.value = '';
      }
    }
  });
  calculateRemainingStockValue();
}

function updateRemainingStockUI() {
  renderRemainingStockFields();
  loadRemainingStockForDate(selectedSimDate);
}

// Action form submit sisa stok
if (remainingStockForm) {
  remainingStockForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const itemsData = {};
    categories.forEach((cat) => {
      const el = document.getElementById(`rem-${cat.id}`);
      if (el) {
        itemsData[cat.id] = parseFloat(el.value) || 0;
      }
    });

    const totalValue = calculateRemainingStockValue();

    const idx = remainingStocks.findIndex(
      (item) => item.date === selectedSimDate
    );
    const entry = {
      date: selectedSimDate,
      items: itemsData,
      totalValue: totalValue,
    };

    if (idx !== -1) {
      remainingStocks[idx] = entry;
    } else {
      remainingStocks.push(entry);
    }

    localStorage.setItem(
      'ib_remaining_stocks',
      JSON.stringify(remainingStocks)
    );
    alert(
      `Data sisa stok belum terjual tanggal ${formatIndonesiaSimpleDate(
        selectedSimDate
      )} berhasil disimpan!`
    );
  });
}

// Handler Gaji & Stok Harian
function updateSalaryFormFields(dateStr) {
  const salaryEntry = salaries.find((s) => s.date === dateStr);
  if (salaryEntry) {
    salaryLemburDadan.value = formatNominalToInput(salaryEntry.dadanLembur);
    salaryLemburRafli.value = formatNominalToInput(salaryEntry.rafliLembur);
    salaryLemburHadad.value = formatNominalToInput(salaryEntry.hadadLembur);
    salaryDwName.value = salaryEntry.dwName || '';
    salaryDwBase.value = formatNominalToInput(salaryEntry.dwBase);
    salaryDwLembur.value = formatNominalToInput(salaryEntry.dwLembur);
    salaryNoteInput.value = salaryEntry.note || '';
  } else {
    salaryLemburDadan.value = '';
    salaryLemburRafli.value = '';
    salaryLemburHadad.value = '';
    salaryDwName.value = '';
    salaryDwBase.value = '';
    salaryDwLembur.value = '';
    salaryNoteInput.value = '';
  }
}

simDateFilter.value = selectedSimDate;
updateSalaryFormFields(selectedSimDate);

simDateFilter.addEventListener('change', (e) => {
  selectedSimDate = e.target.value;
  updateSalaryFormFields(selectedSimDate);
  renderStockAndSimulation();
  loadRemainingStockForDate(selectedSimDate);
});

stockForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const weight = parseFloat(stockWeightInput.value);
  const budget = parseNominalInput(stockBudgetInput.value);
  const note = stockNoteInput.value.trim() || 'Stok Ayam Masuk';

  if (!weight || !budget) return;

  stocks.push({
    id: Date.now(),
    isoDate: new Date(selectedSimDate + 'T12:00:00').toISOString(),
    weight: weight,
    budget: budget,
    note: note,
  });

  localStorage.setItem('ib_stocks', JSON.stringify(stocks));
  stockForm.reset();
  renderStockAndSimulation();
  alert('Stok ayam berhasil ditambahkan!');
});

salaryForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const lemburDadan = parseNominalInput(salaryLemburDadan.value) || 0;
  const lemburRafli = parseNominalInput(salaryLemburRafli.value) || 0;
  const lemburHadad = parseNominalInput(salaryLemburHadad.value) || 0;
  const dwNameVal = salaryDwName.value.trim();
  const dwBaseVal = parseNominalInput(salaryDwBase.value) || 0;
  const dwLemburVal = parseNominalInput(salaryDwLembur.value) || 0;
  const note = salaryNoteInput.value.trim() || '';

  const idx = salaries.findIndex((s) => s.date === selectedSimDate);
  const dataGaji = {
    date: selectedSimDate,
    dadanBase: 105000,
    dadanLembur: lemburDadan,
    rafliBase: 105000,
    rafliLembur: lemburRafli,
    hadadBase: 105000,
    hadadLembur: lemburHadad,
    dwName: dwNameVal,
    dwBase: dwBaseVal,
    dwLembur: dwLemburVal,
    note: note,
  };

  if (idx !== -1) {
    salaries[idx] = dataGaji;
  } else {
    salaries.push(dataGaji);
  }

  localStorage.setItem('ib_salaries', JSON.stringify(salaries));
  renderStockAndSimulation();
  alert(
    `Aturan gaji karyawan tanggal ${formatIndonesiaSimpleDate(
      selectedSimDate
    )} berhasil disimpan!`
  );
});

function renderStockAndSimulation() {
  const dailyStocks = stocks.filter((st) =>
    isSameDay(st.isoDate, selectedSimDate)
  );

  stockHistoryRows.innerHTML = '';
  if (dailyStocks.length === 0) {
    stockHistoryRows.innerHTML = `<tr><td colspan="5" class="text-center text-slate-400 py-6">Belum ada stok masuk pada tanggal ini</td></tr>`;
  } else {
    dailyStocks.forEach((st) => {
      const tr = document.createElement('tr');
      tr.className = 'border-b hover:bg-slate-50';
      tr.innerHTML = `
        <td class="py-3 text-slate-500">${
          formatIndonesiaDateTime(st.isoDate).split(',')[1] || '12:00'
        }</td>
        <td class="py-3 font-bold text-dark">${formatNumberId(
          st.weight
        )} Kg</td>
        <td class="py-3 text-right font-black text-sky-700">${formatRupiah(
          st.budget
        )}</td>
        <td class="py-3 pl-4 text-slate-500 italic max-w-[150px] truncate" title="${
          st.note
        }">${st.note}</td>
        <td class="py-3 text-right">
          <button class="delete-stock-btn text-red-500 hover:text-red-700 font-bold" data-id="${
            st.id
          }">Hapus</button>
        </td>
      `;

      tr.querySelector('.delete-stock-btn').addEventListener('click', () => {
        if (
          confirm(
            `Hapus catatan stok masuk seberat ${formatNumberId(
              st.weight
            )} Kg ini?`
          )
        ) {
          stocks = stocks.filter((item) => item.id !== st.id);
          localStorage.setItem('ib_stocks', JSON.stringify(stocks));
          renderStockAndSimulation();
        }
      });

      stockHistoryRows.appendChild(tr);
    });
  }
}

// ==================== LOGIKA UTANG KIOS (MENU BARU TERPISAH) ====================

// Set default tanggal form utang ke hari ini saat reload
const utangDateEl = document.getElementById('utang-date');
if (utangDateEl) {
  utangDateEl.value = getTodayDateString();
}

if (utangForm) {
  utangForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const creditor = document.getElementById('utang-creditor').value.trim();
    const amount = parseNominalInput(document.getElementById('utang-amount').value);
    const dateVal = document.getElementById('utang-date').value;
    const note = document.getElementById('utang-note').value.trim();

    if (!creditor || !amount || !dateVal) return;

    utangList.push({
      id: Date.now() + Math.random(),
      date: dateVal,
      creditor: creditor,
      amount: amount,
      note: note,
      status: 'belum', // 'belum' atau 'lunas'
    });

    localStorage.setItem('ib_utang', JSON.stringify(utangList));
    utangForm.reset();
    if (utangDateEl) utangDateEl.value = getTodayDateString();
    renderUtang();
    alert('Catatan utang baru berhasil disimpan!');
  });
}

function renderUtang() {
  const rows = document.getElementById('utang-list-rows');
  if (!rows) return;
  rows.innerHTML = '';

  const filtered = utangList.filter((u) => {
    if (activeUtangFilter === 'unpaid') return u.status === 'belum';
    return u.status === 'lunas';
  });

  if (filtered.length === 0) {
    rows.innerHTML = `<tr><td colspan="5" class="text-center text-slate-400 py-6">Tidak ada catatan utang</td></tr>`;
    return;
  }

  filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

  filtered.forEach((u) => {
    const tr = document.createElement('tr');
    tr.className = 'border-b hover:bg-slate-50 text-xs sm:text-sm';

    let actionBtn = '';
    if (u.status === 'belum') {
      actionBtn = `<button class="pay-utang-btn bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] px-2.5 py-1.5 rounded-lg font-bold shadow-sm transition" data-id="${u.id}">LUNASKAN</button>`;
    } else {
      actionBtn = `<button class="delete-utang-btn text-red-500 hover:underline text-xs font-bold" data-id="${u.id}">Hapus Log</button>`;
    }

    tr.innerHTML = `
      <td class="py-3 text-slate-500 font-medium">${formatIndonesiaSimpleDate(u.date)}</td>
      <td class="py-3 font-bold text-dark">${u.creditor}</td>
      <td class="py-3 text-right font-black text-primary">${formatRupiah(u.amount)}</td>
      <td class="py-3 pl-4 text-slate-500 text-xs max-w-[200px] truncate" title="${u.note}">${u.note || '-'}</td>
      <td class="py-3 text-right">${actionBtn}</td>
    `;

    const payBtn = tr.querySelector('.pay-utang-btn');
    if (payBtn) {
      payBtn.addEventListener('click', () => {
        if (confirm(`Tandai utang kepada "${u.creditor}" sebesar ${formatRupiah(u.amount)} sebagai LUNAS?`)) {
          u.status = 'lunas';
          localStorage.setItem('ib_utang', JSON.stringify(utangList));
          renderUtang();
        }
      });
    }

    const delBtn = tr.querySelector('.delete-utang-btn');
    if (delBtn) {
      delBtn.addEventListener('click', () => {
        if (confirm('Hapus log riwayat utang ini secara permanen dari database lokal?')) {
          utangList = utangList.filter((x) => x.id !== u.id);
          localStorage.setItem('ib_utang', JSON.stringify(utangList));
          renderUtang();
        }
      });
    }

    rows.appendChild(tr);
  });
}

if (utangFilterUnpaid && utangFilterPaid) {
  utangFilterUnpaid.addEventListener('click', () => {
    activeUtangFilter = 'unpaid';
    utangFilterUnpaid.className = 'px-3 py-1.5 bg-primary text-white rounded-lg font-bold';
    utangFilterPaid.className = 'px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg font-bold hover:bg-slate-200';
    renderUtang();
  });

  utangFilterPaid.addEventListener('click', () => {
    activeUtangFilter = 'paid';
    utangFilterPaid.className = 'px-3 py-1.5 bg-primary text-white rounded-lg font-bold';
    utangFilterUnpaid.className = 'px-3 py-1.5 bg-slate-100 text-slate-600 rounded-lg font-bold hover:bg-slate-200';
    renderUtang();
  });
}

// ==================== TAB 5: LAPORAN KEUANGAN ====================

function renderLaporan() {
  const statsCash = document.getElementById('stats-cash');
  const statsExpenses = document.getElementById('stats-expenses');
  const statsNet = document.getElementById('stats-net');
  const statsDebtTotal = document.getElementById('stats-debt-total');

  const salesHistoryRows = document.getElementById('sales-history-rows');
  const expenseHistoryRows = document.getElementById('expense-history-rows');

  const filteredSalesAllDay = sales.filter((s) =>
    isSameDay(s.isoDate, selectedReportDate)
  );
  const filteredExpenses = expenses.filter((e) =>
    isSameDay(e.isoDate, selectedReportDate)
  );
  const filteredStocks = stocks.filter((st) =>
    isSameDay(st.isoDate, selectedReportDate)
  );

  const totalSales = filteredSalesAllDay.reduce((sum, s) => sum + s.total, 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  const totalCashOnlySales = filteredSalesAllDay
    .filter((s) => !s.method.toUpperCase().includes('QRIS'))
    .reduce((sum, s) => sum + s.total, 0);
  const netCashInDrawer = totalCashOnlySales - totalExpenses;

  const totalActiveDebt = debts
    .filter((d) => d.status === 'belum')
    .reduce((sum, d) => sum + d.amount, 0);

  statsCash.innerText = formatRupiah(totalSales);
  statsExpenses.innerText = formatRupiah(totalExpenses);
  statsNet.innerText = formatRupiah(netCashInDrawer);
  statsDebtTotal.innerText = formatRupiah(totalActiveDebt);

  if (netCashInDrawer < 0) {
    statsNet.className = 'text-3xl font-black text-rose-700 mt-2';
  } else {
    statsNet.className = 'text-3xl font-black text-primary mt-2';
  }

  // Simulations display
  const simSalesDisplay = document.getElementById('sim-sales-display');
  const simExpensesDisplay = document.getElementById('sim-expenses-display');
  const simStockDisplay = document.getElementById('sim-stock-display');
  const simSalaryDisplay = document.getElementById('sim-salary-display');
  const simNetDisplay = document.getElementById('sim-net-display');

  // HITUNG PENJUALAN KASBON BARU HARI INI DI LAPORAN KEUANGAN (FITUR BARU 2)
  const simDebtsCreatedDisplay = document.getElementById('sim-debts-created-display');
  const filteredDebtsCreatedToday = debts.filter((d) => isSameDay(d.isoDate, selectedReportDate));
  const totalDebtsCreatedToday = filteredDebtsCreatedToday.reduce((sum, d) => sum + d.amount, 0);
  if (simDebtsCreatedDisplay) {
    simDebtsCreatedDisplay.innerText = formatRupiah(totalDebtsCreatedToday);
  }

  const totalStockBudget = filteredStocks.reduce(
    (sum, st) => sum + st.budget,
    0
  );
  const totalSalaryBudget = getDailySalaryTotal(selectedReportDate);
  const netProfitEstimated =
    totalSales - totalExpenses - totalStockBudget - totalSalaryBudget;

  if (simSalesDisplay) simSalesDisplay.innerText = formatRupiah(totalSales);
  if (simExpensesDisplay)
    simExpensesDisplay.innerText = formatRupiah(totalExpenses);
  if (simStockDisplay)
    simStockDisplay.innerText = formatRupiah(totalStockBudget);
  if (simSalaryDisplay) {
    const salaryEntry = salaries.find((s) => s.date === selectedReportDate);
    simSalaryDisplay.innerText = `${formatRupiah(totalSalaryBudget)} (${
      salaryEntry ? 'Kustom' : 'Default @ Rp 315.000'
    })`;
  }
  if (simNetDisplay) {
    simNetDisplay.innerText = formatRupiah(netProfitEstimated);
    if (netProfitEstimated < 0) {
      simNetDisplay.className = 'text-2xl font-black text-rose-700 block mt-1';
    } else {
      simNetDisplay.className =
        'text-2xl font-black text-emerald-600 block mt-1';
    }
  }

  // --- RENDER DETAIL SISA STOK BELUM TERJUAL DI LAPORAN KEUANGAN ---
  const laporanSisaStokList = document.getElementById('laporan-sisa-stok-list');
  const laporanSisaStokTotal = document.getElementById(
    'laporan-sisa-stok-total'
  );

  if (laporanSisaStokList && laporanSisaStokTotal) {
    laporanSisaStokList.innerHTML = '';
    const remainingEntry = remainingStocks.find(
      (item) => item.date === selectedReportDate
    );

    if (
      remainingEntry &&
      remainingEntry.items &&
      Object.values(remainingEntry.items).some((v) => v > 0)
    ) {
      let calcTotalValue = 0;
      categories.forEach((cat) => {
        const qty = remainingEntry.items[cat.id] || 0;
        if (qty > 0) {
          const price = getCategoryPrice(cat);
          const itemVal = qty * price;
          calcTotalValue += itemVal;

          const div = document.createElement('div');
          div.className =
            'flex justify-between items-center bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs shadow-sm';
          div.innerHTML = `
            <div>
              <p class="font-bold text-dark">${cat.name}</p>
              <p class="text-[10px] text-slate-500 mt-0.5">
                ${formatNumberId(qty)} ${cat.unit} x ${formatRupiah(price)}
              </p>
            </div>
            <span class="font-black text-rose-700">${formatRupiah(
              itemVal
            )}</span>
          `;
          laporanSisaStokList.appendChild(div);
        }
      });
      laporanSisaStokTotal.innerText = formatRupiah(calcTotalValue);
    } else {
      laporanSisaStokList.innerHTML = `
        <div class="text-center text-slate-400 py-8 text-xs border border-dashed border-slate-200 rounded-xl">
          Tidak ada sisa stok tercatat / Habis terjual
        </div>
      `;
      laporanSisaStokTotal.innerText = 'Rp 0';
    }
  }

  // --- FILTER RIWAYAT TRANSAKSI PENJUALAN BARU ---
  let listFilteredSales = [...filteredSalesAllDay];

  // Saring metode pembayaran
  if (selectedSalesMethod === 'CASH') {
    listFilteredSales = listFilteredSales.filter(
      (s) => s.method.toUpperCase() === 'CASH'
    );
  } else if (selectedSalesMethod === 'QRIS') {
    listFilteredSales = listFilteredSales.filter(
      (s) => s.method.toUpperCase() === 'QRIS'
    );
  }

  // Saring pencarian waktu (Pencarian jam/menit harian)
  if (selectedSalesTimeQuery) {
    listFilteredSales = listFilteredSales.filter((s) => {
      const timePart = formatIndonesiaDateTime(s.isoDate).split(',')[1]; // e.g. " 08:30"
      return timePart && timePart.trim().includes(selectedSalesTimeQuery);
    });
  }

  // Sales History Log
  salesHistoryRows.innerHTML = '';
  if (listFilteredSales.length === 0) {
    salesHistoryRows.innerHTML = `<tr><td colspan="4" class="text-center text-slate-400 py-8">Tidak ada transaksi penjualan untuk tanggal ini</td></tr>`;
  } else {
    [...listFilteredSales].reverse().forEach((s) => {
      const tr = document.createElement('tr');
      tr.className = 'border-b hover:bg-slate-50';
      tr.innerHTML = `
        <td class="py-3.5 text-slate-500 font-bold text-xs">${formatIndonesiaDateTime(
          s.isoDate
        )}</td>
        <td class="py-3.5 font-semibold text-dark text-xs sm:text-sm">${
          s.detail
        }</td>
        <td class="py-3.5 text-xs">
          <span class="bg-emerald-100 text-emerald-800 font-bold px-2 py-1 rounded-md text-[10px]">${
            s.method
          }</span>
        </td>
        <td class="py-3.5 text-right font-black text-emerald-600 text-xs sm:text-sm">${formatRupiah(
          s.total
        )}</td>
      `;
      salesHistoryRows.appendChild(tr);
    });
  }

  // Expense History Log
  expenseHistoryRows.innerHTML = '';
  if (filteredExpenses.length === 0) {
    expenseHistoryRows.innerHTML = `<tr><td colspan="3" class="text-center text-slate-400 py-8 text-xs">Tidak ada pengeluaran</td></tr>`;
  } else {
    [...filteredExpenses].reverse().forEach((e) => {
      const tr = document.createElement('tr');
      tr.className = 'border-b hover:bg-slate-50 text-xs';
      tr.innerHTML = `
        <td class="py-3 text-slate-500">${
          formatIndonesiaDateTime(e.isoDate).split(',')[1]
        }</td>
        <td class="py-3 font-semibold text-dark">
          <p>${e.name}</p>
          <p class="text-[10px] text-slate-400 font-normal">${e.note || ''}</p>
        </td>
        <td class="py-3 text-right font-bold text-rose-600">${formatRupiah(
          e.amount
        )}</td>
      `;
      expenseHistoryRows.appendChild(tr);
    });
  }
}

// Event Listeners Filter Tanggal Laporan
reportDateFilter.value = selectedReportDate;

reportDateFilter.addEventListener('change', (e) => {
  selectedReportDate = e.target.value;
  renderLaporan();
});

resetDateFilterBtn.addEventListener('click', () => {
  reportDateFilter.value = '';
  selectedReportDate = '';
  renderLaporan();
});

// Event Listeners Filter Riwayat Log Transaksi Penjualan Baru
if (salesFilterMethod) {
  salesFilterMethod.addEventListener('change', (e) => {
    selectedSalesMethod = e.target.value;
    renderLaporan();
  });
}

if (salesFilterTime) {
  salesFilterTime.addEventListener('input', (e) => {
    selectedSalesTimeQuery = e.target.value.trim();
    renderLaporan();
  });
}

if (salesFilterReset) {
  salesFilterReset.addEventListener('click', () => {
    salesFilterMethod.value = 'ALL';
    salesFilterTime.value = '';
    selectedSalesMethod = 'ALL';
    selectedSalesTimeQuery = '';
    renderLaporan();
  });
}

// Reset Aplikasi
const resetAppBtn = document.getElementById('reset-app-btn');
if (resetAppBtn) {
  resetAppBtn.addEventListener('click', () => {
    const konfirmasi1 = confirm(
      '🚨 PERINGATAN:\nTindakan ini akan menghapus SELURUH data transaksi, stok, gaji, kasbon, dan utang di aplikasi ini secara permanen dari browser ini.\n\nApakah Anda yakin ingin melanjutkan?'
    );

    if (konfirmasi1) {
      const konfirmasi2 = confirm(
        '⚠️ KONFIRMASI KEDUA:\nApakah Anda benar-benar yakin? Data yang belum disinkronkan ke Google Sheets akan hilang selamanya.'
      );
      if (konfirmasi2) {
        localStorage.clear();
        location.reload();
      }
    }
  });
}

// WhatsApp Laporan Keuangan Export (Lengkap dengan data sisa stok)
function exportReportToWhatsApp() {
  const targetDate = selectedReportDate || getTodayDateString();

  const filteredSales = sales.filter((s) => isSameDay(s.isoDate, targetDate));
  const filteredExpenses = expenses.filter((e) =>
    isSameDay(e.isoDate, targetDate)
  );
  const filteredStocks = stocks.filter((st) =>
    isSameDay(st.isoDate, targetDate)
  );

  const totalSales = filteredSales.reduce((sum, s) => sum + s.total, 0);
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  const totalCashOnlySales = filteredSales
    .filter((s) => !s.method.toUpperCase().includes('QRIS'))
    .reduce((sum, s) => sum + s.total, 0);
  const netCashInDrawer = totalCashOnlySales - totalExpenses;
  const totalActiveDebt = debts
    .filter((d) => d.status === 'belum')
    .reduce((sum, d) => sum + d.amount, 0);

  const totalStockBudget = filteredStocks.reduce(
    (sum, st) => sum + st.budget,
    0
  );
  const totalSalaryBudget = getDailySalaryTotal(targetDate);
  const netProfitEstimated =
    totalSales - totalExpenses - totalStockBudget - totalSalaryBudget;

  const formattedDate = formatIndonesiaSimpleDate(targetDate);

  // Rekap Data Sisa Stok untuk WA
  const remainingEntry = remainingStocks.find(
    (item) => item.date === targetDate
  );
  let remainingText = '';
  if (
    remainingEntry &&
    remainingEntry.items &&
    Object.values(remainingEntry.items).some((v) => v > 0)
  ) {
    remainingText += `🍗 *Sisa Stok Belum Terjual:*\n`;
    categories.forEach((cat) => {
      const qty = remainingEntry.items[cat.id] || 0;
      if (qty > 0) {
        const price = getCategoryPrice(cat);
        remainingText += `   - ${cat.name}: ${formatNumberId(qty)} ${
          cat.unit
        } (${formatRupiah(qty * price)})\n`;
      }
    });
    remainingText += `   *Estimasi Nilai Sisa Stok:* ${formatRupiah(
      remainingEntry.totalValue
    )}\n\n`;
  } else {
    remainingText += `🍗 *Sisa Stok Belum Terjual:* (Tidak ada / Habis terjual)\n\n`;
  }

  let messageText = `*REKAP LAPORAN KEUANGAN IMAM BROILER*\n`;
  messageText += `Tanggal: ${formattedDate}\n`;
  messageText += `----------------------------------------------\n\n`;
  messageText += `🟢 *Penjualan (Cash & QRIS):* ${formatRupiah(totalSales)}\n`;
  messageText += `🔴 *Total Pengeluaran:* ${formatRupiah(totalExpenses)}\n`;
  messageText += `💼 *Uang di Laci (Cash):* ${formatRupiah(netCashInDrawer)}\n`;
  messageText += `🟡 *Kasbon Aktif (Semua Waktu):* ${formatRupiah(
    totalActiveDebt
  )}\n\n`;

  messageText += remainingText;

  messageText += `📊 *Simulasi Laba Bersih Harian:*\n`;
  messageText += `   (+) Total Penjualan: ${formatRupiah(totalSales)}\n`;
  messageText += `   (-) Total Pengeluaran: ${formatRupiah(totalExpenses)}\n`;
  messageText += `   (-) Modal Restock Ayam: ${formatRupiah(
    totalStockBudget
  )}\n`;
  messageText += `   (-) Gaji Karyawan & Lembur: ${formatRupiah(
    totalSalaryBudget
  )}\n`;
  messageText += `----------------------------------------------\n`;
  messageText += `*ESTIMASI LABA BERSIH: ${formatRupiah(
    netProfitEstimated
  )}*\n`;
  messageText += `----------------------------------------------`;

  const phoneWA = '6282127711793';
  const url = `https://api.whatsapp.com/send?phone=${phoneWA}&text=${encodeURIComponent(
    messageText
  )}`;
  window.open(url, '_blank');
}

if (exportReportWaBtn) {
  exportReportWaBtn.addEventListener('click', exportReportToWhatsApp);
}

// --- INITIAL RUNTIME & INITIALIZATION NOMINAL SHORTHAND FIELDS ---
const nominalInputIds = [
  'base-price',
  'special-price-input',
  'expense-amount',
  'stock-budget-input',
  'salary-lembur-dadan',
  'salary-lembur-rafli',
  'salary-lembur-hadad',
  'salary-dw-base',
  'salary-dw-lembur',
  'order-dp-input',
  'order-calc-special-price',
  'edit-order-dp',
  'fulfill-paid-cash',
  'direct-debt-amount', // Added
  'utang-amount', // Added
];

nominalInputIds.forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    setupShorthandNominalInput(el);
  }
});

// Format patokan harga saat awal dibuka
if (basePriceInput) {
  basePriceInput.value = formatNominalToInput(basePrice);
}

renderCategories();
updateInputPanel();
updateCartUI();
updateKasbonTabStats();
updateRemainingStockUI();

