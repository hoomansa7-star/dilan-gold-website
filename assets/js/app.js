/* ==========================================================================
   DILAN GOLD GALLERY & ATELIER — INTERACTIVE ENGINE
   - Minimal Gallery Catalog with slide-up hover action tray
   - Honest "در حال بروزرسانی" price state with optional manual rate test
   - Smooth Cursor Warm Gold Halo + Scroll Progress Thread
   - Custom SVG jewelry motifs + Laser Studio + 5% Calculator + Stack Builder
   ========================================================================== */

const state = {
  gold18kRate: null,
  buy18kRate: null,
  mode: 'retail',
  activeCategory: 'all',
  readyOnly: false,
  wishlist: [],
  cart: [],
  heroSlideIndex: 0
};

const LASER_MOTIF_SVGS = {
  olive: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 19C9 15 14 10 19 5"/><path d="M10 14c-3.2 0-4.8-2.2-4.8-4.5 2.4 0 4.5 1.4 4.8 4.5Z"/><path d="M14.5 9.5c0-3.2 2.2-4.8 4.5-4.8 0 2.4-1.4 4.5-4.5 4.8Z"/><path d="M13 11c3.2 0 4.8 2.2 4.8 4.5-2.4 0-4.5-1.4-4.8-4.5Z"/></svg>',
  diamond: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><polygon points="6 3 18 3 22 9 12 21 2 9 6 3"/><line x1="2" y1="9" x2="22" y2="9"/><polyline points="12 21 8.5 9 12 3 15.5 9 12 21"/></svg>',
  infinity: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/></svg>',
  crown: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="m2 7 5 5 5-7 5 7 5-5-2 12H4L2 7Z"/><line x1="4" y1="21" x2="20" y2="21"/></svg>',
  none: ''
};

/* --- Formatting Helpers --- */
function toFaDigits(input) {
  const map = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  return String(input).replace(/\d/g, d => map[Number(d)]);
}

function formatToman(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return 'در حال بروزرسانی';
  return toFaDigits(Math.round(amount).toLocaleString('en-US')) + ' تومان';
}

function formatGrams(g) {
  return toFaDigits(Number(g).toFixed(2)) + ' گرم';
}

function computeProductPrice(product) {
  const wagePct = state.mode === 'b2b' ? product.wholesaleWage : product.retailWage;
  if (!state.gold18kRate) {
    return { synced: false, rawGold: null, wagePct, wageAmount: null, total: null };
  }
  const karatFactor = product.carat / 750;
  const rawGold = product.weight * state.gold18kRate * karatFactor;
  const wageAmount = rawGold * (wagePct / 100);
  return {
    synced: true,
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
  setTimeout(() => el.remove(), 3200);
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
  if (!el) return;
  if (typeof forceState === 'boolean') {
    el.classList.toggle('open', forceState);
  } else {
    el.classList.toggle('open');
  }
}

/* --- Hero Spotlight Switcher --- */
function selectHeroSlide(idx) {
  const slides = window.DILAN_HERO_SLIDES || [];
  if (!slides[idx]) return;
  state.heroSlideIndex = idx;
  const img = document.getElementById('hero-main-img');
  const kicker = document.getElementById('hero-slide-kicker');
  const title = document.getElementById('hero-slide-title');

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

const DILAN_STATE_KEY = 'dilan_state_v2';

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
      wishlist: state.wishlist,
      mode: state.mode,
      gold18kRate: state.gold18kRate,
      buy18kRate: state.buy18kRate
    }));
  } catch (_) {}
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(DILAN_STATE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (Array.isArray(saved.cart)) state.cart = saved.cart;
    if (Array.isArray(saved.wishlist)) state.wishlist = saved.wishlist;
    if (saved.mode === 'b2b' || saved.mode === 'retail') state.mode = saved.mode;
    if (typeof saved.gold18kRate === 'number' && saved.gold18kRate > 0) state.gold18kRate = saved.gold18kRate;
    if (typeof saved.buy18kRate === 'number' && saved.buy18kRate > 0) state.buy18kRate = saved.buy18kRate;
  } catch (_) {}
}

/* --- Purchase Mode Switch --- */
function setPurchaseMode(mode, silent = false) {
  state.mode = mode;
  document.getElementById('mode-retail-btn')?.classList.toggle('active', mode === 'retail');
  document.getElementById('mode-b2b-btn')?.classList.toggle('active', mode === 'b2b');

  const eyebrow = document.getElementById('catalog-mode-eyebrow');
  const heroWage = document.getElementById('hero-wage-stat');
  const drawerMode = document.getElementById('drawer-mode-label');

  if (mode === 'b2b') {
    if (eyebrow) {
      eyebrow.textContent = isCategoryPage()
        ? 'فروش عمده و بنکداری • اجرت همکار (۳.۵٪ تا ۳.۹٪)'
        : 'آثار منتخب بنکداری • اجرت همکار (۳.۵٪ تا ۳.۹٪)';
    }
    if (heroWage) heroWage.textContent = '۳.۵٪+';
    if (drawerMode) drawerMode.textContent = 'بنکداری همکار (عمده)';
    if (!silent) showToast('حالت بنکداری همکار فعال شد.');
  } else {
    if (eyebrow) {
      eyebrow.textContent = isCategoryPage()
        ? 'عرضه مستقیم کارگاهی • اجرت ۵٪ بدون مالیات'
        : 'آثار منتخب کارگاه • اجرت کارگاهی ۵٪';
    }
    if (heroWage) heroWage.textContent = '۵٪';
    if (drawerMode) drawerMode.textContent = 'خرده‌فروشی (اجرت ۵٪)';
    if (!silent) showToast('حالت خریدار تکی (۵٪ اجرت) فعال شد.');
  }
  savePersistedState();
  renderCatalog();
  updateLaserStudio();
  updateStackBuilder();
  renderCart();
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
            <img src="${cat.image}" alt="${cat.title}" loading="lazy">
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

  document.title = `${cat.title} | گالری طلا دیلان`;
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
  const tabs = window.DILAN_CATEGORIES.map(c => ({ id: c.id, title: c.title }));
  tabsWrap.innerHTML = tabs.map(t => `
    <button type="button" class="filter-tab ${state.activeCategory === t.id ? 'active' : ''}" onclick="setCategory('${t.id}')">
      ${t.title}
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

function toggleWishlist(productId) {
  const idx = state.wishlist.indexOf(productId);
  if (idx >= 0) {
    state.wishlist.splice(idx, 1);
    showToast('از لیست برگزیده‌ها حذف شد.');
  } else {
    state.wishlist.push(productId);
    showToast('در لیست برگزیده‌ها ذخیره شد.');
  }
  savePersistedState();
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
      if (weightRange === 'light' && p.weight >= 2) return false;
      if (weightRange === 'medium' && (p.weight < 2 || p.weight > 5)) return false;
      if (weightRange === 'heavy' && p.weight <= 5) return false;
      if (query) {
        const hay = `${p.title} ${p.id} ${p.categoryFa} ${p.craftType}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sortMode === 'weight-asc') return a.weight - b.weight;
      if (sortMode === 'weight-desc') return b.weight - a.weight;
      return Number(b.bestseller) - Number(a.bestseller);
    });

    if (countLabel) {
      countLabel.textContent = `${toFaDigits(list.length)} اثر`;
    }
  } else {
    // Homepage showcase: purely curated flagship works (صرفاً آثار منتخب)
    list = window.DILAN_PRODUCTS.filter(p => p.featured);
    if (countLabel) {
      countLabel.textContent = `${toFaDigits(list.length)} اثر منتخب`;
    }
  }

  if (list.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:48px 20px; border:1px dashed var(--border-strong); border-radius:2px;">
        <div style="font-size:14px;">اثری با این فیلتر یافت نشد.</div>
        <button type="button" class="btn btn-outline btn-sm" style="margin-top:12px;" onclick="resetCatalogFilters()">نمایش همه آثار</button>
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

  grid.innerHTML = list.map(p => {
    const pricing = computeProductPrice(p);
    const isWished = state.wishlist.includes(p.id);
    const priceLabel = pricing.synced ? formatToman(pricing.total) : 'در حال بروزرسانی';

    return `
      <article class="product-card">
        <div class="product-media"
             onclick="openQuickView('${p.id}')"
             onmouseenter="const img=this.querySelector('img'); if(img.dataset.alt) img.src=img.dataset.alt;"
             onmouseleave="const img=this.querySelector('img'); img.src=img.dataset.main;">
          <img src="${p.image}" data-main="${p.image}" data-alt="${p.altImage || p.image}" alt="${p.title}" loading="lazy">

          <button type="button" class="wish-corner-btn ${isWished ? 'wish-active' : ''}"
                  onclick="event.stopPropagation(); toggleWishlist('${p.id}')" title="علاقه‌مندی" aria-label="علاقه‌مندی">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="${isWished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
          </button>

          <div class="product-hover-bar" onclick="event.stopPropagation()">
            <button type="button" class="hover-action-btn" onclick="openQuickView('${p.id}')">بررسی ماکرو</button>
            <button type="button" class="hover-action-btn hover-add-btn" onclick="addToCart('${p.id}')">+ استعلام</button>
          </div>
        </div>

        <div class="product-info">
          <div class="product-info-top">
            <span>${p.categoryFa} · <span class="tnum">${p.id}</span></span>
            <div class="swatch-dots" title="رنگ طلا">
              ${p.finishes.map((f, idx) => `<span class="swatch-dot ${idx === 0 ? 'selected' : ''}" style="background:${finishColorMap[f] || '#D4AF6A'};" title="${f}" onclick="selectCardSwatch(this)"></span>`).join('')}
            </div>
          </div>

          <h3 class="product-title" onclick="openQuickView('${p.id}')">${p.title}</h3>

          <div class="product-specs-row">
            <span class="tnum" style="color:var(--text-muted);">${formatGrams(p.weight)} · اجرت ${toFaDigits(pricing.wagePct)}٪</span>
            <span class="price-main tnum">${priceLabel}</span>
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

/* --- Quick View Macro Modal (Pointer Hover + Mobile Tap Zoom) --- */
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
  const zoomHintText = window.matchMedia('(hover: hover)').matches
    ? 'بزرگنمایی ماکرو با نشانگر یا کلیک'
    : 'لمس برای بزرگنمایی ماکرو';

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
          <span class="editorial-kicker">${p.categoryFa} • کد ${p.id}</span>
          <span class="tnum" style="font-size:12px; color:var(--text-muted);">عیار ${toFaDigits(p.carat)}</span>
        </div>
        <h3 class="font-editorial" style="margin:0; font-size:22px; font-weight:500;">${p.title}</h3>
        <p style="margin:0; font-size:13px; font-weight:300; color:var(--text-secondary); line-height:1.85;">${p.description}</p>

        <div class="form-grid-2">
          <div>
            <label class="field-label" for="qv-finish">رنگ طلا</label>
            <select id="qv-finish" class="select-field">
              ${p.finishes.map(f => `<option value="${f}">${f}</option>`).join('')}
            </select>
          </div>
          <div>
            <div class="field-label">
              <span>سایز / طول</span>
              ${p.category === 'ring' ? '<button type="button" onclick="closeModal(\'quickview-modal\'); openModal(\'sizer-modal\')" style="background:none;border:0;color:var(--gold-primary);font-size:11px;cursor:pointer;padding:0;">راهنمای سایز</button>' : ''}
            </div>
            <select id="qv-size" class="select-field">
              ${p.sizes.map(s => `<option value="${s}">${s}</option>`).join('')}
            </select>
          </div>
        </div>

        <div style="background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:2px; padding:14px;">
          <div class="calc-line"><span>وزن خالص طلا:</span><strong class="tnum">${formatGrams(p.weight)}</strong></div>
          <div class="calc-line"><span>ارزش طلای خام:</span><strong class="tnum">${pricing.synced ? formatToman(pricing.rawGold) : 'در حال بروزرسانی'}</strong></div>
          <div class="calc-line"><span>اجرت کارگاهی:</span><strong class="tnum">${toFaDigits(pricing.wagePct)}٪</strong></div>
          <div class="calc-line"><span>مالیات و سود اضافه:</span><strong style="color:var(--emerald);">۰ تومان (حذف‌شده)</strong></div>
          <div class="calc-line" style="font-size:14px; padding-top:8px;">
            <strong>قیمت نهایی:</strong>
            <strong class="tnum" style="color:var(--gold-primary);">${pricing.synced ? formatToman(pricing.total) : 'در حال بروزرسانی'}</strong>
          </div>
        </div>

        <button type="button" class="btn btn-primary" onclick="addFromQuickView('${p.id}')">
          افزودن به لیست استعلام / پیش‌فاکتور
        </button>
      </div>
    </div>
  `;
  document.getElementById('quickview-content').innerHTML = html;
  openModal('quickview-modal');
}

function addFromQuickView(productId) {
  const finish = document.getElementById('qv-finish')?.value;
  const size = document.getElementById('qv-size')?.value;
  addToCart(productId, { finish, size });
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

/* --- Laser Nameplate Studio --- */
function updateLaserStudio() {
  const text = (document.getElementById('laser-text-input')?.value || '').trim() || 'دیلان';
  const fontStyle = document.getElementById('laser-font-select')?.value || 'modern';
  const motifKey = document.getElementById('laser-motif-select')?.value || 'olive';
  const chain = document.getElementById('laser-chain-select')?.value || 'زنجیر ظریف ونیزی';
  const weight = parseFloat(document.getElementById('laser-weight-range')?.value || '1.65');

  const nameRender = document.getElementById('laser-text-render');
  const motifRender = document.getElementById('laser-motif-render');
  const metaRender = document.getElementById('laser-meta-render');
  const weightReadout = document.getElementById('laser-weight-readout');
  const priceReadout = document.getElementById('laser-price-readout');
  if (!nameRender || !motifRender || !metaRender || !weightReadout || !priceReadout) return;

  nameRender.textContent = text;
  nameRender.className = `laser-name-preview style-${fontStyle}`;
  motifRender.innerHTML = LASER_MOTIF_SVGS[motifKey] || '';
  motifRender.style.display = motifKey === 'none' ? 'none' : 'inline-flex';
  metaRender.textContent = `${chain} • عیار ۷۵۰ • آماده‌سازی در کارگاه: ۲۴ تا ۴۸ ساعت`;

  const soot = Math.round(weight * 1000);
  weightReadout.textContent = `${toFaDigits(weight.toFixed(2))} گرم (${toFaDigits(soot.toLocaleString('en-US'))} سوت)`;

  if (state.gold18kRate) {
    const wagePct = state.mode === 'b2b' ? 3.5 : 5;
    const total = weight * state.gold18kRate * (1 + wagePct / 100);
    priceReadout.textContent = formatToman(total);
  } else {
    priceReadout.textContent = 'در حال بروزرسانی';
  }
}

function addCustomLaserToCart() {
  const text = (document.getElementById('laser-text-input')?.value || '').trim() || 'دیلان';
  const chain = document.getElementById('laser-chain-select')?.value || 'زنجیر ظریف ونیزی';
  const weight = parseFloat(document.getElementById('laser-weight-range')?.value || '1.65');
  addCustomItemToCart({
    id: `LASER-${Date.now().toString().slice(-4)}`,
    title: `پلاک لیزری سفارشی «${text}» (${chain})`,
    category: 'laser',
    categoryFa: 'سفارش لیزری',
    weight,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.5,
    image: 'assets/images/cat-laser.jpg'
  });
}

/* --- Transparency & Trade-In Calculator --- */
function updateGoldCalculator() {
  const mktWageLabel = document.getElementById('calc-market-wage-label');
  if (!mktWageLabel) return;
  const rateRaw = document.getElementById('calc-rate-input')?.value;
  const activeRate = rateRaw ? parseFloat(rateRaw) : state.gold18kRate;
  const weight = parseFloat(document.getElementById('calc-weight-input')?.value) || 0;
  const carat = parseFloat(document.getElementById('calc-carat-select')?.value) || 750;
  const mktWagePct = parseFloat(document.getElementById('calc-market-wage')?.value) || 16;

  mktWageLabel.textContent = `${toFaDigits(mktWagePct)}٪`;
  document.getElementById('calc-mkt-wage-pct').textContent = `${toFaDigits(mktWagePct)}٪`;

  const oldW = parseFloat(document.getElementById('tradein-weight')?.value) || 0;
  const oldC = parseFloat(document.getElementById('tradein-carat')?.value) || 750;

  if (!activeRate) {
    document.getElementById('calc-dilan-raw').textContent = 'در حال بروزرسانی';
    document.getElementById('calc-dilan-wage').textContent = '۵٪ کارگاهی';
    document.getElementById('calc-dilan-total').textContent = 'در حال بروزرسانی';
    document.getElementById('calc-mkt-raw').textContent = 'در حال بروزرسانی';
    document.getElementById('calc-mkt-wage').textContent = `${toFaDigits(mktWagePct)}٪`;
    document.getElementById('calc-mkt-profit').textContent = '۷٪ روی کل';
    document.getElementById('calc-mkt-tax').textContent = '۱۰٪ اجرت و سود';
    document.getElementById('calc-mkt-total').textContent = 'در حال بروزرسانی';
    document.getElementById('calc-savings-val').textContent = 'حذف سود و مالیات + اجرت ۵٪';
    document.getElementById('tradein-credit-val').textContent = oldW > 0 ? 'در حال بروزرسانی با مظنه خرید' : '۰ تومان';
    document.getElementById('calc-payable-after-tradein').textContent = '';
    return;
  }

  const raw = weight * activeRate * (carat / 750);
  const dilanWage = raw * 0.05;
  const dilanTotal = raw + dilanWage;
  const mktWage = raw * (mktWagePct / 100);
  const mktProfit = (raw + mktWage) * 0.07;
  const mktTax = (mktWage + mktProfit) * 0.10;
  const mktTotal = raw + mktWage + mktProfit + mktTax;
  const savings = Math.max(0, mktTotal - dilanTotal);

  document.getElementById('calc-dilan-raw').textContent = formatToman(raw);
  document.getElementById('calc-dilan-wage').textContent = formatToman(dilanWage);
  document.getElementById('calc-dilan-total').textContent = formatToman(dilanTotal);
  document.getElementById('calc-mkt-raw').textContent = formatToman(raw);
  document.getElementById('calc-mkt-wage').textContent = formatToman(mktWage);
  document.getElementById('calc-mkt-profit').textContent = formatToman(mktProfit);
  document.getElementById('calc-mkt-tax').textContent = formatToman(mktTax);
  document.getElementById('calc-mkt-total').textContent = formatToman(mktTotal);
  document.getElementById('calc-savings-val').textContent = formatToman(savings);

  const buyBase = state.buy18kRate || activeRate * 0.985;
  const equiv750 = oldW * (oldC / 750);
  const tradeinCredit = equiv750 * buyBase;
  document.getElementById('tradein-credit-val').textContent = formatToman(tradeinCredit);

  const payableEl = document.getElementById('calc-payable-after-tradein');
  if (oldW > 0) {
    const diff = dilanTotal - tradeinCredit;
    payableEl.textContent = diff >= 0
      ? `مابه‌التفاوت نقدی پس از کسر طلای تعویضی: ${formatToman(diff)}`
      : `بستانکاری شما از گالری دیلان: ${formatToman(Math.abs(diff))}`;
  } else {
    payableEl.textContent = '';
  }
}

/* --- Curated Stack Builder --- */
function initStackBuilder() {
  const neckSel = document.getElementById('stack-necklace');
  const bracSel = document.getElementById('stack-bracelet');
  const ringSel = document.getElementById('stack-ring');
  if (!neckSel || !bracSel || !ringSel) return;

  const necks = window.DILAN_PRODUCTS.filter(p => p.category === 'necklace' || p.category === 'laser');
  const bracs = window.DILAN_PRODUCTS.filter(p => p.category === 'bracelet');
  const rings = window.DILAN_PRODUCTS.filter(p => p.category === 'ring' || p.category === 'earring');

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

  let totalW = 0, totalP = 0;
  const allSynced = Boolean(state.gold18kRate);

  wrap.innerHTML = items.map(p => {
    const pr = computeProductPrice(p);
    totalW += p.weight;
    if (pr.synced) totalP += pr.total;
    return `
      <div style="background:var(--bg-elevated); border:1px solid var(--border-subtle); border-radius:2px; padding:10px; text-align:center;">
        <img src="${p.image}" alt="${p.title}" style="width:100%; aspect-ratio:4/5; object-fit:cover; border-radius:2px; margin-bottom:8px;">
        <div style="font-size:11px; font-weight:500; line-height:1.4;">${p.title}</div>
        <div class="tnum" style="font-size:11px; color:var(--gold-primary); margin-top:4px;">${formatGrams(p.weight)}</div>
      </div>
    `;
  }).join('');

  document.getElementById('stack-total-weight').textContent = formatGrams(totalW);
  document.getElementById('stack-total-price').textContent = allSynced ? formatToman(totalP) : 'در حال بروزرسانی';
}

function addStackToCart() {
  getSelectedStackProducts().forEach(p => addToCart(p.id, { silent: true }));
  showToast('ست ۳ تکه با بسته‌بندی مخملی رایگان به لیست استعلام اضافه شد.');
  toggleCartDrawer(true);
}

/* --- Ring Sizer --- */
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
  const drawerStatus = document.getElementById('drawer-price-status');

  if (state.gold18kRate) {
    dot.classList.add('synced');
    tGram.textContent = formatToman(state.gold18kRate);
    drawerStatus.textContent = `نرخ مبنا فعال: ${formatToman(state.gold18kRate)}`;
  } else {
    dot.classList.remove('synced');
    tGram.textContent = 'در حال بروزرسانی';
    drawerStatus.textContent = 'نرخ‌گذاری: در حال بروزرسانی';
  }
}

function applyMarketRates() {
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
  showToast('نرخ دستی اعمال شد و مبالغ ویترین محاسبه شدند.');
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

/* --- Cart & Inquiry List --- */
function addToCart(productId, opts = {}) {
  const p = window.DILAN_PRODUCTS.find(item => item.id === productId);
  if (!p) return;
  addCustomItemToCart({
    ...p,
    selectedFinish: opts.finish || p.finishes[0],
    selectedSize: opts.size || p.sizes[0]
  }, opts.silent);
}

function addCustomItemToCart(item, silent = false) {
  const qtyStep = state.mode === 'b2b' && item.wholesalePack ? item.wholesalePack : 1;
  const existing = state.cart.find(c => c.id === item.id && c.selectedFinish === item.selectedFinish && c.selectedSize === item.selectedSize);
  if (existing) {
    existing.qty += qtyStep;
  } else {
    state.cart.push({ ...item, qty: qtyStep });
  }
  savePersistedState();
  renderCart();
  if (!silent) showToast(`«${item.title}» به لیست استعلام اضافه شد.`);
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

  let totalWeight = 0, totalCount = 0, totalToman = 0;
  state.cart.forEach(item => {
    const pr = computeProductPrice(item);
    totalWeight += item.weight * item.qty;
    totalCount += item.qty;
    if (pr.synced) totalToman += pr.total * item.qty;
  });

  if (headerCount) headerCount.textContent = toFaDigits(totalCount);
  if (drawerWeight) drawerWeight.textContent = formatGrams(totalWeight);
  if (drawerPrice) drawerPrice.textContent = state.gold18kRate && state.cart.length > 0 ? formatToman(totalToman) : 'در حال بروزرسانی';

  if (!listEl) return;
  if (state.cart.length === 0) {
    listEl.innerHTML = `<div style="text-align:center; padding:42px 16px; color:var(--text-muted); font-size:13px;">لیست استعلام شما خالی است.</div>`;
    return;
  }

  listEl.innerHTML = state.cart.map((item, idx) => {
    const pr = computeProductPrice(item);
    return `
      <div style="display:flex; gap:12px; align-items:center; background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:2px; padding:10px;">
        <img src="${item.image}" alt="${item.title}" style="width:52px; height:64px; border-radius:2px; object-fit:cover; flex-shrink:0;">
        <div style="flex:1; min-width:0;">
          <div style="font-size:12px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.title}</div>
          <div style="font-size:11px; color:var(--text-muted);" class="tnum">${formatGrams(item.weight)} · اجرت ${toFaDigits(pr.wagePct)}٪</div>
          <div style="font-size:12px; font-weight:600; color:var(--gold-primary); margin-top:2px;" class="tnum">${pr.synced ? formatToman(pr.total * item.qty) : 'در حال بروزرسانی'}</div>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <button type="button" class="ghost-icon-btn" style="height:26px; padding-inline:8px; border-color:var(--border-subtle);" onclick="changeCartQty(${idx}, -1)">-</button>
          <span class="tnum" style="font-size:12px;">${toFaDigits(item.qty)}</span>
          <button type="button" class="ghost-icon-btn" style="height:26px; padding-inline:8px; border-color:var(--border-subtle);" onclick="changeCartQty(${idx}, 1)">+</button>
        </div>
      </div>
    `;
  }).join('');
}

function toggleCartDrawer(open) {
  document.getElementById('cart-drawer-backdrop').classList.toggle('open', open);
}

function sendCartToWhatsApp() {
  if (state.cart.length === 0) {
    showToast('ابتدا حداقل یک محصول به لیست استعلام اضافه کنید.');
    return;
  }
  const name = document.getElementById('checkout-customer-name')?.value || 'مشتری گالری';
  const phone = document.getElementById('checkout-customer-phone')?.value || 'ثبت نشده';
  const gift = document.getElementById('gift-wrap-check')?.checked ? 'با بسته‌بندی هدیه مخملی' : 'بدون بسته‌بندی هدیه';

  const lines = [
    `سلام گالری طلا دیلان`,
    `درخواست استعلام نرخ لحظه‌ای و پیش‌فاکتور (${state.mode === 'b2b' ? 'بنکداری همکار' : 'خریدار تکی'}):`,
    `نام: ${name} | تماس: ${phone}`,
    `---`
  ];
  let tw = 0, tp = 0;
  state.cart.forEach(item => {
    const pr = computeProductPrice(item);
    tw += item.weight * item.qty;
    if (pr.synced) tp += pr.total * item.qty;
    const linePrice = pr.synced ? `${Math.round(pr.total * item.qty).toLocaleString()} تومان` : 'نرخ لحظه‌ای هنگام استعلام';
    lines.push(`• ${item.title} (${item.qty} عدد | ${(item.weight * item.qty).toFixed(2)} گرم) — ${linePrice}`);
  });
  lines.push(`---`, `وزن کل: ${tw.toFixed(3)} گرم`);
  lines.push(`جمع کل: ${state.gold18kRate ? Math.round(tp).toLocaleString() + ' تومان' : 'در انتظار اعلام نرخ لحظه‌ای'}`);
  lines.push(gift);

  window.open(`https://wa.me/${window.DILAN_BRAND.whatsappMain}?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener');
}

function printProFormaInvoice() {
  if (state.cart.length === 0) { showToast('لیست استعلام خالی است.'); return; }
  const name = document.getElementById('checkout-customer-name')?.value || 'خریدار محترم';
  const phone = document.getElementById('checkout-customer-phone')?.value || '—';
  let tw = 0, tp = 0;
  const rows = state.cart.map((item, i) => {
    const pr = computeProductPrice(item);
    tw += item.weight * item.qty;
    if (pr.synced) tp += pr.total * item.qty;
    return `
      <tr style="border-bottom:1px solid var(--border-subtle);">
        <td style="padding:8px;" class="tnum">${toFaDigits(i + 1)}</td>
        <td style="padding:8px;">${item.title}</td>
        <td style="padding:8px;" class="tnum">${toFaDigits(item.qty)}</td>
        <td style="padding:8px;" class="tnum">${formatGrams(item.weight * item.qty)}</td>
        <td style="padding:8px;" class="tnum">${toFaDigits(pr.wagePct)}٪</td>
        <td style="padding:8px;" class="tnum">${pr.synced ? formatToman(pr.total * item.qty) : 'در حال بروزرسانی'}</td>
      </tr>
    `;
  }).join('');

  document.getElementById('invoice-preview-body').innerHTML = `
    <div style="border:1px solid var(--border-subtle); border-radius:2px; padding:16px; font-size:12px;">
      <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
        <div><strong>گالری طلا دیلان</strong> • ${window.DILAN_BRAND.address}</div>
        <div class="tnum">نرخ مبنا: ${state.gold18kRate ? formatToman(state.gold18kRate) : 'در حال بروزرسانی'}</div>
      </div>
      <div style="margin-bottom:12px; color:var(--text-secondary);">نام خریدار: <strong>${name}</strong> | تماس: <strong class="tnum">${phone}</strong></div>
      <table style="width:100%; border-collapse:collapse; text-align:right;">
        <thead>
          <tr style="background:var(--bg-surface);">
            <th style="padding:8px;">ردیف</th><th style="padding:8px;">شرح</th><th style="padding:8px;">تعداد</th><th style="padding:8px;">وزن</th><th style="padding:8px;">اجرت</th><th style="padding:8px;">جمع</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="display:flex; justify-content:space-between; margin-top:14px; font-size:14px; font-weight:600;">
        <span class="tnum">وزن کل: ${formatGrams(tw)}</span>
        <span class="tnum" style="color:var(--gold-primary);">جمع کل: ${state.gold18kRate ? formatToman(tp) : 'در حال بروزرسانی'}</span>
      </div>
    </div>
  `;
  openModal('invoice-modal');
}

/* --- FAQ Accordion --- */
function renderFAQ() {
  const faqs = [
    {
      q: 'چگونه اجرت ساخت در گالری دیلان تنها ۵ درصد و بدون مالیات است؟',
      a: 'تمام قطعات گالری دیلان در کارگاه اختصاصی ما تولید شده و بدون واسطه‌گری بنکدار و ویترین‌دارهای سطح شهر عرضه می‌شوند. هنگام استعلام نرخ، تنها قیمت خام طلای روز + ۵٪ اجرت کارگاهی محاسبه می‌گردد.'
    },
    {
      q: 'چرا روی آثار عبارت «در حال بروزرسانی» نمایش داده می‌شود؟',
      a: 'با توجه به نوسانات لحظه‌ای مظنه بازار تهران، تا زمان اتصال مستقیم وب‌سرویس نرخ روز، قیمت آثار در وضعیت «در حال بروزرسانی» نمایش داده می‌شود. از بالای صفحه نیز می‌توانید نرخ روز دلخواه را به‌صورت دستی وارد و آزمایش کنید.'
    },
    {
      q: 'آیا وزن سنگ و نگین در فاکتور از وزن طلا کسر می‌شود؟',
      a: 'بله، تمامی نگین‌ها، سنگ‌های فیروزه یا برلیان پیش از وزن‌کشی نهایی از وزن خالص طلای ۱۸ عیار کسر شده و در فاکتور رسمی قید می‌شوند.'
    },
    {
      q: 'شرایط همکاری بنکداری و فروش عمده چیست؟',
      a: 'همکاران صنف می‌توانند از بالای صفحه گزینه «بنکداری همکار» را انتخاب کرده و فرم احراز هویت صنفی را تکمیل کنند تا دسترسی به اجرت همکاری (۳.۵٪ تا ۳.۹٪) و تسویه وزن طلایی فعال شود.'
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

/* --- Modals & B2B --- */
function openModal(id) { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }
function closeVideoModal() {
  document.getElementById('atelier-video-el')?.pause();
  closeModal('video-modal');
}

function submitB2BForm(e) {
  e.preventDefault();
  const shop = document.getElementById('b2b-shop-name').value;
  closeModal('b2b-modal');
  setPurchaseMode('b2b');
  showToast(`درخواست همکاری «${shop}» ثبت شد و حالت بنکداری فعال گردید.`);
}

/* --- Interactive Cursor Aura + Scroll Thread + Scroll Reveal --- */
function initInteractiveMotion() {
  // 1. Scroll progress thread
  const thread = document.getElementById('scroll-progress-thread');
  const updateProgress = () => {
    if (!thread) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
    thread.style.width = `${pct}%`;
  };
  window.addEventListener('scroll', updateProgress, { passive: true });
  updateProgress();

  // 2. Smooth lerped Cursor Gold Halo on desktop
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
    if (sub) sub.textContent = 'در سافاری روی صفحه اصلی آیفون اضافه کنید';
    if (btn) btn.textContent = 'آموزش نصب';
  } else {
    if (sub) sub.textContent = 'افزودن به صفحه اصلی گوشی بدون نیاز به مرورگر';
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
        شما سایت را داخل مرورگر داخلی اپلیکیشن (اینستاگرام / تلگرام / واتساپ) باز کرده‌اید. برای نصب وب‌اپ:
      </p>
      <ol class="pwa-guide-steps">
        <li class="pwa-guide-step"><span class="pwa-step-num">۱</span><span>منوی سه نقطه بالای صفحه را بزنید و گزینه <strong>Open in Chrome</strong> یا <strong>Open in Safari</strong> را انتخاب کنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۲</span><span>پس از باز شدن در مرورگر اصلی، گزینه نصب یا افزودن به صفحه اصلی را بزنید.</span></li>
      </ol>
    `;
  } else if (isIosDevice()) {
    body.innerHTML = `
      <p style="margin:0 0 12px; font-size:12.5px; color:var(--text-secondary); line-height:1.8;">
        در گوشی‌های آیفون و آیپد (مرورگر <strong>Safari</strong>) با سه مرحله ساده وب‌اپ دیلان به صفحه اصلی اضافه می‌شود:
      </p>
      <ol class="pwa-guide-steps">
        <li class="pwa-guide-step"><span class="pwa-step-num">۱</span><span>در نوار پایین مرورگر سافاری، دکمه اشتراک‌گذاری (<strong>Share</strong> با آیکون مربع و فلش رو به بالا) را لمس کنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۲</span><span>صفحه بازشده را به پایین بکشید و گزینه <strong>Add to Home Screen</strong> را انتخاب کنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۳</span><span>در بالا سمت راست دکمه <strong>Add</strong> را بزنید تا آیکون «طلای دیلان» روی گوشی ظاهر شود.</span></li>
      </ol>
    `;
  } else {
    body.innerHTML = `
      <p style="margin:0 0 12px; font-size:12.5px; color:var(--text-secondary); line-height:1.8;">
        برای نصب وب‌اپ دیلان روی اندروید یا دسکتاپ در مرورگر <strong>Chrome / Edge</strong>:
      </p>
      <ol class="pwa-guide-steps">
        <li class="pwa-guide-step"><span class="pwa-step-num">۱</span><span>منوی سه نقطه مرورگر (بالا سمت راست یا چپ) را باز کنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۲</span><span>گزینه <strong>Install app</strong> یا <strong>Add to Home screen</strong> (نصب برنامه / افزودن به صفحه اصلی) را بزنید.</span></li>
        <li class="pwa-guide-step"><span class="pwa-step-num">۳</span><span>تأیید نصب (<strong>Install</strong>) را انتخاب کنید تا آیکون دیلان کنار سایر برنامه‌های شما قرار بگیرد.</span></li>
      </ol>
    `;
  }
  openModal('pwa-install-modal');
}

async function triggerPwaInstall() {
  if (isPwaStandalone()) {
    showToast('وب‌اپ گالری طلا دیلان هم‌اکنون در حالت نصب‌شده باز است.');
    return;
  }
  if (deferredInstallPrompt) {
    try {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        hidePwaInstallBanner();
        setPwaInstallTriggersVisible(false);
        showToast('در حال نصب وب‌اپ گالری طلا دیلان...');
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

  const register = () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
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
      showPwaInstallBanner(false);
    }
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    hidePwaInstallBanner();
    setPwaInstallTriggersVisible(false);
    showToast('وب‌اپ گالری طلا دیلان با موفقیت روی دستگاه نصب شد.');
  });

  if (isIosDevice() && !isInAppWebView()) {
    setPwaInstallTriggersVisible(true);
    showPwaInstallBanner(true);
  } else if (isMobileViewport()) {
    // Keep drawer/footer install guide reachable on mobile browsers without native prompt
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
    }
  }

  if (state.gold18kRate) {
    const mRate = document.getElementById('modal-rate-gram18');
    const cRate = document.getElementById('calc-rate-input');
    if (mRate) mRate.value = state.gold18kRate;
    if (cRate) cRate.value = state.gold18kRate;
  }

  setPurchaseMode(state.mode, true);
  syncHeaderMarketUI();
  renderCategories();
  renderCategoryHero();
  renderCatalogTabs();
  renderCatalog();
  updateLaserStudio();
  updateGoldCalculator();
  initStackBuilder();
  updateRingSizer('mm');
  renderFAQ();
  renderCart();
  initScrollReveal();
  initInteractiveMotion();
  initPWA();

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.backdrop.open').forEach(el => {
      if (el.id === 'video-modal') {
        closeVideoModal();
      } else {
        el.classList.remove('open');
      }
    });
    toggleCartDrawer(false);
    toggleMobileNav(false);
  });

  if (document.getElementById('hero-main-img')) {
    setInterval(() => {
      selectHeroSlide((state.heroSlideIndex + 1) % window.DILAN_HERO_SLIDES.length);
    }, 7000);
  }
});
