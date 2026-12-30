/* ==========================================================================
   DILAN GOLD BONAKDARI & ATELIER — B2B INTERACTIVE ENGINE
   - 3-State Partner Verification Gate: guest -> pending -> approved
   - Wholesale wages, rates & ordering strictly gated behind guild verification
   - Keeps honest "در حال بروزرسانی" market rate state after approval until set
   - Multi-page state persistence, Macro zoom, B2B Calculators, PWA & Service Worker
   ========================================================================== */

const DILAN_STATE_KEY = 'dilan_state_v2';
const DILAN_ACTIVATION_CODES = ['75084', 'DILAN-750', 'DLN-B2B'];

function defaultPartnerState() {
  return {
    status: 'guest', // 'guest' | 'pending' | 'approved'
    applicationId: null,
    submittedAt: null,
    shopName: '',
    ownerName: '',
    province: 'تهران',
    city: '',
    phone: '',
    landline: '',
    activityType: 'طلافروشی ویترین‌دار',
    licenseNo: '',
    postalCode: '',
    address: '',
    docName: '',
    docPreviewData: ''
  };
}

const state = {
  gold18kRate: null,
  buy18kRate: null,
  activeCategory: 'all',
  readyOnly: false,
  cart: [],
  heroSlideIndex: 0,
  partner: defaultPartnerState(),
  partnerModalTab: 'register',
  draftDocName: '',
  draftDocPreviewData: ''
};

let lastFocusedTrigger = null;

const LASER_MOTIF_SVGS = {
  olive: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 19C9 15 14 10 19 5"/><path d="M10 14c-3.2 0-4.8-2.2-4.8-4.5 2.4 0 4.5 1.4 4.8 4.5Z"/><path d="M14.5 9.5c0-3.2 2.2-4.8 4.5-4.8 0 2.4-1.4 4.5-4.5 4.8Z"/><path d="M13 11c3.2 0 4.8 2.2 4.8 4.5-2.4 0-4.5-1.4-4.8-4.5Z"/></svg>',
  diamond: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><polygon points="6 3 18 3 22 9 12 21 2 9 6 3"/><line x1="2" y1="9" x2="22" y2="9"/><polyline points="12 21 8.5 9 12 3 15.5 9 12 21"/></svg>',
  infinity: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/></svg>',
  crown: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m2 7 5 5 5-7 5 7 5-5-2 12H4L2 7Z"/><line x1="4" y1="21" x2="20" y2="21"/></svg>',
  none: ''
};

/* --- Formatting & Safety Helpers --- */
function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toFaDigits(input) {
  const map = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(input).replace(/\d/g, d => map[Number(d)]);
}

function normalizeAsciiDigits(input) {
  const fa = '۰۱۲۳۴۵۶۷۸۹';
  const ar = '٠١٢٣٤٥٦٧٨٩';
  return String(input ?? '')
    .replace(/[۰-۹]/g, ch => String(fa.indexOf(ch)))
    .replace(/[٠-٩]/g, ch => String(ar.indexOf(ch)));
}

function formatToman(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return 'در حال بروزرسانی';
  return toFaDigits(Math.round(amount).toLocaleString('en-US')) + ' تومان';
}

function formatGrams(g) {
  if (g === null || g === undefined || isNaN(Number(g)) || Number(g) <= 0) return 'وزن استعلامی';
  return toFaDigits(Number(g).toFixed(2)) + ' گرم';
}

function isPartnerApproved() {
  return state.partner?.status === 'approved';
}

function computeProductPrice(product) {
  const approved = isPartnerApproved();
  const wagePct = Number(product.wholesaleWage ?? product.retailWage ?? 3.8);
  if (!approved) {
    return { approved: false, synced: false, weightPending: false, rawGold: null, wagePct: null, wageAmount: null, total: null };
  }
  const hasFixedWeight = Number(product.weight) > 0;
  if (!hasFixedWeight) {
    return { approved: true, synced: false, weightPending: true, rawGold: null, wagePct, wageAmount: null, total: null };
  }
  if (!state.gold18kRate) {
    return { approved: true, synced: false, weightPending: false, rawGold: null, wagePct, wageAmount: null, total: null };
  }
  const karatFactor = product.carat / 750;
  const rawGold = product.weight * state.gold18kRate * karatFactor;
  const wageAmount = rawGold * (wagePct / 100);
  return {
    approved: true,
    synced: true,
    weightPending: false,
    rawGold,
    wagePct,
    wageAmount,
    total: rawGold + wageAmount
  };
}

function showToast(message) {
  const stack = document.getElementById('toast-stack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = message;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

/* --- Theme & Mobile Nav --- */
function syncThemeMeta(isDark) {
  const themeMeta = document.getElementById('meta-theme-color');
  if (themeMeta) themeMeta.setAttribute('content', isDark ? '#0B0A08' : '#FDFCF9');
  const appleStatus = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (appleStatus) appleStatus.setAttribute('content', isDark ? 'black-translucent' : 'default');
}

function toggleTheme() {
  const root = document.documentElement;
  const isDark = root.classList.toggle('dark');
  const label = document.getElementById('theme-label');
  if (label) label.textContent = isDark ? 'تم سفید' : 'تم شب';
  syncThemeMeta(isDark);
  try { localStorage.setItem('dilan_theme_v2', isDark ? 'dark' : 'light'); } catch (_) {}
}

function toggleMobileNav(forceState) {
  const el = document.getElementById('mobile-nav-drawer');
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  if (!el) return;
  const open = typeof forceState === 'boolean' ? el.classList.toggle('open', forceState) : el.classList.toggle('open');
  if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(open));
}

/* --- Hero Spotlight Switcher --- */
function selectHeroSlide(idx) {
  const slides = window.DILAN_HERO_SLIDES || [];
  if (!slides[idx]) return;
  state.heroSlideIndex = idx;
  const img = document.getElementById('hero-main-img');
  const kicker = document.getElementById('hero-slide-kicker');
  const title = document.getElementById('hero-slide-title');
  if (!img || !kicker || !title) return;

  img.style.opacity = '0.35';
  setTimeout(() => {
    img.src = slides[idx].image;
    kicker.textContent = slides[idx].kicker;
    title.textContent = slides[idx].title;
    img.style.opacity = '1';
  }, 190);

  document.querySelectorAll('.slide-idx-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === idx);
  });
}

function isCategoryPage() {
  return document.body?.dataset?.page === 'category';
}

function getCategoryFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('cat') || 'all';
  const exists = (window.DILAN_CATEGORIES || []).some(c => c.id === raw);
  return exists ? raw : 'all';
}

function savePersistedState() {
  try {
    localStorage.setItem(DILAN_STATE_KEY, JSON.stringify({
      cart: state.cart,
      gold18kRate: state.gold18kRate,
      buy18kRate: state.buy18kRate,
      partner: state.partner
    }));
  } catch (_) {}
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(DILAN_STATE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.cart)) state.cart = saved.cart;
    if (typeof saved.gold18kRate === 'number' && saved.gold18kRate > 0) state.gold18kRate = saved.gold18kRate;
    if (typeof saved.buy18kRate === 'number' && saved.buy18kRate > 0) state.buy18kRate = saved.buy18kRate;
    if (saved.partner && typeof saved.partner === 'object') {
      state.partner = { ...defaultPartnerState(), ...saved.partner };
      if (!['guest', 'pending', 'approved'].includes(state.partner.status)) {
        state.partner.status = 'guest';
      }
    }
  } catch (_) {}
}

/* --- Partner Verification Gate & UI Sync --- */
function handleRateBarClick() {
  if (!isPartnerApproved()) {
    showToast('مشاهده و تنظیم مظنه همکار پس از ثبت‌نام و تایید هویت واحد صنفی فعال می‌شود.');
    openPartnerPortal(state.partner.status === 'pending' ? 'status' : 'register');
    return;
  }
  openModal('rate-modal');
}

function refreshAllPartnerViews() {
  renderPartnerPortalUI();
  syncHeaderMarketUI();
  renderCatalog();
  updateLaserStudio();
  updateGoldCalculator();
  updateStackBuilder();
  renderCart();
}

function renderPartnerPortalUI() {
  const p = state.partner;
  const approved = isPartnerApproved();
  const isPending = p.status === 'pending';

  // 1. Top utility bar status
  const barArea = document.getElementById('partner-bar-area');
  if (barArea) {
    if (approved) {
      barArea.innerHTML = `
        <span class="partner-status-pill status-approved">همکار تاییدشده: ${escHtml(p.shopName || 'واحد صنفی')}</span>
        <span class="mode-divider" aria-hidden="true"></span>
        <button type="button" class="mode-link-btn active" onclick="openPartnerPortal('status')">پنل همکار</button>
      `;
    } else if (isPending) {
      barArea.innerHTML = `
        <span class="partner-status-pill status-pending">در انتظار تایید مدیریت (${escHtml(p.shopName || p.applicationId)})</span>
        <span class="mode-divider" aria-hidden="true"></span>
        <button type="button" class="mode-link-btn active" onclick="openPartnerPortal('status')">پیگیری / کد تایید</button>
      `;
    } else {
      barArea.innerHTML = `
        <span class="partner-status-pill status-guest">حساب مهمان • قیمت قفل</span>
        <span class="mode-divider" aria-hidden="true"></span>
        <button type="button" class="mode-link-btn active" onclick="openPartnerPortal('register')">ثبت‌نام / ورود همکاران</button>
      `;
    }
  }

  // 2. Header Partner CTA button
  const headerBtn = document.getElementById('header-partner-btn');
  const headerLabel = document.getElementById('header-partner-label');
  if (headerBtn && headerLabel) {
    headerBtn.classList.toggle('is-pending', isPending);
    headerBtn.classList.toggle('is-approved', approved);
    const svgEl = headerBtn.querySelector('svg');
    if (svgEl) {
      svgEl.outerHTML = approved
        ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>'
        : isPending
          ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>'
          : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>';
    }
    headerLabel.textContent = approved
      ? 'پنل همکار'
      : (isPending ? 'در انتظار تایید' : 'ثبت‌نام همکار');
  }

  // 3. Homepage Hero CTA & Wage metric
  const heroBtn = document.getElementById('hero-partner-cta');
  const heroLabel = document.getElementById('hero-partner-cta-label');
  const heroWageStat = document.getElementById('hero-wage-stat');
  if (heroBtn && heroLabel) {
    if (approved) {
      heroLabel.textContent = 'مشاهده لیست قیمت و ثبت حواله';
      heroBtn.onclick = () => {
        document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
      };
    } else if (isPending) {
      heroLabel.textContent = 'پیگیری تایید و ورود کد فعال‌سازی';
      heroBtn.onclick = () => openPartnerPortal('status');
    } else {
      heroLabel.textContent = 'ثبت‌نام همکاران و ارسال مشخصات';
      heroBtn.onclick = () => openPartnerPortal('register');
    }
  }
  if (heroWageStat) {
    heroWageStat.textContent = approved ? '۳.۵٪ – ۳.۹٪' : 'پس از تایید مدیریت';
  }

  // 4. Catalog Eyebrow & Rate Trigger
  const eyebrow = document.getElementById('catalog-mode-eyebrow');
  if (eyebrow) {
    if (approved) {
      eyebrow.textContent = isCategoryPage()
        ? 'پخش عمده همکار تاییدشده • اجرت بنکداری (۳.۵٪ – ۳.۹٪)'
        : 'ویترین همکار تاییدشده • اجرت بنکداری (۳.۵٪ – ۳.۹٪)';
    } else {
      eyebrow.textContent = isCategoryPage()
        ? 'پخش عمده کارگاهی • قیمت و اجرت ویژه همکاران تاییدشده'
        : 'کاتالوگ پرفروش ویترین • قیمت و اجرت ویژه همکاران تاییدشده';
    }
  }

  const rateBtn = document.getElementById('catalog-rate-btn');
  if (rateBtn) {
    rateBtn.textContent = approved ? 'تنظیم مظنه دستی همکار' : 'ثبت‌نام برای مشاهده قیمت';
  }

  // 5. Catalog Gate Notice Banner
  const banner = document.getElementById('catalog-partner-banner');
  if (banner) {
    if (approved) {
      banner.innerHTML = `
        <div class="b2b-gate-banner is-approved">
          <div class="b2b-gate-banner-copy">
            <div class="b2b-gate-banner-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div>
              <div style="font-size:13px; font-weight:600; color:var(--text-primary);">حساب همکاری «${escHtml(p.shopName)}» فعال است</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">اجرت‌های عمده، جزئیات پکی و ثبت حواله وزن طلایی در سراسر کاتالوگ باز شده‌اند.</div>
            </div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" onclick="openPartnerPortal('status')">مشاهده پنل همکار</button>
        </div>
      `;
    } else if (isPending) {
      banner.innerHTML = `
        <div class="b2b-gate-banner">
          <div class="b2b-gate-banner-copy">
            <div class="b2b-gate-banner-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>
            </div>
            <div>
              <div style="font-size:13px; font-weight:600; color:var(--text-primary);">پرونده «${escHtml(p.shopName)}» (${escHtml(p.applicationId)}) در انتظار تایید مدیریت است</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">مدارک ثبت شد؛ جهت تسریع تایید پرونده در واتساپ ارسال کنید یا کد فعال‌سازی دریافتی را وارد نمایید.</div>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="sendPartnerRegistrationToWhatsApp()">ارسال مدارک در واتساپ</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="openPartnerPortal('status')">ورود کد تایید</button>
          </div>
        </div>
      `;
    } else {
      banner.innerHTML = `
        <div class="b2b-gate-banner">
          <div class="b2b-gate-banner-copy">
            <div class="b2b-gate-banner-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <div>
              <div style="font-size:13px; font-weight:600; color:var(--text-primary);">نمایش اجرت عمده و قیمت‌ها صرفاً پس از ثبت‌نام و تایید همکار</div>
              <div style="font-size:11.5px; color:var(--text-secondary);">طلافروشان و گالری‌های محترم ابتدا مشخصات واحد صنفی و پروانه کسب خود را ثبت کنند.</div>
            </div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="openPartnerPortal('register')">ثبت‌نام واحد صنفی</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="openPartnerPortal('login')">ورود همکار با کد</button>
          </div>
        </div>
      `;
    }
  }

  // 6. Pre-fill Drawer inputs if empty
  const cartShopInput = document.getElementById('checkout-customer-name');
  const cartPhoneInput = document.getElementById('checkout-customer-phone');
  if (cartShopInput && p.shopName && !cartShopInput.value) cartShopInput.value = p.shopName;
  if (cartPhoneInput && p.phone && !cartPhoneInput.value) cartPhoneInput.value = p.phone;
}

function openPartnerPortal(mode) {
  if (mode === 'login' || mode === 'register') {
    state.partnerModalTab = mode;
  } else if (state.partner.status === 'guest') {
    state.partnerModalTab = 'register';
  }
  renderPartnerModalBody();
  openModal('b2b-modal');
}

function switchPartnerModalTab(tab) {
  state.partnerModalTab = tab;
  renderPartnerModalBody();
}

function handleDocFileChange(input) {
  const file = input.files?.[0];
  if (!file) return;
  state.draftDocName = file.name;
  state.draftDocPreviewData = '';

  if (file.type.startsWith('image/')) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 340;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        try {
          state.draftDocPreviewData = canvas.toDataURL('image/jpeg', 0.72);
        } catch (_) {}
        updateDocPreviewBox();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  } else {
    updateDocPreviewBox();
  }
}

function updateDocPreviewBox() {
  const wrap = document.getElementById('b2b-doc-preview-box');
  if (!wrap) return;
  if (!state.draftDocName) {
    wrap.innerHTML = '';
    return;
  }
  wrap.innerHTML = `
    <div class="b2b-upload-preview">
      ${state.draftDocPreviewData ? `<img src="${state.draftDocPreviewData}" alt="پیش‌نمایش مدرک صنفی">` : ''}
      <div>
        <div style="font-weight:600; color:var(--text-primary);">${escHtml(state.draftDocName)}</div>
        <div style="color:var(--text-secondary);">پیوست آماده تایید و ارسال همراه مشخصات</div>
      </div>
    </div>
  `;
}

function renderPartnerModalBody() {
  const body = document.getElementById('b2b-modal-body');
  const titleEl = document.getElementById('b2b-modal-title');
  if (!body) return;

  const p = state.partner;

  // Approved Partner Profile View
  if (p.status === 'approved') {
    if (titleEl) titleEl.textContent = 'پنل اختصاصی همکار تاییدشده';
    body.innerHTML = `
      <div class="b2b-status-card is-approved">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
          <div>
            <span class="partner-status-pill status-approved">✓ تایید مدیریت دیلان</span>
            <h4 style="margin:8px 0 0; font-size:17px; font-weight:600;">${escHtml(p.shopName || 'گالری همکار')}</h4>
          </div>
          <span class="tnum" style="font-size:12px; color:var(--emerald); font-weight:600;">کد عضویت: ${escHtml(p.applicationId || 'DLN-VIP')}</span>
        </div>

        <div class="b2b-dossier-grid">
          <div><span style="color:var(--text-muted);">مدیر / صاحب جواز:</span> <strong>${escHtml(p.ownerName || 'همکار صنف')}</strong></div>
          <div><span style="color:var(--text-muted);">استان و شهر:</span> <strong>${escHtml([p.province, p.city].filter(Boolean).join(' - ') || '—')}</strong></div>
          <div><span style="color:var(--text-muted);">شماره تماس:</span> <strong class="ltr-num tnum" dir="ltr">${escHtml(p.phone || '—')}</strong></div>
          <div><span style="color:var(--text-muted);">پروانه / شناسه صنفی:</span> <strong class="tnum">${escHtml(p.licenseNo || 'تاییدشده')}</strong></div>
        </div>

        <div style="font-size:12.5px; color:var(--text-secondary); line-height:1.8;">
          دسترسی شما به مشاهده درصد اجرت همکاری (۳.۵٪ تا ۳.۹٪)، محاسبه‌گر تسویه آبشده، تنظیم مظنه و ثبت حواله عمده فعال است.
        </div>

        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" onclick="closeModal('b2b-modal'); openModal('rate-modal');">تنظیم مظنه ۱۸ عیار</button>
          <button type="button" class="btn btn-outline" onclick="closeModal('b2b-modal'); toggleCartDrawer(true);">باز کردن حواله عمده</button>
          <button type="button" class="btn-text-link" style="background:none; border-top:0; border-inline:0; cursor:pointer; color:var(--rose);" onclick="logoutPartnerAccount()">خروج از حساب همکار</button>
        </div>
      </div>
    `;
    return;
  }

  // Pending Verification Status View
  if (p.status === 'pending' && state.partnerModalTab !== 'register-edit') {
    if (titleEl) titleEl.textContent = 'پرونده همکار در انتظار تایید مدیریت';
    body.innerHTML = `
      <div class="b2b-status-card">
        <div style="display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
          <span class="partner-status-pill status-pending">⏳ در انتظار بررسی و تایید مدیر بنکداری</span>
          <span class="tnum" style="font-size:12px; color:var(--gold-ink); font-weight:600;">کد پیگیری: ${escHtml(p.applicationId)}</span>
        </div>

        <p style="margin:0; font-size:12.5px; color:var(--text-secondary); line-height:1.85;">
          اطلاعات فروشگاه شما ثبت گردید. طبق ضوابط صنف طلا، قیمت‌ها و درصد اجرت‌های عمده تا زمان تایید جواز کسب قفل می‌مانند. لطفاً مشخصات را در واتساپ برای مدیریت ارسال کنید تا کد فعال‌سازی دریافت نمایید.
        </p>

        <div class="b2b-dossier-grid">
          <div><span style="color:var(--text-muted);">واحد صنفی:</span> <strong>${escHtml(p.shopName)}</strong></div>
          <div><span style="color:var(--text-muted);">نام مدیر:</span> <strong>${escHtml(p.ownerName)}</strong></div>
          <div><span style="color:var(--text-muted);">موقعیت:</span> <strong>${escHtml(p.province)} • ${escHtml(p.city)}</strong></div>
          <div><span style="color:var(--text-muted);">موبایل واتساپ:</span> <strong class="ltr-num tnum" dir="ltr">${escHtml(p.phone)}</strong></div>
          <div><span style="color:var(--text-muted);">تلفن مغازه:</span> <strong class="ltr-num tnum" dir="ltr">${escHtml(p.landline)}</strong></div>
          <div><span style="color:var(--text-muted);">جواز کسب:</span> <strong class="tnum">${escHtml(p.licenseNo)}</strong></div>
          <div style="grid-column:1/-1;"><span style="color:var(--text-muted);">مدرک پیوست‌شده:</span> <strong>${escHtml(p.docName || 'ارسال از طریق واتساپ')}</strong></div>
        </div>

        <button type="button" class="btn btn-primary" onclick="sendPartnerRegistrationToWhatsApp()">
          ارسال مشخصات پرونده در واتساپ مدیریت دیلان
        </button>

        <form onsubmit="submitActivationCode(event)" style="display:grid; gap:10px; padding-top:12px; border-top:1px dashed var(--border-gold);">
          <label class="field-label" for="pending-activation-code">کد فعال‌سازی دریافت‌شده از مدیریت:</label>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <input type="text" id="pending-activation-code" name="activationCode" autocomplete="off" spellcheck="false" required class="input-field tnum ltr-num" dir="ltr" placeholder="کد تایید مدیریت…" style="flex:1; min-width:180px;">
            <button type="submit" class="btn btn-outline">تایید و نمایش قیمت</button>
          </div>
        </form>

        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; font-size:11.5px;">
          <button type="button" class="btn-text-link" style="background:none; border-top:0; border-inline:0; cursor:pointer;" onclick="editPendingRegistration()">ویرایش اطلاعات پرونده</button>
          <button type="button" class="btn-text-link" style="background:none; border-top:0; border-inline:0; cursor:pointer; color:var(--text-muted);" onclick="logoutPartnerAccount()">لغو و بازگشت</button>
        </div>
      </div>
    `;
    return;
  }

  // Guest (Register / Code Login Tabs)
  if (titleEl) titleEl.textContent = 'ثبت‌نام واحدهای صنفی و احراز هویت';
  const activeTab = state.partnerModalTab === 'login' ? 'login' : 'register';
  const preDoc = p.docName || state.draftDocName;
  const preDocImg = p.docPreviewData || state.draftDocPreviewData;
  if (preDoc && !state.draftDocName) state.draftDocName = preDoc;
  if (preDocImg && !state.draftDocPreviewData) state.draftDocPreviewData = preDocImg;

  body.innerHTML = `
    <div class="b2b-modal-tabs" role="tablist">
      <button type="button" class="b2b-modal-tab ${activeTab === 'register' ? 'active' : ''}" onclick="switchPartnerModalTab('register')">
        ثبت‌نام مغازه / گالری جدید
      </button>
      <button type="button" class="b2b-modal-tab ${activeTab === 'login' ? 'active' : ''}" onclick="switchPartnerModalTab('login')">
        ورود همکار تاییدشده (با کد)
      </button>
    </div>

    ${activeTab === 'login' ? `
      <p style="font-size:12.5px; font-weight:300; color:var(--text-secondary); margin-top:0; line-height:1.85;">
        اگر پیش‌تر مشخصات مغازه شما توسط مدیریت بنکداری دیلان تایید شده است، نام گالری و کد فعال‌سازی اختصاصی خود را وارد نمایید تا لیست قیمت و اجرت همکاران باز شود.
      </p>
      <form onsubmit="submitPartnerLogin(event)" style="display:grid; gap:12px;">
        <div class="form-grid-2">
          <div>
            <label class="field-label" for="login-shop-name">نام گالری / واحد صنفی</label>
            <input type="text" id="login-shop-name" name="loginShopName" autocomplete="organization" required class="input-field" value="${escHtml(p.shopName)}" placeholder="مثلاً جواهری پارسا…">
          </div>
          <div>
            <label class="field-label" for="login-phone">شماره همراه همکار</label>
            <input type="tel" id="login-phone" name="loginPhone" autocomplete="tel" inputmode="tel" spellcheck="false" required class="input-field tnum" value="${escHtml(p.phone)}" placeholder="0912xxxxxxx">
          </div>
        </div>
        <div>
          <label class="field-label" for="login-activation-code">کد فعال‌سازی دریافتی از مدیریت دیلان</label>
          <input type="text" id="login-activation-code" name="loginCode" autocomplete="off" spellcheck="false" required class="input-field tnum ltr-num" dir="ltr" placeholder="کد تایید همکار…">
        </div>
        <button type="submit" class="btn btn-primary">تایید و نمایش قیمت</button>
      </form>
    ` : `
      <p style="font-size:12.5px; color:var(--text-secondary); margin-top:0; line-height:1.85;">
        برای حفظ حریم قیمت‌های عمده در صنف طلا، ابتدا مشخصات مغازه و شماره پروانه کسب را ثبت کنید؛ پس از بررسی و تایید مدیریت، دسترسی به اجرت‌ها و ثبت حواله باز می‌شود.
      </p>
      <form onsubmit="submitB2BForm(event)" style="display:grid; gap:12px;">
        <div class="form-grid-2">
          <div>
            <label class="field-label" for="b2b-shop-name">نام گالری / واحد صنفی *</label>
            <input type="text" id="b2b-shop-name" name="shopName" autocomplete="organization" required class="input-field" value="${escHtml(p.shopName)}" placeholder="مثلاً جواهری پارسا…">
          </div>
          <div>
            <label class="field-label" for="b2b-owner-name">نام و نام خانوادگی مدیر / صاحب جواز *</label>
            <input type="text" id="b2b-owner-name" name="ownerName" autocomplete="name" required class="input-field" value="${escHtml(p.ownerName)}" placeholder="نام مالک مغازه…">
          </div>
        </div>

        <div class="form-grid-2">
          <div>
            <label class="field-label" for="b2b-phone">شماره موبایل (واتساپ) *</label>
            <input type="tel" id="b2b-phone" name="mobilePhone" autocomplete="tel" inputmode="tel" spellcheck="false" required class="input-field tnum" value="${escHtml(p.phone)}" placeholder="0912xxxxxxx">
          </div>
          <div>
            <label class="field-label" for="b2b-landline">تلفن ثابت مغازه *</label>
            <input type="tel" id="b2b-landline" name="landline" autocomplete="tel-local" inputmode="tel" spellcheck="false" required class="input-field tnum" value="${escHtml(p.landline)}" placeholder="0215561xxxx">
          </div>
        </div>

        <div class="form-grid-2">
          <div>
            <label class="field-label" for="b2b-province">استان *</label>
            <select id="b2b-province" class="select-field">
              ${['تهران', 'اصفهان', 'خراسان رضوی', 'فارس', 'آذربایجان شرقی', 'البرز', 'خوزستان', 'مازندران', 'سایر استان‌ها'].map(prov => `<option value="${prov}" ${p.province === prov ? 'selected' : ''}>${prov}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="b2b-city">شهر *</label>
            <input type="text" id="b2b-city" name="city" autocomplete="address-level2" required class="input-field" value="${escHtml(p.city)}" placeholder="مثلاً تهران، شیراز یا تبریز…">
          </div>
        </div>

        <div class="form-grid-2">
          <div>
            <label class="field-label" for="b2b-activity">نوع فعالیت صنفی *</label>
            <select id="b2b-activity" class="select-field">
              ${['طلافروشی ویترین‌دار', 'آنلاین‌شاپ دارای مجوز', 'بنکدار و پخش‌کننده', 'کارگاه طلاسازی'].map(act => `<option value="${act}" ${p.activityType === act ? 'selected' : ''}>${act}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="b2b-license">شماره پروانه کسب / شناسه صنفی *</label>
            <input type="text" id="b2b-license" name="licenseNo" autocomplete="off" inputmode="numeric" spellcheck="false" required class="input-field tnum" value="${escHtml(p.licenseNo)}" placeholder="مثلاً ۰۴۱۸۹۲۰۰">
          </div>
        </div>

        <div class="form-grid-2">
          <div>
            <label class="field-label" for="b2b-postal">کد پستی ۱۰ رقمی (اختیاری)</label>
            <input type="text" id="b2b-postal" name="postalCode" autocomplete="postal-code" inputmode="numeric" spellcheck="false" class="input-field tnum" value="${escHtml(p.postalCode)}" placeholder="کد پستی مغازه…">
          </div>
          <div>
            <label class="field-label" for="b2b-address">نشانی دقیق واحد صنفی *</label>
            <input type="text" id="b2b-address" name="streetAddress" autocomplete="street-address" required class="input-field" value="${escHtml(p.address)}" placeholder="راسته بازار، پاساژ، پلاک…">
          </div>
        </div>

        <div>
          <span class="field-label">تصویر پروانه کسب یا کارت ویزیت واحد صنفی</span>
          <label class="b2b-upload-dropzone" for="b2b-doc-file">
            <span style="font-size:12px; color:var(--text-secondary);">انتخاب تصویر جواز کسب یا کارت ویزیت (JPG / PNG / PDF)</span>
            <span class="btn btn-outline btn-sm">انتخاب فایل</span>
            <input type="file" id="b2b-doc-file" accept="image/*,.pdf" style="display:none;" onchange="handleDocFileChange(this)">
          </label>
          <div id="b2b-doc-preview-box"></div>
        </div>

        <label style="display:flex; align-items:flex-start; gap:8px; font-size:11.5px; color:var(--text-secondary); cursor:pointer;">
          <input type="checkbox" id="b2b-guild-agree" required style="margin-top:3px;">
          <span>تایید می‌کنم فعال رسمی صنف طلا و جواهر هستم و اطلاعات ثبت‌شده جهت راستی‌آزمایی مدیریت بنکداری دیلان صحیح است.</span>
        </label>

        <button type="submit" class="btn btn-primary">ثبت مشخصات و ارسال برای تایید مدیریت</button>
      </form>
    `}
  `;
  updateDocPreviewBox();
}

function submitB2BForm(e) {
  e.preventDefault();
  const appId = state.partner.applicationId || `DLN-B2B-${Date.now().toString().slice(-4)}`;
  state.partner = {
    status: 'pending',
    applicationId: appId,
    submittedAt: new Date().toLocaleDateString('fa-IR'),
    shopName: document.getElementById('b2b-shop-name')?.value.trim() || '',
    ownerName: document.getElementById('b2b-owner-name')?.value.trim() || '',
    phone: document.getElementById('b2b-phone')?.value.trim() || '',
    landline: document.getElementById('b2b-landline')?.value.trim() || '',
    province: document.getElementById('b2b-province')?.value || 'تهران',
    city: document.getElementById('b2b-city')?.value.trim() || '',
    activityType: document.getElementById('b2b-activity')?.value || 'طلافروشی ویترین‌دار',
    licenseNo: document.getElementById('b2b-license')?.value.trim() || '',
    postalCode: document.getElementById('b2b-postal')?.value.trim() || '',
    address: document.getElementById('b2b-address')?.value.trim() || '',
    docName: state.draftDocName || 'ارسال از طریق واتساپ',
    docPreviewData: state.draftDocPreviewData || ''
  };
  state.partnerModalTab = 'status';
  savePersistedState();
  refreshAllPartnerViews();
  renderPartnerModalBody();
  showToast(`پرونده «${state.partner.shopName}» ثبت شد و در انتظار تایید مدیریت است.`);
}

function editPendingRegistration() {
  state.partnerModalTab = 'register-edit';
  renderPartnerModalBody();
}

function submitActivationCode(e) {
  e.preventDefault();
  const codeRaw = normalizeAsciiDigits(document.getElementById('pending-activation-code')?.value || '').trim().toUpperCase();
  if (!DILAN_ACTIVATION_CODES.includes(codeRaw)) {
    showToast('کد فعال‌سازی نامعتبر است؛ لطفاً کد تاییدشده از مدیریت دیلان را وارد کنید.');
    return;
  }
  state.partner.status = 'approved';
  state.partnerModalTab = 'status';
  savePersistedState();
  refreshAllPartnerViews();
  renderPartnerModalBody();
  showToast(`حساب همکار «${state.partner.shopName}» تایید شد و قیمت‌ها باز شدند.`);
}

function submitPartnerLogin(e) {
  e.preventDefault();
  const shopName = document.getElementById('login-shop-name')?.value.trim() || 'همکار صنف';
  const phone = document.getElementById('login-phone')?.value.trim() || '';
  const codeRaw = normalizeAsciiDigits(document.getElementById('login-activation-code')?.value || '').trim().toUpperCase();
  if (!DILAN_ACTIVATION_CODES.includes(codeRaw)) {
    showToast('کد فعال‌سازی نامعتبر است؛ در صورت نداشتن کد ابتدا ثبت‌نام کنید.');
    return;
  }
  state.partner = {
    ...defaultPartnerState(),
    ...state.partner,
    status: 'approved',
    applicationId: state.partner.applicationId || `DLN-B2B-${Date.now().toString().slice(-4)}`,
    shopName,
    phone
  };
  state.partnerModalTab = 'status';
  savePersistedState();
  refreshAllPartnerViews();
  renderPartnerModalBody();
  showToast(`خوش آمدید «${shopName}»؛ دسترسی همکار فعال شد.`);
}

function logoutPartnerAccount() {
  state.partner = defaultPartnerState();
  state.gold18kRate = null;
  state.buy18kRate = null;
  state.partnerModalTab = 'register';
  savePersistedState();
  refreshAllPartnerViews();
  renderPartnerModalBody();
  showToast('از حساب همکار خارج شدید؛ قیمت‌ها مجدداً قفل شدند.');
}

function sendPartnerRegistrationToWhatsApp() {
  const p = state.partner;
  const lines = [
    `سلام مدیریت بنکداری گالری طلا دیلان`,
    `درخواست ثبت‌نام و احراز هویت همکار صنف (${p.applicationId || 'جدید'}):`,
    `• نام گالری / واحد صنفی: ${p.shopName}`,
    `• نام مدیر / صاحب جواز: ${p.ownerName}`,
    `• نوع فعالیت: ${p.activityType}`,
    `• استان / شهر: ${p.province} - ${p.city}`,
    `• تلفن ثابت مغازه: ${p.landline}`,
    `• موبایل (واتساپ): ${p.phone}`,
    `• شماره پروانه کسب: ${p.licenseNo}`,
    p.postalCode ? `• کد پستی: ${p.postalCode}` : '',
    `• نشانی: ${p.address}`,
    `• تصویر مدرک: ${p.docName || 'همراه پیام ارسال می‌گردد'}`,
    `لطفاً پس از بررسی، کد فعال‌سازی پنل همکاران را ارسال فرمایید.`
  ].filter(Boolean);
  window.open(`https://wa.me/${window.DILAN_BRAND.whatsappMain}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
}

/* --- Circular Category Medallions (Links to Dedicated Category Page) --- */
function renderCategories() {
  const grid = document.getElementById('category-bento-grid');
  if (!grid) return;
  grid.innerHTML = window.DILAN_CATEGORIES.map(cat => {
    const count = cat.id === 'all'
      ? window.DILAN_PRODUCTS.length
      : window.DILAN_PRODUCTS.filter(p => p.category === cat.id).length;
    return `
      <a href="category.html?cat=${encodeURIComponent(cat.id)}" class="cat-circle-item">
        <div class="cat-circle-ring">
          <div class="cat-circle-photo">
            <img src="${cat.image}" alt="${cat.title}" width="100" height="100" decoding="async">
          </div>
          <span class="cat-circle-count tnum">${toFaDigits(count)}</span>
        </div>
        <span class="cat-circle-title">${cat.title}</span>
        <span class="cat-circle-sub">${cat.subtitle}</span>
      </a>
    `;
  }).join('');
}

function renderCategoryHero() {
  if (!isCategoryPage()) return;
  const cat = (window.DILAN_CATEGORIES || []).find(c => c.id === state.activeCategory)
    || window.DILAN_CATEGORIES?.[0];
  if (!cat) return;

  document.title = `${cat.title} | بنکداری گالری طلا دیلان`;
  const crumb = document.getElementById('cat-hero-crumb');
  const title = document.getElementById('cat-hero-title');
  const sub = document.getElementById('cat-hero-sub');
  const desc = document.getElementById('cat-hero-desc');
  const img = document.getElementById('cat-hero-img');

  if (crumb) crumb.textContent = cat.title;
  if (title) title.textContent = cat.title;
  if (sub) sub.textContent = cat.subtitle;
  if (desc) desc.textContent = cat.description || '';
  if (img) {
    img.src = cat.image;
    img.alt = cat.title;
  }
}

/* --- Clean Gallery Catalog & Dedicated Category Listing --- */
function renderCatalogTabs() {
  const tabsWrap = document.getElementById('catalog-tabs');
  if (!tabsWrap) return;
  const tabs = window.DILAN_CATEGORIES.map(c => {
    const cnt = c.id === 'all'
      ? window.DILAN_PRODUCTS.length
      : window.DILAN_PRODUCTS.filter(p => p.category === c.id).length;
    return { id: c.id, title: c.title, cnt };
  });
  tabsWrap.innerHTML = tabs.map(t => `
    <button type="button" class="filter-tab ${state.activeCategory === t.id ? 'active' : ''}" onclick="setCategory('${t.id}')">
      ${t.title} <span class="tnum" style="opacity:0.7; font-size:10.5px;">(${toFaDigits(t.cnt)})</span>
    </button>
  `).join('');
}

function setCategory(catId, pushHistory = true) {
  state.activeCategory = catId;
  if (pushHistory && isCategoryPage()) {
    const url = new URL(window.location.href);
    url.searchParams.set('cat', catId);
    window.history.pushState({ catId }, '', url.toString());
  }
  renderCategoryHero();
  renderCatalogTabs();
  renderCatalog(true);
}

function toggleReadyOnly() {
  state.readyOnly = !state.readyOnly;
  document.getElementById('ready-filter-btn')?.classList.toggle('active', state.readyOnly);
  renderCatalog();
}

function renderCatalog(animateSwitch = false) {
  const grid = document.getElementById('products-grid');
  const countLabel = document.getElementById('catalog-count-label');
  if (!grid) return;

  if (animateSwitch) {
    grid.classList.remove('switching');
    void grid.offsetWidth;
    grid.classList.add('switching');
  }

  let list;
  if (isCategoryPage()) {
    const query = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
    const weightRange = document.getElementById('weight-filter')?.value || 'all';
    const sortMode = document.getElementById('sort-select')?.value || 'bestseller';

    list = window.DILAN_PRODUCTS.filter(p => {
      if (state.activeCategory !== 'all' && p.category !== state.activeCategory) return false;
      if (state.readyOnly && !p.readyToday) return false;
      const w = Number(p.weight);
      if (weightRange !== 'all' && !(w > 0)) return false;
      if (weightRange === 'light' && w >= 2) return false;
      if (weightRange === 'medium' && (w < 2 || w > 5)) return false;
      if (weightRange === 'heavy' && w <= 5) return false;
      if (query) {
        const hay = `${p.title} ${p.id} ${p.categoryFa} ${p.craftType}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortMode === 'weight-asc') return (Number(a.weight) > 0 ? a.weight : 9999) - (Number(b.weight) > 0 ? b.weight : 9999);
      if (sortMode === 'weight-desc') return (Number(b.weight) || 0) - (Number(a.weight) || 0);
      return Number(b.bestseller) - Number(a.bestseller);
    });

    if (countLabel) {
      countLabel.textContent = `${toFaDigits(list.length)} اثر`;
    }
  } else {
    list = window.DILAN_PRODUCTS.filter(p => p.featured);
    if (countLabel) {
      countLabel.textContent = `${toFaDigits(list.length)} اثر منتخب`;
    }
  }

  if (list.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:48px 20px; border:1px dashed var(--border-strong); border-radius:2px;">
        <div style="font-size:14px;">مدلی با این مشخصات یافت نشد.</div>
        <button type="button" class="btn btn-outline btn-sm" style="margin-top:12px;" onclick="resetCatalogFilters()">نمایش همه مدل‌ها</button>
      </div>
    `;
    return;
  }

  const finishColorMap = {
    'زرد ۱۸ عیار': '#D4AF6A',
    'رزگلد': '#DDA08A',
    'سفید': '#E5E7EB',
    'سفید رودیوم': '#D1D5DB',
    'زرد و سفید دو رنگ': 'linear-gradient(135deg,#D4AF6A 50%,#E5E7EB 50%)',
    'طلای ناب ۲۴ عیار (۹۹۵)': '#E8CA8B'
  };

  const approved = isPartnerApproved();
  const isPending = state.partner.status === 'pending';

  grid.innerHTML = list.map((p, idx) => {
    const pricing = computeProductPrice(p);
    const hasWeight = Number(p.weight) > 0;
    const priceLabel = pricing.synced
      ? formatToman(pricing.total)
      : (pricing.weightPending ? `اجرت ${toFaDigits(pricing.wagePct)}٪ · استعلام وزن` : 'در حال بروزرسانی');

    const priceSlotHtml = approved
      ? `<span class="price-main tnum">${priceLabel}</span>`
      : isPending
        ? `<button type="button" class="price-locked-pill is-pending" onclick="openPartnerPortal('status')">در انتظار تایید</button>`
        : `<button type="button" class="price-locked-pill" onclick="openPartnerPortal('register')">
             <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
             <span>قیمت همکار</span>
           </button>`;

    const weightText = hasWeight ? formatGrams(p.weight) : (p.weightLabel || 'وزن استعلامی');
    const subSpecText = approved && hasWeight
      ? `${weightText} · اجرت همکار ${toFaDigits(pricing.wagePct)}٪`
      : `${weightText} · پک ${toFaDigits(p.wholesalePack)} عددی`;

    const actionTrayBtn = approved
      ? `<button type="button" class="hover-action-btn hover-add-btn" onclick="addToCart('${p.id}')">+ پک (${toFaDigits(p.wholesalePack)})</button>`
      : `<button type="button" class="hover-action-btn hover-add-btn" onclick="openPartnerPortal('${isPending ? 'status' : 'register'}')">${isPending ? 'کد تایید' : 'ثبت‌نام همکار'}</button>`;

    const imgLoading = (!isCategoryPage() || idx < 8) ? 'eager' : 'lazy';

    return `
      <article class="product-card">
        <div class="product-media"
             onmouseenter="const img=this.querySelector('img'); if(img.dataset.alt) img.src=img.dataset.alt;"
             onmouseleave="const img=this.querySelector('img'); img.src=img.dataset.main;">
          <button type="button" class="product-media-btn" onclick="openQuickView('${p.id}')" aria-label="مشاهده جزئیات ${escHtml(p.title)}">
            <img src="${p.image}" data-main="${p.image}" data-alt="${p.altImage || p.image}" alt="${escHtml(p.title)}" width="400" height="500" loading="${imgLoading}" decoding="async">
          </button>

          <div class="product-hover-bar">
            <button type="button" class="hover-action-btn" onclick="openQuickView('${p.id}')">مشخصات فنی</button>
            ${actionTrayBtn}
          </div>
        </div>

        <div class="product-info">
          <div class="product-info-top">
            <span>${p.categoryFa} · <span class="tnum" translate="no">${p.id}</span></span>
            <div class="swatch-dots" aria-label="رنگ طلا">
              ${p.finishes.map(f => `<span class="swatch-dot" style="background:${finishColorMap[f] || '#D4AF6A'};" title="${f}"></span>`).join('')}
            </div>
          </div>

          <h3 class="product-title"><button type="button" class="product-title-btn" onclick="openQuickView('${p.id}')">${escHtml(p.title)}</button></h3>

          <div class="product-specs-row">
            <span class="tnum" style="color:var(--text-secondary);">${subSpecText}</span>
            ${priceSlotHtml}
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function selectCardSwatch(el) {
  el.parentElement.querySelectorAll('.swatch-dot').forEach(d => d.classList.remove('selected'));
  el.classList.add('selected');
}

function resetCatalogFilters() {
  state.activeCategory = 'all';
  state.readyOnly = false;
  const searchEl = document.getElementById('search-input');
  const weightEl = document.getElementById('weight-filter');
  const readyBtn = document.getElementById('ready-filter-btn');
  if (searchEl) searchEl.value = '';
  if (weightEl) weightEl.value = 'all';
  if (readyBtn) readyBtn.classList.remove('active');
  setCategory('all');
}

/* --- Quick View Macro Modal (Pointer Hover + Mobile Tap Zoom + Gated Pricing) --- */
function moveQuickViewZoom(img, event) {
  if (!window.matchMedia('(hover: hover)').matches || img.classList.contains('is-zoomed')) return;
  const rect = img.getBoundingClientRect();
  const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
  const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
  img.style.transformOrigin = `${x}% ${y}%`;
  img.style.transform = 'scale(1.65)';
}

function resetQuickViewZoom(img) {
  if (!img || img.classList.contains('is-zoomed')) return;
  img.style.transform = 'scale(1)';
}

function toggleQuickViewZoom(img, event) {
  if (!img) return;
  const hint = document.getElementById('qv-zoom-hint');
  if (img.classList.contains('is-zoomed')) {
    img.classList.remove('is-zoomed');
    img.style.transform = 'scale(1)';
    if (hint) {
      hint.textContent = window.matchMedia('(hover: hover)').matches
        ? 'بزرگنمایی ماکرو با نشانگر یا کلیک'
        : 'لمس برای بزرگنمایی ماکرو';
    }
    return;
  }
  const rect = img.getBoundingClientRect();
  const clientX = event.clientX || (rect.left + rect.width / 2);
  const clientY = event.clientY || (rect.top + rect.height / 2);
  const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
  const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
  img.classList.add('is-zoomed');
  img.style.transformOrigin = `${x}% ${y}%`;
  img.style.transform = 'scale(1.85)';
  if (hint) hint.textContent = 'برای بازگشت دوباره لمس یا کلیک کنید';
}

function openQuickView(productId) {
  const p = window.DILAN_PRODUCTS.find(item => item.id === productId);
  if (!p) return;
  const pricing = computeProductPrice(p);
  const approved = isPartnerApproved();
  const isPending = state.partner.status === 'pending';
  const zoomHintText = window.matchMedia('(hover: hover)').matches
    ? 'بزرگنمایی ماکرو با نشانگر یا کلیک'
    : 'لمس برای بزرگنمایی ماکرو';

  const packMults = [p.wholesalePack, p.wholesalePack * 2, p.wholesalePack * 5];
  const hasWeight = Number(p.weight) > 0;
  const unitWeightDisplay = hasWeight ? formatGrams(p.weight) : 'استعلام وزنی بر اساس سری انتخابی';
  const minPackDisplay = hasWeight
    ? `${toFaDigits(p.wholesalePack)} عدد (${formatGrams(p.weight * p.wholesalePack)})`
    : `${toFaDigits(p.wholesalePack)} عدد`;

  const pricingBoxHtml = approved ? `
    <div style="background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:2px; padding:14px;">
      <div class="calc-line"><span>وزن هر عدد:</span><strong class="tnum">${unitWeightDisplay}</strong></div>
      <div class="calc-line"><span>حداقل سفارش سری:</span><strong class="tnum">${minPackDisplay}</strong></div>
      <div class="calc-line"><span>اجرت همکار:</span><strong class="tnum" style="color:var(--gold-ink);">${toFaDigits(pricing.wagePct)}٪</strong></div>
      <div class="calc-line"><span>ارزش پایه هر عدد:</span><strong class="tnum">${pricing.synced ? formatToman(pricing.rawGold) : (hasWeight ? 'در حال بروزرسانی' : 'وابسته به وزن نهایی')}</strong></div>
      <div class="calc-line" style="font-size:13.5px; padding-top:8px;">
        <strong>برآورد هر عدد با اجرت همکار:</strong>
        <strong class="tnum" style="color:var(--gold-ink);">${pricing.synced ? formatToman(pricing.total) : (hasWeight ? 'در حال بروزرسانی' : 'استعلام وزنی هنگام ثبت')}</strong>
      </div>
    </div>
    <button type="button" class="btn btn-primary" onclick="addFromQuickView('${p.id}')">
      افزودن به حواله عمده
    </button>
  ` : `
    <div style="background:var(--gold-soft); border:1px solid var(--border-gold); border-radius:2px; padding:16px; display:grid; gap:10px;">
      <div class="calc-line" style="border-bottom-color:var(--border-gold);"><span>وزن استاندارد هر قطعه:</span><strong class="tnum">${unitWeightDisplay}</strong></div>
      <div class="calc-line" style="border-bottom-color:var(--border-gold);"><span>حداقل تیراژ پک همکار:</span><strong class="tnum">${toFaDigits(p.wholesalePack)} عدد</strong></div>
      <div style="font-size:12px; color:var(--text-primary); line-height:1.8;">
        ${isPending
          ? 'پرونده شما در حال بررسی توسط مدیریت است. بلافاصله پس از تایید و ثبت کد فعال‌سازی، درصد اجرت همکار و قیمت روز نمایش داده می‌شود.'
          : 'درصد اجرت همکار، فرمول تسویه آبشده و امکان ثبت حواله عمده صرفاً برای طلافروشان ثبت‌نام‌شده و تاییدشده قابل مشاهده است.'}
      </div>
      <button type="button" class="btn btn-primary" onclick="closeModal('quickview-modal'); openPartnerPortal('${isPending ? 'status' : 'register'}');">
        ${isPending ? 'پیگیری پرونده و وارد کردن کد تایید' : 'ثبت‌نام واحد صنفی برای مشاهده قیمت'}
      </button>
    </div>
  `;

  const html = `
    <div class="studio-split">
      <div>
        <div style="border-radius:2px; overflow:hidden; border:1px solid var(--border-subtle); background:var(--bg-surface); aspect-ratio:4/5; position:relative;">
          <img id="qv-main-img" class="qv-zoom-img" src="${p.image}" alt="${p.title}"
               onmousemove="moveQuickViewZoom(this, event)"
               onmouseleave="resetQuickViewZoom(this)"
               onclick="toggleQuickViewZoom(this, event)">
          <span id="qv-zoom-hint" style="position:absolute; bottom:10px; inset-inline-start:10px; font-size:10px; background:rgba(21,19,16,0.75); color:#FDFCF9; padding:4px 10px; pointer-events:none;">${zoomHintText}</span>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <span class="meta-caption">${p.categoryFa} • کد <span translate="no">${p.id}</span></span>
          <span class="tnum" style="font-size:12px; color:var(--text-secondary);">عیار ${toFaDigits(p.carat)}</span>
        </div>
        <h3 class="font-editorial" style="margin:0; font-size:21px; font-weight:500;">${escHtml(p.title)}</h3>
        <p style="margin:0; font-size:13px; color:var(--text-secondary); line-height:1.85;">${escHtml(p.description)}</p>

        <div class="form-grid-2">
          <div>
            <label class="field-label" for="qv-finish">رنگ طلا</label>
            <select id="qv-finish" class="select-field">
              ${p.finishes.map(f => `<option value="${f}">${f}</option>`).join('')}
            </select>
          </div>
          <div>
            <div class="field-label">
              <label for="${approved ? 'qv-qty' : 'qv-size'}">${approved ? 'تعداد سری حواله' : 'سایزبندی جورسایز'}</label>
              ${p.category === 'ring' ? '<button type="button" onclick="closeModal(\'quickview-modal\'); openModal(\'sizer-modal\')" style="background:none;border:0;color:var(--gold-ink);font-size:11px;cursor:pointer;padding:0;">جدول سایز</button>' : ''}
            </div>
            ${approved ? `
              <select id="qv-qty" class="select-field tnum">
                ${packMults.map(q => `<option value="${q}">${toFaDigits(q)} عدد (${hasWeight ? `وزن ${formatGrams(p.weight * q)}` : 'وزن استعلامی'})</option>`).join('')}
              </select>
            ` : `
              <select id="qv-size" class="select-field">
                ${p.sizes.map(s => `<option value="${s}">${s}</option>`).join('')}
              </select>
            `}
          </div>
        </div>

        ${pricingBoxHtml}
      </div>
    </div>
  `;
  document.getElementById('quickview-content').innerHTML = html;
  openModal('quickview-modal');
}

function addFromQuickView(productId) {
  if (!isPartnerApproved()) {
    closeModal('quickview-modal');
    openPartnerPortal(state.partner.status === 'pending' ? 'status' : 'register');
    return;
  }
  const finish = document.getElementById('qv-finish')?.value;
  const qty = parseInt(document.getElementById('qv-qty')?.value || '0', 10);
  addToCart(productId, { finish, qty: qty > 0 ? qty : undefined });
  closeModal('quickview-modal');
}

/* --- Studio Tabs --- */
function switchStudioTab(tabName) {
  document.querySelectorAll('.studio-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.studioTab === tabName);
  });
  document.querySelectorAll('.studio-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === `studio-panel-${tabName}`);
  });
}

/* --- B2B Laser Batch Studio --- */
function updateLaserStudio() {
  const nameRender = document.getElementById('laser-text-render');
  const motifRender = document.getElementById('laser-motif-render');
  const metaRender = document.getElementById('laser-meta-render');
  const weightReadout = document.getElementById('laser-weight-readout');
  const priceReadout = document.getElementById('laser-price-readout');
  const priceCaption = document.getElementById('laser-price-caption');
  const actionLabel = document.getElementById('laser-action-label');
  if (!nameRender || !motifRender || !metaRender || !weightReadout || !priceReadout) return;

  const text = (document.getElementById('laser-text-input')?.value || '').trim() || 'دیلان';
  const fontStyle = document.getElementById('laser-font-select')?.value || 'modern';
  const motifKey = document.getElementById('laser-motif-select')?.value || 'olive';
  const chain = document.getElementById('laser-chain-select')?.value || 'زنجیر ظریف ونیزی';
  const qty = parseInt(document.getElementById('laser-qty-select')?.value || '10', 10);
  const weight = parseFloat(document.getElementById('laser-weight-range')?.value || '1.65');

  nameRender.textContent = text;
  nameRender.className = `laser-name-preview style-${fontStyle}`;
  motifRender.innerHTML = LASER_MOTIF_SVGS[motifKey] || '';
  motifRender.style.display = motifKey === 'none' ? 'none' : 'inline-flex';
  metaRender.textContent = `سری ${toFaDigits(qty)} عددی • ${chain} • عیار ۷۵۰ کارگاه دیلان`;

  const totalPackWeight = weight * qty;
  weightReadout.textContent = `${toFaDigits(weight.toFixed(2))} گرم (مجموع سری: ${toFaDigits(totalPackWeight.toFixed(2))} گرم)`;

  if (!isPartnerApproved()) {
    if (priceCaption) priceCaption.textContent = 'وضعیت قیمت و اجرت همکار';
    priceReadout.textContent = state.partner.status === 'pending' ? 'در انتظار تایید مدیریت' : 'ویژه همکاران تاییدشده';
    if (actionLabel) actionLabel.textContent = 'ثبت‌نام برای سفارش سری';
    return;
  }

  if (priceCaption) priceCaption.textContent = 'اجرت همکار سری: ۳.۵٪ • برآورد کل پک';
  if (actionLabel) actionLabel.textContent = 'افزودن سری به حواله عمده';
  if (state.gold18kRate) {
    const total = totalPackWeight * state.gold18kRate * 1.035;
    priceReadout.textContent = formatToman(total);
  } else {
    priceReadout.textContent = 'در حال بروزرسانی';
  }
}

function addCustomLaserToCart() {
  if (!isPartnerApproved()) {
    showToast('سفارش تیراژ لیزری پس از ثبت‌نام و تایید واحد صنفی فعال می‌شود.');
    openPartnerPortal(state.partner.status === 'pending' ? 'status' : 'register');
    return;
  }
  const text = (document.getElementById('laser-text-input')?.value || '').trim() || 'دیلان';
  const chain = document.getElementById('laser-chain-select')?.value || 'زنجیر ظریف ونیزی';
  const qty = parseInt(document.getElementById('laser-qty-select')?.value || '10', 10);
  const weight = parseFloat(document.getElementById('laser-weight-range')?.value || '1.65');
  addCustomItemToCart({
    id: `LASER-${Date.now().toString().slice(-4)}`,
    title: `سفارش سری لیزر «${text}» (${chain})`,
    category: 'laser',
    categoryFa: 'سفارش تیراژ لیزری',
    weight,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.5,
    wholesalePack: qty,
    image: 'assets/images/products/dln-014.jpg'
  }, false, qty);
}

/* --- B2B Melted Gold & Wage Settlement Calculator --- */
function updateGoldCalculator() {
  const gateOverlay = document.getElementById('calc-gate-overlay');
  const unlockedBody = document.getElementById('calc-unlocked-body');
  if (!gateOverlay || !unlockedBody) return;

  const approved = isPartnerApproved();
  gateOverlay.hidden = approved;
  unlockedBody.hidden = !approved;
  if (!approved) return;

  const partnerWageLabel = document.getElementById('calc-partner-wage-label');
  if (!partnerWageLabel) return;

  const rateRaw = document.getElementById('calc-rate-input')?.value;
  const activeRate = rateRaw ? parseFloat(rateRaw) : state.gold18kRate;
  const weight = parseFloat(document.getElementById('calc-weight-input')?.value) || 0;
  const carat = parseFloat(document.getElementById('calc-carat-select')?.value) || 750;
  const wagePct = parseFloat(document.getElementById('calc-partner-wage')?.value) || 3.7;

  partnerWageLabel.textContent = `${toFaDigits(wagePct.toFixed(1))}٪`;
  const wageInline = document.getElementById('calc-wage-pct-inline');
  if (wageInline) wageInline.textContent = `${toFaDigits(wagePct.toFixed(1))}٪`;

  const orderEquiv750 = weight * (carat / 750);
  const wageInGrams = orderEquiv750 * (wagePct / 100);
  const totalDebtGrams = orderEquiv750 + wageInGrams;

  const oldW = parseFloat(document.getElementById('tradein-weight')?.value) || 0;
  const oldC = parseFloat(document.getElementById('tradein-carat')?.value) || 750;
  const paidEquiv750 = oldW * (oldC / 750);
  const netBalanceGrams = totalDebtGrams - paidEquiv750;

  document.getElementById('tradein-credit-val').textContent = `${toFaDigits(paidEquiv750.toFixed(3))} گرم`;
  document.getElementById('calc-dilan-order-gram').textContent = `${toFaDigits(orderEquiv750.toFixed(3))} گرم`;
  document.getElementById('calc-dilan-wage-gram').textContent = `${toFaDigits(wageInGrams.toFixed(3))} گرم`;
  document.getElementById('calc-dilan-total-gram').textContent = `${toFaDigits(totalDebtGrams.toFixed(3))} گرم`;
  document.getElementById('calc-dilan-paid-gram').textContent = `${toFaDigits(paidEquiv750.toFixed(3))} گرم`;

  const balanceText = netBalanceGrams >= 0
    ? `${toFaDigits(netBalanceGrams.toFixed(3))} گرم (مانده وزنی قابل تسویه)`
    : `${toFaDigits(Math.abs(netBalanceGrams).toFixed(3))} گرم (بستانکار همکار)`;
  document.getElementById('calc-savings-val').textContent = balanceText;

  const totalTomanEl = document.getElementById('calc-dilan-total');
  const payableEl = document.getElementById('calc-payable-after-tradein');
  if (activeRate) {
    const netToman = netBalanceGrams * activeRate;
    totalTomanEl.textContent = formatToman(totalDebtGrams * activeRate);
    payableEl.textContent = netBalanceGrams >= 0
      ? `معادل نقدی باقیمانده جهت تسویه: ${formatToman(netToman)}`
      : `اعتبار ریالی بستانکاری همکار: ${formatToman(Math.abs(netToman))}`;
  } else {
    totalTomanEl.textContent = 'در حال بروزرسانی';
    payableEl.textContent = 'نرخ ریالی با اتصال مظنه روز یا ورود نرخ همکار محاسبه می‌شود.';
  }
}

/* --- Vitrine Package Builder --- */
function initStackBuilder() {
  const neckSel = document.getElementById('stack-necklace');
  const bracSel = document.getElementById('stack-bracelet');
  const ringSel = document.getElementById('stack-ring');
  if (!neckSel || !bracSel || !ringSel) return;

  const necks = window.DILAN_PRODUCTS.filter(p => Number(p.weight) > 0 && (p.category === 'necklace' || p.category === 'laser'));
  const bracs = window.DILAN_PRODUCTS.filter(p => Number(p.weight) > 0 && p.category === 'bracelet');
  const rings = window.DILAN_PRODUCTS.filter(p => Number(p.weight) > 0 && (p.category === 'ring' || p.category === 'earring'));

  neckSel.innerHTML = necks.map(p => `<option value="${p.id}">${p.title} (${toFaDigits(p.weight)} گرم)</option>`).join('');
  bracSel.innerHTML = bracs.map(p => `<option value="${p.id}">${p.title} (${toFaDigits(p.weight)} گرم)</option>`).join('');
  ringSel.innerHTML = rings.map(p => `<option value="${p.id}">${p.title} (${toFaDigits(p.weight)} گرم)</option>`).join('');
  updateStackBuilder();
}

function getSelectedStackProducts() {
  return [
    document.getElementById('stack-necklace')?.value,
    document.getElementById('stack-bracelet')?.value,
    document.getElementById('stack-ring')?.value
  ].map(id => window.DILAN_PRODUCTS.find(p => p.id === id)).filter(Boolean);
}

function updateStackBuilder() {
  const items = getSelectedStackProducts();
  const wrap = document.getElementById('stack-preview-items');
  if (!wrap) return;

  const mult = parseInt(document.getElementById('stack-multiplier')?.value || '2', 10);
  const approved = isPartnerApproved();
  let totalW = 0, totalP = 0;

  wrap.innerHTML = items.map(p => {
    const pr = computeProductPrice(p);
    totalW += p.weight * mult;
    if (pr.synced) totalP += pr.total * mult;
    return `
      <div style="background:var(--bg-elevated); border:1px solid var(--border-subtle); border-radius:2px; padding:10px; text-align:center;">
        <img src="${p.image}" alt="${escHtml(p.title)}" width="240" height="300" loading="lazy" style="width:100%; height:auto; aspect-ratio:4/5; object-fit:cover; border-radius:2px; margin-bottom:8px;">
        <div style="font-size:11px; font-weight:500; line-height:1.4;">${escHtml(p.title)}</div>
        <div class="tnum" style="font-size:11px; color:var(--gold-ink); margin-top:4px;">${toFaDigits(mult)} × ${formatGrams(p.weight)}</div>
      </div>
    `;
  }).join('');

  document.getElementById('stack-total-weight').textContent = formatGrams(totalW);
  const priceEl = document.getElementById('stack-total-price');
  const actionLabel = document.getElementById('stack-action-label');

  if (!approved) {
    if (priceEl) priceEl.textContent = state.partner.status === 'pending' ? 'در انتظار تایید مدیریت' : 'ویژه همکاران تاییدشده';
    if (actionLabel) actionLabel.textContent = 'ثبت‌نام برای سفارش پکیج ویترین';
  } else {
    if (priceEl) priceEl.textContent = state.gold18kRate ? formatToman(totalP) : 'در حال بروزرسانی';
    if (actionLabel) actionLabel.textContent = 'افزودن کل پکیج به حواله عمده';
  }
}

function addStackToCart() {
  if (!isPartnerApproved()) {
    showToast('ثبت پکیج عمده ویترین پس از تایید همکار فعال می‌شود.');
    openPartnerPortal(state.partner.status === 'pending' ? 'status' : 'register');
    return;
  }
  const mult = parseInt(document.getElementById('stack-multiplier')?.value || '2', 10);
  getSelectedStackProducts().forEach(p => addToCart(p.id, { silent: true, qty: mult }));
  showToast('پکیج سه‌ردیفه ویترین به لیست حواله عمده اضافه شد.');
  toggleCartDrawer(true);
}

/* --- Ring Sizer Reference --- */
function updateRingSizer(source) {
  const mmSlider = document.getElementById('sizer-mm-slider');
  const circInput = document.getElementById('sizer-circumference');
  const circle = document.getElementById('ring-circle-visual');
  const mmReadout = document.getElementById('sizer-mm-readout');
  const resReadout = document.getElementById('sizer-result-readout');
  if (!mmSlider || !circInput || !circle || !mmReadout || !resReadout) return;

  let diameterMm = parseFloat(mmSlider.value);
  let circumferenceMm = Math.round(diameterMm * Math.PI);

  if (source === 'circ') {
    circumferenceMm = Math.min(70, Math.max(44, parseFloat(circInput.value) || 55));
    diameterMm = circumferenceMm / Math.PI;
    mmSlider.value = diameterMm.toFixed(1);
  } else {
    circInput.value = circumferenceMm;
  }

  const px = Math.round(diameterMm * 3.85);
  circle.style.width = `${px}px`;
  circle.style.height = `${px}px`;
  circle.textContent = `${toFaDigits(diameterMm.toFixed(1))} mm`;
  mmReadout.textContent = `${toFaDigits(diameterMm.toFixed(1))} میلی‌متر`;

  const usSize = (((diameterMm - 11.63) / 0.8128)).toFixed(2);
  resReadout.textContent = `سایز ایران/اروپا ${toFaDigits(circumferenceMm)} • US ${toFaDigits(usSize)}`;
}

/* --- Market Rate Sync --- */
function syncHeaderMarketUI() {
  const dot = document.getElementById('market-sync-dot');
  const tGram = document.getElementById('ticker-gram18');
  const tHint = document.getElementById('ticker-rate-hint');
  const drawerStatus = document.getElementById('drawer-price-status');

  if (!isPartnerApproved()) {
    dot?.classList.remove('synced');
    if (tGram) tGram.textContent = state.partner.status === 'pending' ? 'در انتظار تایید مدیریت' : 'نمایش پس از تایید';
    if (tHint) tHint.textContent = '(ویژه همکاران)';
    if (drawerStatus) drawerStatus.textContent = 'دسترسی قیمت: در انتظار تایید همکار';
    return;
  }

  if (state.gold18kRate) {
    dot?.classList.add('synced');
    if (tGram) tGram.textContent = formatToman(state.gold18kRate);
    if (tHint) tHint.textContent = '(تنظیم دستی همکار)';
    if (drawerStatus) drawerStatus.textContent = `نرخ مبنا همکار: ${formatToman(state.gold18kRate)}`;
  } else {
    dot?.classList.remove('synced');
    if (tGram) tGram.textContent = 'در حال بروزرسانی';
    if (tHint) tHint.textContent = '(کلیک جهت ورود نرخ)';
    if (drawerStatus) drawerStatus.textContent = 'مظنه همکار: در حال بروزرسانی';
  }
}

function applyMarketRates() {
  if (!isPartnerApproved()) {
    closeModal('rate-modal');
    openPartnerPortal('register');
    return;
  }
  const g18 = parseFloat(document.getElementById('modal-rate-gram18').value);
  if (!g18 || g18 <= 0) {
    showToast('لطفاً نرخ ۱۸ عیار معتبر وارد کنید یا گزینه بازگشت را بزنید.');
    return;
  }
  state.gold18kRate = g18;
  state.buy18kRate = parseFloat(document.getElementById('modal-rate-buy18').value) || Math.round(g18 * 0.985);

  const calcInput = document.getElementById('calc-rate-input');
  if (calcInput) calcInput.value = state.gold18kRate;

  savePersistedState();
  syncHeaderMarketUI();
  renderCatalog();
  updateLaserStudio();
  updateGoldCalculator();
  updateStackBuilder();
  renderCart();
  closeModal('rate-modal');
  showToast('مظنه همکار اعمال شد و پیش‌محاسبه حواله فعال گردید.');
}

function resetMarketRates() {
  state.gold18kRate = null;
  state.buy18kRate = null;
  ['modal-rate-gram18', 'modal-rate-buy18', 'calc-rate-input'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  savePersistedState();
  syncHeaderMarketUI();
  renderCatalog();
  updateLaserStudio();
  updateGoldCalculator();
  updateStackBuilder();
  renderCart();
  closeModal('rate-modal');
  showToast('وضعیت نمایش قیمت به «در حال بروزرسانی» بازگشت.');
}

/* --- Wholesale Order Drawer & Inquiry --- */
function addToCart(productId, opts = {}) {
  if (!isPartnerApproved()) {
    showToast('ثبت حواله عمده پس از ثبت مشخصات گالری و تایید مدیریت فعال می‌شود.');
    openPartnerPortal(state.partner.status === 'pending' ? 'status' : 'register');
    return;
  }
  const p = window.DILAN_PRODUCTS.find(item => item.id === productId);
  if (!p) return;
  addCustomItemToCart({
    ...p,
    selectedFinish: opts.finish || p.finishes[0],
    selectedSize: opts.size || p.sizes[0]
  }, opts.silent, opts.qty);
}

function addCustomItemToCart(item, silent = false, customQty) {
  const qtyStep = customQty || item.wholesalePack || 1;
  const existing = state.cart.find(c => c.id === item.id && c.selectedFinish === item.selectedFinish && c.selectedSize === item.selectedSize);
  if (existing) {
    existing.qty += qtyStep;
  } else {
    state.cart.push({ ...item, qty: qtyStep });
  }
  savePersistedState();
  renderCart();
  if (!silent) showToast(`${toFaDigits(qtyStep)} عدد از «${item.title}» به حواله عمده اضافه شد.`);
}

function changeCartQty(idx, delta) {
  if (!state.cart[idx]) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  savePersistedState();
  renderCart();
}

function renderCart() {
  const listEl = document.getElementById('cart-items-list');
  const headerCount = document.getElementById('header-cart-count');
  const drawerWeight = document.getElementById('drawer-total-weight');
  const drawerPrice = document.getElementById('drawer-total-price');
  const drawerFloor = document.getElementById('drawer-mode-label');

  const approved = isPartnerApproved();
  let totalWeight = 0, totalCount = 0, totalToman = 0, hasVariableWeight = false;

  state.cart.forEach(item => {
    const pr = computeProductPrice(item);
    totalCount += item.qty;
    if (Number(item.weight) > 0) {
      totalWeight += item.weight * item.qty;
    } else {
      hasVariableWeight = true;
    }
    if (pr.synced) totalToman += pr.total * item.qty;
  });

  if (headerCount) headerCount.textContent = toFaDigits(totalCount);
  if (drawerWeight) {
    drawerWeight.textContent = hasVariableWeight && totalWeight === 0
      ? 'وزن استعلامی'
      : (hasVariableWeight ? `${toFaDigits(totalWeight.toFixed(3))} گرم + اقلام استعلامی` : `${toFaDigits(totalWeight.toFixed(3))} گرم`);
  }

  if (drawerFloor) {
    if (state.cart.length === 0) {
      drawerFloor.textContent = 'در انتظار انتخاب';
      drawerFloor.style.color = 'var(--text-muted)';
    } else if (hasVariableWeight && totalWeight === 0) {
      drawerFloor.textContent = 'استعلام وزنی تاییدشده در واتساپ';
      drawerFloor.style.color = 'var(--gold-ink)';
    } else if (totalWeight < window.DILAN_BRAND.minWholesaleGrams) {
      const rem = window.DILAN_BRAND.minWholesaleGrams - totalWeight;
      drawerFloor.textContent = `${toFaDigits(rem.toFixed(2))} گرم تا کف ۱۰ گرم`;
      drawerFloor.style.color = 'var(--gold-ink)';
    } else {
      drawerFloor.textContent = 'حداقل بنکداری تایید شد ✓';
      drawerFloor.style.color = 'var(--emerald)';
    }
  }

  if (drawerPrice) {
    if (!approved) {
      drawerPrice.textContent = 'پس از تایید همکار';
    } else {
      drawerPrice.textContent = state.gold18kRate && state.cart.length > 0 ? formatToman(totalToman) : 'در حال بروزرسانی';
    }
  }

  if (!listEl) return;
  if (!approved) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:34px 16px; border:1px dashed var(--border-gold); background:var(--bg-surface); border-radius:2px; display:grid; gap:12px;">
        <div style="font-size:13.5px; font-weight:500;">حواله عمده مختص همکاران تاییدشده</div>
        <div style="font-size:12px; color:var(--text-secondary); line-height:1.8;">
          برای افزودن پک محصولات، مشاهده اجرت‌های عمده و صدور پیش‌فاکتور، ابتدا فرم ثبت‌نام واحد صنفی را تکمیل و تایید کنید.
        </div>
        <button type="button" class="btn btn-primary btn-sm" onclick="toggleCartDrawer(false); openPartnerPortal('${state.partner.status === 'pending' ? 'status' : 'register'}');">
          ${state.partner.status === 'pending' ? 'پیگیری درخواست و ورود کد تایید' : 'ثبت‌نام واحد صنفی'}
        </button>
      </div>
    `;
    return;
  }

  if (state.cart.length === 0) {
    listEl.innerHTML = `<div style="text-align:center; padding:42px 16px; color:var(--text-muted); font-size:13px;">حواله سفارش عمده شما خالی است.</div>`;
    return;
  }

  listEl.innerHTML = state.cart.map((item, idx) => {
    const pr = computeProductPrice(item);
    const hasW = Number(item.weight) > 0;
    const itemWeightStr = hasW ? formatGrams(item.weight) : 'وزن استعلامی';
    return `
      <div style="display:flex; gap:10px; align-items:center; width:100%; min-width:0; background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:2px; padding:10px;">
        <img src="${item.image}" alt="${escHtml(item.title)}" width="52" height="64" style="width:52px; height:64px; border-radius:2px; object-fit:cover; flex-shrink:0;">
        <div style="flex:1; min-width:0;">
          <div style="font-size:12px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escHtml(item.title)}</div>
          <div style="font-size:11px; color:var(--text-secondary);" class="tnum">${itemWeightStr} × ${toFaDigits(item.qty)} · اجرت ${toFaDigits(pr.wagePct)}٪</div>
          <div style="font-size:12px; font-weight:600; color:var(--gold-ink); margin-top:2px;" class="tnum">${pr.synced ? formatToman(pr.total * item.qty) : (hasW ? 'در حال بروزرسانی' : 'نرخ پس از وزن‌کشی سری')}</div>
        </div>
        <div style="display:flex; align-items:center; gap:4px; flex-shrink:0;">
          <button type="button" class="ghost-icon-btn" style="min-height:30px; height:30px; min-width:28px; padding-inline:7px; border-color:var(--border-strong);" onclick="changeCartQty(${idx}, -1)" aria-label="کاهش تعداد ${escHtml(item.title)}">-</button>
          <span class="tnum" style="font-size:12px; min-width:16px; text-align:center;">${toFaDigits(item.qty)}</span>
          <button type="button" class="ghost-icon-btn" style="min-height:30px; height:30px; min-width:28px; padding-inline:7px; border-color:var(--border-strong);" onclick="changeCartQty(${idx}, 1)" aria-label="افزایش تعداد ${escHtml(item.title)}">+</button>
        </div>
      </div>
    `;
  }).join('');
}

function toggleCartDrawer(open) {
  const el = document.getElementById('cart-drawer-backdrop');
  if (!el) return;
  if (open) {
    lastFocusedTrigger = document.activeElement;
    el.classList.add('open');
    const firstBtn = el.querySelector('button, [href], input, select');
    if (firstBtn) setTimeout(() => firstBtn.focus({ preventScroll: true }), 20);
  } else {
    el.classList.remove('open');
    if (lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
      lastFocusedTrigger.focus({ preventScroll: true });
      lastFocusedTrigger = null;
    }
  }
}

function sendCartToWhatsApp() {
  if (!isPartnerApproved()) {
    openPartnerPortal(state.partner.status === 'pending' ? 'status' : 'register');
    return;
  }
  if (state.cart.length === 0) {
    showToast('ابتدا حداقل یک سری محصول به حواله عمده اضافه کنید.');
    return;
  }
  const shop = document.getElementById('checkout-customer-name')?.value || state.partner.shopName || 'همکار گالری';
  const phone = document.getElementById('checkout-customer-phone')?.value || state.partner.phone || 'ثبت نشده';
  const settlement = document.getElementById('settlement-method-select')?.value || 'طلای آبشده ۷۵۰ + اجرت همکار';

  const lines = [
    `سلام بنکداری گالری طلا دیلان`,
    `ثبت حواله سفارش عمده همکار (${state.partner.applicationId || 'تاییدشده'}):`,
    `گالری: ${shop} | تماس: ${phone}`,
    `نحوه تسویه: ${settlement}`,
    `---`
  ];
  let tw = 0, tp = 0, hasVar = false;
  state.cart.forEach(item => {
    const pr = computeProductPrice(item);
    const hasW = Number(item.weight) > 0;
    if (hasW) {
      tw += item.weight * item.qty;
    } else {
      hasVar = true;
    }
    if (pr.synced) tp += pr.total * item.qty;
    const weightInfo = hasW ? `${(item.weight * item.qty).toFixed(2)} گرم` : 'وزن استعلامی';
    const linePrice = pr.synced ? `${Math.round(pr.total * item.qty).toLocaleString()} تومان` : `اجرت همکار ${pr.wagePct}% (${hasW ? 'نرخ در انتظار بروزرسانی' : 'تعیین نهایی پس از توزین'})`;
    lines.push(`• ${item.title} (${item.qty} عدد | ${weightInfo}) — ${linePrice}`);
  });
  lines.push(`---`, `وزن ثبت‌شده حواله: ${tw.toFixed(3)} گرم${hasVar ? ' + اقلام استعلامی' : ''}`);
  lines.push(`برآورد ریالی: ${state.gold18kRate ? Math.round(tp).toLocaleString() + ' تومان' : 'بر اساس مظنه لحظه‌ای هنگام تسویه'}`);

  window.open(`https://wa.me/${window.DILAN_BRAND.whatsappMain}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
}

function printProFormaInvoice() {
  if (!isPartnerApproved()) {
    openPartnerPortal(state.partner.status === 'pending' ? 'status' : 'register');
    return;
  }
  if (state.cart.length === 0) { showToast('لیست حواله عمده خالی است.'); return; }
  const shop = document.getElementById('checkout-customer-name')?.value || state.partner.shopName || 'واحد صنفی محترم';
  const phone = document.getElementById('checkout-customer-phone')?.value || state.partner.phone || '—';
  const settlement = document.getElementById('settlement-method-select')?.value || 'طلای آبشده ۷۵۰ + اجرت همکار';

  let tw = 0, tp = 0, hasVar = false;
  const rows = state.cart.map((item, i) => {
    const pr = computeProductPrice(item);
    const hasW = Number(item.weight) > 0;
    if (hasW) {
      tw += item.weight * item.qty;
    } else {
      hasVar = true;
    }
    if (pr.synced) tp += pr.total * item.qty;
    return `
      <tr style="border-bottom:1px solid var(--border-subtle);">
        <td style="padding:8px;" class="tnum">${toFaDigits(i + 1)}</td>
        <td style="padding:8px;">${escHtml(item.title)}</td>
        <td style="padding:8px;" class="tnum">${toFaDigits(item.qty)}</td>
        <td style="padding:8px;" class="tnum">${hasW ? formatGrams(item.weight * item.qty) : 'وزن استعلامی'}</td>
        <td style="padding:8px;" class="tnum">${toFaDigits(pr.wagePct)}٪</td>
        <td style="padding:8px;" class="tnum">${pr.synced ? formatToman(pr.total * item.qty) : (hasW ? 'در حال بروزرسانی' : 'پس از توزین')}</td>
      </tr>
    `;
  }).join('');

  document.getElementById('invoice-preview-body').innerHTML = `
    <div style="border:1px solid var(--border-subtle); border-radius:2px; padding:16px; font-size:12px;">
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; margin-bottom:12px;">
        <div><strong>بنکداری گالری طلا دیلان</strong> • ${window.DILAN_BRAND.address}</div>
        <div class="tnum">مظنه مبنا: ${state.gold18kRate ? formatToman(state.gold18kRate) : 'در حال بروزرسانی'}</div>
      </div>
      <div style="margin-bottom:12px; color:var(--text-secondary);">
        واحد صنفی همکار: <strong>${escHtml(shop)}</strong> | تماس: <strong class="tnum">${escHtml(phone)}</strong> | تسویه: <strong>${escHtml(settlement)}</strong>
      </div>
      <table style="width:100%; border-collapse:collapse; text-align:right;">
        <thead>
          <tr style="background:var(--bg-surface);">
            <th style="padding:8px;">ردیف</th><th style="padding:8px;">شرح اثر</th><th style="padding:8px;">تعداد</th><th style="padding:8px;">جمع وزن</th><th style="padding:8px;">اجرت همکار</th><th style="padding:8px;">جمع</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="display:flex; justify-content:space-between; margin-top:14px; font-size:14px; font-weight:600;">
        <span class="tnum">وزن ثبت‌شده: ${toFaDigits(tw.toFixed(3))} گرم${hasVar ? ' + اقلام استعلامی' : ''}</span>
        <span class="tnum" style="color:var(--gold-ink);">جمع ریالی: ${state.gold18kRate ? formatToman(tp) : 'در حال بروزرسانی'}</span>
      </div>
    </div>
  `;
  openModal('invoice-modal');
}

/* --- B2B FAQ Accordion --- */
function renderFAQ() {
  const faqs = [
    {
      q: 'چرا قیمت و درصد اجرت محصولات قبل از ثبت‌نام نمایش داده نمی‌شود؟',
      a: 'با توجه به ضوابط بنکداری و حفظ حریم قیمتی همکاران طلافروش در سطح شهر، درصد اجرت همکاری، فرمول تسویه و مبالغ صرفاً پس از ثبت مشخصات گالری، ارسال جواز کسب یا کارت ویزیت و تایید مدیریت باز می‌شوند.'
    },
    {
      q: 'مراحل ثبت‌نام مغازه‌ها و تایید حساب چقدر زمان می‌برد؟',
      a: 'پس از تکمیل فرم ثبت‌نام واحد صنفی و ارسال اطلاعات پرونده در پنل یا واتساپ مدیریت دیلان، همکاران ما اطلاعات را با اتحادیه تطبیق داده و معمولاً ظرف چند ساعت کد فعال‌سازی پنل همکاری را برایتان ارسال می‌کنند.'
    },
    {
      q: 'حداقل وزن و روش تسویه حواله عمده چگونه است؟',
      a: 'حداقل سفارش در بخش بنکداری از ۱۰ گرم طلای ۱۸ عیار به بالا (به‌صورت تک‌مدل پکی یا سبد ترکیبی ویترین) است. همکاران تاییدشده می‌توانند تسویه خود را با طلای آبشده ۷۵۰ آزمایشگاهی یا حواله نقدی بانکی انجام دهند.'
    },
    {
      q: 'ارسال سفارشات عمده به شهرستان و ضمانت تعویض چطور انجام می‌شود؟',
      a: 'سفارشات همکاران در تهران روزانه با پیک اختصاصی و به سایر شهرستان‌ها ظرف ۲۴ تا ۴۸ ساعت با بیمه کامل مرسوله و فاکتور رسمی ارسال می‌گردد. همچنین سری‌های کم‌گردش ویترین طبق ضوابط گالری تا ۳۰ روز قابل تعویض با مدل‌های جدیدتر هستند.'
    }
  ];

  const wrap = document.getElementById('faq-list');
  if (!wrap) return;
  wrap.innerHTML = faqs.map((f, idx) => `
    <div class="faq-item ${idx === 0 ? 'open' : ''}">
      <button type="button" class="faq-q" onclick="this.parentElement.classList.toggle('open')">
        <span>${f.q}</span>
        <svg class="faq-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="transition:transform 0.25s;"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="faq-a">${f.a}</div>
    </div>
  `).join('');
}

/* --- Modals & Accessibility Focus Restore --- */
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!lastFocusedTrigger || !document.querySelector('.backdrop.open')) {
    lastFocusedTrigger = document.activeElement;
  }
  el.classList.add('open');
  const firstFocus = el.querySelector('button, [href], input, select, textarea');
  if (firstFocus) setTimeout(() => firstFocus.focus({ preventScroll: true }), 20);
}
function closeModal(id) {
  document.getElementById(id)?.classList.remove('open');
  if (!document.querySelector('.backdrop.open') && lastFocusedTrigger && typeof lastFocusedTrigger.focus === 'function') {
    lastFocusedTrigger.focus({ preventScroll: true });
    lastFocusedTrigger = null;
  }
}
function closeVideoModal() {
  document.getElementById('atelier-video-el')?.pause();
  closeModal('video-modal');
}

/* --- Deferred Ambient Video & Pause Toggle --- */
function initInlineAtelierVideo() {
  const vid = document.getElementById('inline-atelier-video');
  const toggleBtn = document.getElementById('atelier-video-toggle');
  if (!vid || !vid.dataset.src) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bindVideo = () => {
    if (!vid.getAttribute('src')) {
      vid.src = vid.dataset.src;
    }
    if (reducedMotion) {
      if (toggleBtn) toggleBtn.textContent = 'پخش ویدیو';
      return;
    }
    vid.play().then(() => {
      if (toggleBtn) toggleBtn.textContent = 'توقف ویدیو';
    }).catch(() => {
      if (toggleBtn) toggleBtn.textContent = 'پخش ویدیو';
    });
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        io.disconnect();
        bindVideo();
      }
    }, { rootMargin: '180px 0px' });
    io.observe(vid);
  } else {
    window.addEventListener('load', bindVideo, { once: true });
  }
}

function toggleInlineAtelierVideo() {
  const vid = document.getElementById('inline-atelier-video');
  const toggleBtn = document.getElementById('atelier-video-toggle');
  if (!vid) return;
  if (!vid.getAttribute('src') && vid.dataset.src) {
    vid.src = vid.dataset.src;
  }
  if (vid.paused) {
    vid.play().then(() => {
      if (toggleBtn) toggleBtn.textContent = 'توقف ویدیو';
    }).catch(() => {});
  } else {
    vid.pause();
    if (toggleBtn) toggleBtn.textContent = 'پخش ویدیو';
  }
}

/* --- Interactive Cursor Aura + Scroll Thread + Scroll Reveal --- */
function initInteractiveMotion() {
  const thread = document.getElementById('scroll-progress-thread');
  const updateProgress = () => {
    if (!thread) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    thread.style.width = `${pct}%`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  const aura = document.getElementById('cursor-aura');
  if (aura && window.matchMedia('(hover: hover)').matches) {
    let targetX = -400, targetY = -400, curX = -400, curY = -400;
    let rafActive = false;

    const tick = () => {
      curX += (targetX - curX) * 0.14;
      curY += (targetY - curY) * 0.14;
      aura.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
      if (Math.abs(targetX - curX) > 0.3 || Math.abs(targetY - curY) > 0.3) {
        requestAnimationFrame(tick);
      } else {
        rafActive = false;
      }
    };

    window.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      aura.style.opacity = '1';
      if (!rafActive) {
        rafActive = true;
        requestAnimationFrame(tick);
      }
    }, { passive: true });

    document.addEventListener('mouseleave', () => { aura.style.opacity = '0'; });
  }
}

function revealVisibleSections() {
  const vh = window.innerHeight || 800;
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => {
    if (el.getBoundingClientRect().top <= vh * 1.08) {
      el.classList.add('visible');
    }
  });
}

function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    targets.forEach(t => t.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.01, rootMargin: '80px 0px 80px 0px' });
  targets.forEach(t => io.observe(t));
  window.addEventListener('scroll', revealVisibleSections, { passive: true });
  window.addEventListener('hashchange', () => setTimeout(revealVisibleSections, 80));
  revealVisibleSections();
}

/* --- PWA Install & Service Worker --- */
const PWA_DISMISS_KEY = 'dilan_pwa_dismissed_v1';
let deferredInstallPrompt = null;

function isPwaStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

function isIosDevice() {
  return /ipad|iphone|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isMobileViewport() {
  return window.matchMedia('(max-width: 900px)').matches ||
    /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent);
}

function isInAppWebView() {
  return /Instagram|FBAN|FBAV|Telegram|WhatsApp|Line/i.test(navigator.userAgent);
}

function wasPwaBannerDismissed() {
  try {
    const raw = localStorage.getItem(PWA_DISMISS_KEY);
    if (!raw) return false;
    const elapsedMs = Date.now() - Number(raw);
    return elapsedMs >= 0 && elapsedMs < 7 * 24 * 60 * 60 * 1000;
  } catch (_) {
    return false;
  }
}

function setPwaInstallTriggersVisible(visible) {
  document.querySelectorAll('.pwa-install-trigger').forEach(el => {
    el.hidden = !visible;
  });
}

function showPwaInstallBanner(isIosMode) {
  const banner = document.getElementById('pwa-install-banner');
  if (!banner || isPwaStandalone() || wasPwaBannerDismissed()) return;
  const sub = document.getElementById('pwa-banner-sub');
  const btn = document.getElementById('pwa-banner-install-btn');
  if (isIosMode) {
    if (sub) sub.textContent = 'افزودن به صفحه اصلی آیفون';
    if (btn) btn.textContent = 'آموزش نصب';
  } else {
    if (sub) sub.textContent = 'دسترسی سریع به لیست همکاران';
    if (btn) btn.textContent = 'نصب';
  }
  banner.hidden = false;
}

function hidePwaInstallBanner() {
  const banner = document.getElementById('pwa-install-banner');
  if (banner) banner.hidden = true;
}

function dismissPwaBanner() {
  hidePwaInstallBanner();
  try { localStorage.setItem(PWA_DISMISS_KEY, String(Date.now())); } catch (_) {}
}

function showPwaInstallGuide() {
  const body = document.getElementById('pwa-install-guide-body');
  if (!body) return;

  if (isInAppWebView()) {
    body.innerHTML = `
      <p style="margin:0 0 12px; font-size:12.5px; color:var(--text-secondary); line-height:1.8;">
        شما سایت را داخل مرورگر داخلی اپلیکیشن باز کرده‌اید. برای نصب وب‌اپ بنکداری:
      </p>
      <ol class="pwa-guide-steps">
        <li class="pwa-guide-step"><span class="pwa-step-num">۱</span><span>منوی سه نقطه بالای صفحه را بزنید و <strong>Open in Chrome</strong> یا <strong>Open in Safari</strong> را انتخاب کنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۲</span><span>پس از باز شدن در مرورگر اصلی، گزینه نصب یا افزودن به صفحه اصلی را بزنید.</span></li>
      </ol>
    `;
  } else if (isIosDevice()) {
    body.innerHTML = `
      <p style="margin:0 0 12px; font-size:12.5px; color:var(--text-secondary); line-height:1.8;">
        در آیفون و آیپد (<strong>Safari</strong>) با سه مرحله ساده وب‌اپ دیلان به صفحه اصلی اضافه می‌شود:
      </p>
      <ol class="pwa-guide-steps">
        <li class="pwa-guide-step"><span class="pwa-step-num">۱</span><span>دکمه اشتراک‌گذاری (<strong>Share</strong>) را در پایین صفحه لمس کنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۲</span><span>گزینه <strong>Add to Home Screen</strong> را انتخاب کنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۳</span><span>دکمه <strong>Add</strong> را بزنید تا آیکون بنکداری دیلان اضافه شود.</span></li>
      </ol>
    `;
  } else {
    body.innerHTML = `
      <p style="margin:0 0 12px; font-size:12.5px; color:var(--text-secondary); line-height:1.8;">
        برای نصب وب‌اپ بنکداری دیلان روی اندروید یا ویندوز در <strong>Chrome / Edge</strong>:
      </p>
      <ol class="pwa-guide-steps">
        <li class="pwa-guide-step"><span class="pwa-step-num">۱</span><span>منوی سه نقطه مرورگر را باز کنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۲</span><span>گزینه <strong>Install app</strong> یا <strong>Add to Home screen</strong> را بزنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۳</span><span>تایید نصب را بزنید.</span></li>
      </ol>
    `;
  }
  openModal('pwa-install-modal');
}

async function triggerPwaInstall() {
  if (isPwaStandalone()) {
    showToast('وب‌اپ بنکداری دیلان هم‌اکنون در حالت نصب‌شده باز است.');
    return;
  }
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        hidePwaInstallBanner();
        setPwaInstallTriggersVisible(false);
        showToast('در حال نصب وب‌اپ بنکداری دیلان…');
      }
      deferredInstallPrompt = null;
      return;
    } catch (_) {}
  }
  showPwaInstallGuide();
}

function registerPwaServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const isSecureContext = window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  if (!isSecureContext) return;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloadedForUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloadedForUpdate) {
      reloadedForUpdate = true;
      window.location.reload();
    }
  });

  const register = () => {
    navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
      .then((reg) => { reg.update().catch(() => {}); })
      .catch(() => {});
  };
  if (document.readyState === 'complete') {
    register();
  } else {
    window.addEventListener('load', register, { once: true });
  }
}

function initPWA() {
  registerPwaServiceWorker();

  if (isPwaStandalone()) {
    setPwaInstallTriggersVisible(false);
    hidePwaInstallBanner();
    return;
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    setPwaInstallTriggersVisible(true);
    if (isMobileViewport()) {
      const revealBannerOnScroll = () => {
        if (window.scrollY > 280) {
          showPwaInstallBanner(false);
          window.removeEventListener('scroll', revealBannerOnScroll);
        }
      };
      window.addEventListener('scroll', revealBannerOnScroll, { passive: true });
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    hidePwaInstallBanner();
    setPwaInstallTriggersVisible(false);
    showToast('وب‌اپ بنکداری دیلان با موفقیت روی دستگاه نصب شد.');
  });

  if (isIosDevice() && !isInAppWebView()) {
    setPwaInstallTriggersVisible(true);
    window.addEventListener('scroll', function showIosBannerLater() {
      if (window.scrollY > 280) {
        showPwaInstallBanner(true);
        window.removeEventListener('scroll', showIosBannerLater);
      }
    }, { passive: true });
  } else if (isMobileViewport()) {
    setPwaInstallTriggersVisible(true);
  }
}

/* --- Initialize Everything --- */
document.addEventListener('DOMContentLoaded', () => {
  loadPersistedState();

  const savedTheme = localStorage.getItem('dilan_theme_v2');
  const isDark = savedTheme === 'dark';
  if (isDark) {
    document.documentElement.classList.add('dark');
    const lbl = document.getElementById('theme-label');
    if (lbl) lbl.textContent = 'تم سفید';
  }
  syncThemeMeta(isDark);

  if (isCategoryPage()) {
    state.activeCategory = getCategoryFromUrl();
    window.addEventListener('popstate', () => {
      setCategory(getCategoryFromUrl(), false);
    });
  } else {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam && ['laser', 'calculator', 'stack'].includes(tabParam)) {
      switchStudioTab(tabParam);
    }
    if (params.get('modal') === 'sizer') {
      openModal('sizer-modal');
    } else if (params.get('modal') === 'register') {
      openPartnerPortal('register');
    }
  }

  if (state.gold18kRate) {
    const mRate = document.getElementById('modal-rate-gram18');
    const cRate = document.getElementById('calc-rate-input');
    if (mRate) mRate.value = state.gold18kRate;
    if (cRate) cRate.value = state.gold18kRate;
  }

  renderCategories();
  renderCategoryHero();
  renderCatalogTabs();
  initStackBuilder();
  updateRingSizer('mm');
  renderFAQ();
  refreshAllPartnerViews();
  initScrollReveal();
  initInteractiveMotion();
  initInlineAtelierVideo();
  initPWA();

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const openBackdrop = document.querySelector('.backdrop.open');
    if (openBackdrop) {
      if (openBackdrop.id === 'video-modal') {
        closeVideoModal();
      } else {
        closeModal(openBackdrop.id);
      }
    }
    toggleCartDrawer(false);
    toggleMobileNav(false);
  });

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (document.getElementById('hero-main-img') && !prefersReducedMotion) {
    setInterval(() => {
      selectHeroSlide((state.heroSlideIndex + 1) % window.DILAN_HERO_SLIDES.length);
    }, 7000);
  }
});
