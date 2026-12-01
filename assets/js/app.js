/* ==========================================================================
   DILAN GOLD GALLERY & ATELIER — INTERACTIVE ENGINE
   - Honest "در حال بروزرسانی" price state by default (zero fake numbers)
   - Optional manual rate simulation across catalog, laser studio, & cart
   - Custom vector jewelry SVG motifs (no cliché emojis)
   - Hero spotlight carousel + IntersectionObserver scroll reveals
   ========================================================================== */

const state = {
  gold18kRate: null, // null => "در حال بروزرسانی"
  buy18kRate: null,
  abshodehRate: null,
  coinRate: null,
  mode: 'retail', // 'retail' | 'b2b'
  activeCategory: 'all',
  readyOnly: false,
  wishlist: [],
  cart: [],
  heroSlideIndex: 0
};

const LASER_MOTIF_SVGS = {
  olive: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 19C9 15 14 10 19 5"/><path d="M10 14c-3.2 0-4.8-2.2-4.8-4.5 2.4 0 4.5 1.4 4.8 4.5Z"/><path d="M14.5 9.5c0-3.2 2.2-4.8 4.5-4.8 0 2.4-1.4 4.5-4.5 4.8Z"/><path d="M13 11c3.2 0 4.8 2.2 4.8 4.5-2.4 0-4.5-1.4-4.8-4.5Z"/></svg>',
  diamond: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="6 3 18 3 22 9 12 21 2 9 6 3"/><line x1="2" y1="9" x2="22" y2="9"/><polyline points="12 21 8.5 9 12 3 15.5 9 12 21"/></svg>',
  infinity: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/></svg>',
  crown: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="m2 7 5 5 5-7 5 7 5-5-2 12H4L2 7Z"/><line x1="4" y1="21" x2="20" y2="21"/></svg>',
  none: ''
};

/* --- Number & Formatting Helpers --- */
function toFaDigits(input) {
  const map = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  return String(input).replace(/\d/g, d => map[Number(d)]);
}

function formatToman(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return 'در حال بروزرسانی';
  return toFaDigits(Math.round(amount).toLocaleString('en-US')) + ' تومان';
}

function formatGrams(g) {
  return toFaDigits(Number(g).toFixed(3)) + ' گرم';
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
  setTimeout(() => el.remove(), 3400);
}

/* --- Theme & Mobile Nav (Light Porcelain White Default) --- */
function toggleTheme() {
  const root = document.documentElement;
  const isDark = root.classList.toggle('dark');
  const label = document.getElementById('theme-label');
  if (label) label.textContent = isDark ? 'تم سفید' : 'تم شب';
  localStorage.setItem('dilan_theme_v2', isDark ? 'dark' : 'light');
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

/* --- Hero Interactive Spotlight Switcher --- */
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
  }, 180);

  document.querySelectorAll('.slide-idx-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === idx);
  });
}

/* --- Purchase Mode Switch (Retail vs B2B Wholesale) --- */
function setPurchaseMode(mode) {
  state.mode = mode;
  document.getElementById('mode-retail-btn').classList.toggle('active', mode === 'retail');
  document.getElementById('mode-b2b-btn').classList.toggle('active', mode === 'b2b');

  const eyebrow = document.getElementById('catalog-mode-eyebrow');
  const heroWage = document.getElementById('hero-wage-stat');
  const drawerMode = document.getElementById('drawer-mode-label');

  if (mode === 'b2b') {
    eyebrow.textContent = 'ویترین بنکداری همکاران • اجرت عمده (۳.۵٪ تا ۳.۹٪)';
    heroWage.textContent = 'اجرت ۳.۵٪+';
    drawerMode.textContent = 'بنکداری همکار (عمده)';
    showToast('حالت بنکداری همکار فعال شد — وزن خالص و پک همکار نمایش داده می‌شود.');
  } else {
    eyebrow.textContent = 'ویترین خرده‌فروشی • اجرت کارگاهی ۵٪ بدون مالیات';
    heroWage.textContent = 'اجرت ۵٪';
    drawerMode.textContent = 'خرده‌فروشی (اجرت ۵٪)';
    showToast('حالت خریدار تکی (مصرف‌کننده) با اجرت ۵٪ فعال شد.');
  }
  renderCatalog();
  updateLaserStudio();
  updateStackBuilder();
  renderCart();
}

/* --- Categories Lookbook --- */
function renderCategories() {
  const grid = document.getElementById('category-bento-grid');
  if (!grid) return;
  grid.innerHTML = window.DILAN_CATEGORIES.map(cat => {
    const count = window.DILAN_PRODUCTS.filter(p => p.category === cat.id).length;
    return `
      <article class="cat-card ${cat.layoutClass}" onclick="selectCategoryFromBento('${cat.id}')" tabindex="0" role="button">
        <img src="${cat.image}" alt="${cat.title}" class="cat-bg-img" loading="lazy">
        <div class="cat-scrim"></div>
        <div class="cat-meta">
          <div>
            <h3 class="cat-title">${cat.title}</h3>
            <div class="cat-sub">${cat.subtitle}</div>
          </div>
          <span class="cat-count-chip tnum">${toFaDigits(count)} اثر</span>
        </div>
      </article>
    `;
  }).join('');
}

function selectCategoryFromBento(catId) {
  state.activeCategory = catId;
  renderCatalogTabs();
  renderCatalog();
  document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
}

/* --- Catalog Tabs & Product Cards --- */
function renderCatalogTabs() {
  const tabsWrap = document.getElementById('catalog-tabs');
  if (!tabsWrap) return;
  const tabs = [
    { id: 'all', title: 'همه آثار کارگاه' },
    ...window.DILAN_CATEGORIES.map(c => ({ id: c.id, title: c.title }))
  ];
  tabsWrap.innerHTML = tabs.map(t => `
    <button type="button" class="filter-tab ${state.activeCategory === t.id ? 'active' : ''}" onclick="setCategory('${t.id}')">
      ${t.title}
    </button>
  `).join('');
}

function setCategory(catId) {
  state.activeCategory = catId;
  renderCatalogTabs();
  renderCatalog();
}

function toggleReadyOnly() {
  state.readyOnly = !state.readyOnly;
  document.getElementById('ready-filter-btn').classList.toggle('active', state.readyOnly);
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
  renderCatalog();
}

function renderCatalog() {
  const grid = document.getElementById('products-grid');
  const countLabel = document.getElementById('catalog-count-label');
  if (!grid) return;

  const query = (document.getElementById('search-input')?.value || '').trim().toLowerCase();
  const weightRange = document.getElementById('weight-filter')?.value || 'all';
  const sortMode = document.getElementById('sort-select')?.value || 'bestseller';

  let list = window.DILAN_PRODUCTS.filter(p => {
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
    countLabel.textContent = `نمایش ${toFaDigits(list.length)} اثر`;
  }

  if (list.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:48px 20px; border:1px dashed var(--border-strong); border-radius:4px;">
        <div style="font-size:15px; font-weight:600;">اثری با این فیلتر یافت نشد.</div>
        <button type="button" class="btn btn-outline btn-sm" style="margin-top:12px;" onclick="resetCatalogFilters()">نمایش همه محصولات</button>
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
    const packNote = state.mode === 'b2b' ? `حداقل پک همکار: ${toFaDigits(p.wholesalePack)} عدد` : p.craftType;
    const wageText = state.mode === 'b2b'
      ? `اجرت همکار ${toFaDigits(p.wholesaleWage)}٪`
      : `اجرت ${toFaDigits(p.retailWage)}٪ کارگاهی`;

    const priceLabel = pricing.synced ? formatToman(pricing.total) : 'قیمت: در حال بروزرسانی';
    const subLabel = pricing.synced
      ? `طلای خام: ${formatToman(pricing.rawGold)}`
      : 'بر اساس مظنه لحظه‌ای هنگام استعلام';

    return `
      <article class="product-card">
        <div class="product-media"
             onmouseenter="const img=this.querySelector('img'); if(img.dataset.alt) img.src=img.dataset.alt;"
             onmouseleave="const img=this.querySelector('img'); img.src=img.dataset.main;">
          <img src="${p.image}" data-main="${p.image}" data-alt="${p.altImage || p.image}" alt="${p.title}" loading="lazy">
          <div class="product-badges">
            <span class="badge-pill badge-wage tnum">${wageText}</span>
            ${p.readyToday ? '<span class="badge-pill badge-ready">ارسال امروز</span>' : ''}
          </div>
          <div class="product-quick-actions">
            <button type="button" class="card-mini-btn" onclick="openQuickView('${p.id}')" title="بررسی ماکرو و جزئیات" aria-label="بررسی ماکرو">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6M8 11h6"/></svg>
            </button>
            <button type="button" class="card-mini-btn ${isWished ? 'wish-active' : ''}" onclick="toggleWishlist('${p.id}')" title="ذخیره در برگزیده‌ها" aria-label="علاقه‌مندی">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="${isWished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
            </button>
          </div>
        </div>

        <div class="product-body">
          <div class="product-meta-top">
            <span>${p.categoryFa}</span>
            <span class="tnum">${p.id}</span>
          </div>

          <h3 class="product-title">${p.title}</h3>
          <div style="font-size:11px; color:var(--text-muted);">${packNote}</div>

          <div class="swatches-row">
            <div class="swatch-dots" title="رنگ طلا">
              ${p.finishes.map((f, idx) => `<span class="swatch-dot ${idx === 0 ? 'selected' : ''}" style="background:${finishColorMap[f] || '#D4AF6A'};" title="${f}" onclick="selectCardSwatch(this)"></span>`).join('')}
            </div>
            <span class="weight-pill tnum">${formatGrams(p.weight)} | عیار ${toFaDigits(p.carat)}</span>
          </div>

          <div class="product-price-box">
            <div>
              <div class="price-main tnum">${priceLabel}</div>
              <div class="price-sub tnum">${subLabel}</div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" onclick="addToCart('${p.id}')">
              + استعلام
            </button>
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
  document.getElementById('search-input').value = '';
  document.getElementById('weight-filter').value = 'all';
  document.getElementById('ready-filter-btn').classList.remove('active');
  renderCatalogTabs();
  renderCatalog();
}

/* --- Quick View Macro Modal --- */
function openQuickView(productId) {
  const p = window.DILAN_PRODUCTS.find(item => item.id === productId);
  if (!p) return;
  const pricing = computeProductPrice(p);

  const html = `
    <div class="studio-split">
      <div>
        <div style="border-radius:4px; overflow:hidden; border:1px solid var(--border-subtle); background:var(--bg-surface); aspect-ratio:4/5; position:relative;">
          <img id="qv-main-img" src="${p.image}" alt="${p.title}" style="width:100%; height:100%; object-fit:cover; transition:transform 0.25s ease;"
               onmousemove="this.style.transformOrigin=((event.offsetX/this.offsetWidth)*100)+'% '+((event.offsetY/this.offsetHeight)*100)+'%'; this.style.transform='scale(1.65)';"
               onmouseleave="this.style.transform='scale(1)';">
          <span style="position:absolute; bottom:10px; inset-inline-start:10px; font-size:10px; background:rgba(10,9,8,0.78); color:#F5F1E8; padding:4px 10px; border:1px solid rgba(212,175,106,0.35);">برای بزرگنمایی ماکرو روی تصویر حرکت کنید</span>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:14px;">
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <span class="editorial-kicker">${p.categoryFa} • کد ${p.id}</span>
          <span class="tnum" style="font-size:12px; color:var(--text-muted);">عیار ${toFaDigits(p.carat)}</span>
        </div>
        <h3 class="font-editorial" style="margin:0; font-size:24px;">${p.title}</h3>
        <p style="margin:0; font-size:13px; color:var(--text-secondary); line-height:1.8;">${p.description}</p>

        <div class="form-grid-2">
          <div>
            <label class="field-label" for="qv-finish">انتخاب رنگ طلا</label>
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

        <div style="background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:4px; padding:14px;">
          <div style="font-size:12px; font-weight:700; margin-bottom:8px; color:var(--gold-primary);">مشخصات و ساختار شفاف قیمت دیلان</div>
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

  nameRender.textContent = text;
  nameRender.className = `laser-name-preview style-${fontStyle}`;
  motifRender.innerHTML = LASER_MOTIF_SVGS[motifKey] || '';
  motifRender.style.display = motifKey === 'none' ? 'none' : 'inline-flex';
  metaRender.textContent = `${chain} • عیار ۷۵۰ • زمان آماده‌سازی در کارگاه: ۲۴ تا ۴۸ ساعت`;

  const soot = Math.round(weight * 1000);
  weightReadout.textContent = `${toFaDigits(weight.toFixed(2))} گرم (${toFaDigits(soot.toLocaleString('en-US'))} سوت)`;

  if (state.gold18kRate) {
    const wagePct = state.mode === 'b2b' ? 3.5 : 5;
    const total = weight * state.gold18kRate * (1 + wagePct / 100);
    priceReadout.textContent = formatToman(total);
  } else {
    priceReadout.textContent = 'در حال بروزرسانی (ثبت وزن دقیق در پیش‌فاکتور)';
  }
}

function addCustomLaserToCart() {
  const text = (document.getElementById('laser-text-input')?.value || '').trim() || 'دیلان';
  const chain = document.getElementById('laser-chain-select')?.value || 'زنجیر ظریف ونیزی';
  const weight = parseFloat(document.getElementById('laser-weight-range')?.value || '1.65');
  const customProduct = {
    id: `LASER-${Date.now().toString().slice(-4)}`,
    title: `پلاک لیزری سفارشی «${text}» (${chain})`,
    category: 'laser',
    categoryFa: 'سفارش لیزری',
    weight,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.5,
    image: 'assets/images/cat-laser.jpg'
  };
  addCustomItemToCart(customProduct);
}

/* --- Gold Transparency & Trade-In Calculator --- */
function updateGoldCalculator() {
  const rateRaw = document.getElementById('calc-rate-input')?.value;
  const activeRate = rateRaw ? parseFloat(rateRaw) : state.gold18kRate;
  const weight = parseFloat(document.getElementById('calc-weight-input')?.value) || 0;
  const carat = parseFloat(document.getElementById('calc-carat-select')?.value) || 750;
  const mktWagePct = parseFloat(document.getElementById('calc-market-wage')?.value) || 16;

  document.getElementById('calc-market-wage-label').textContent = `${toFaDigits(mktWagePct)}٪`;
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
    document.getElementById('calc-savings-val').textContent = `حذف کامل سود و مالیات + اجرت ۵٪`;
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

/* --- Curated Stack & Gift Builder --- */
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
  const ids = [
    document.getElementById('stack-necklace')?.value,
    document.getElementById('stack-bracelet')?.value,
    document.getElementById('stack-ring')?.value
  ];
  return ids.map(id => window.DILAN_PRODUCTS.find(p => p.id === id)).filter(Boolean);
}

function updateStackBuilder() {
  const items = getSelectedStackProducts();
  const wrap = document.getElementById('stack-preview-items');
  if (!wrap) return;

  let totalW = 0;
  let totalP = 0;
  let allSynced = Boolean(state.gold18kRate);

  wrap.innerHTML = items.map(p => {
    const pr = computeProductPrice(p);
    totalW += p.weight;
    if (pr.synced) totalP += pr.total;
    return `
      <div style="background:var(--bg-elevated); border:1px solid var(--border-subtle); border-radius:4px; padding:10px; text-align:center;">
        <img src="${p.image}" alt="${p.title}" style="width:100%; aspect-ratio:4/5; object-fit:cover; border-radius:2px; margin-bottom:8px;">
        <div style="font-size:11px; font-weight:600; line-height:1.4;">${p.title}</div>
        <div class="tnum" style="font-size:11px; color:var(--gold-primary); margin-top:4px;">${formatGrams(p.weight)}</div>
      </div>
    `;
  }).join('');

  document.getElementById('stack-total-weight').textContent = formatGrams(totalW);
  document.getElementById('stack-total-price').textContent = allSynced ? formatToman(totalP) : 'در حال بروزرسانی';
}

function addStackToCart() {
  const items = getSelectedStackProducts();
  items.forEach(p => addToCart(p.id, { silent: true }));
  showToast(`ست ۳ تکه با بسته‌بندی مخملی رایگان به لیست استعلام اضافه شد.`);
  toggleCartDrawer(true);
}

/* --- Ring Sizer --- */
function updateRingSizer(source) {
  const mmSlider = document.getElementById('sizer-mm-slider');
  const circInput = document.getElementById('sizer-circumference');
  const circle = document.getElementById('ring-circle-visual');
  const mmReadout = document.getElementById('sizer-mm-readout');
  const resReadout = document.getElementById('sizer-result-readout');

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

/* --- Market Rate Sync / Manual Override --- */
function syncHeaderMarketUI() {
  const dot = document.getElementById('market-sync-dot');
  const tGram = document.getElementById('ticker-gram18');
  const tBuy = document.getElementById('ticker-buy18');
  const tAbs = document.getElementById('ticker-abshodeh');
  const tCoin = document.getElementById('ticker-coin');
  const drawerStatus = document.getElementById('drawer-price-status');

  if (state.gold18kRate) {
    dot.classList.add('synced');
    tGram.textContent = formatToman(state.gold18kRate);
    tGram.className = 'ticker-val tnum';
    tBuy.textContent = state.buy18kRate ? formatToman(state.buy18kRate) : 'در حال بروزرسانی';
    tAbs.textContent = state.abshodehRate ? formatToman(state.abshodehRate) : 'در حال بروزرسانی';
    tCoin.textContent = state.coinRate ? formatToman(state.coinRate) : 'در حال بروزرسانی';
    drawerStatus.textContent = `نرخ مبنا فعال: ${formatToman(state.gold18kRate)}`;
  } else {
    dot.classList.remove('synced');
    [tGram, tBuy, tAbs, tCoin].forEach(el => {
      el.textContent = 'در حال بروزرسانی';
      el.className = 'ticker-updating tnum';
    });
    drawerStatus.textContent = 'وضعیت نرخ‌گذاری: در حال بروزرسانی با مظنه لحظه‌ای بازار';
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
  state.abshodehRate = parseFloat(document.getElementById('modal-rate-abshodeh').value) || null;
  state.coinRate = parseFloat(document.getElementById('modal-rate-coin').value) || null;

  const calcInput = document.getElementById('calc-rate-input');
  if (calcInput) calcInput.value = state.gold18kRate;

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
  state.abshodehRate = null;
  state.coinRate = null;

  ['modal-rate-gram18', 'modal-rate-buy18', 'modal-rate-abshodeh', 'modal-rate-coin', 'calc-rate-input'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });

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
  renderCart();
  if (!silent) {
    showToast(`«${item.title}» به لیست استعلام اضافه شد.`);
  }
}

function changeCartQty(idx, delta) {
  if (!state.cart[idx]) return;
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  renderCart();
}

function renderCart() {
  const listEl = document.getElementById('cart-items-list');
  const headerWeight = document.getElementById('header-cart-weight');
  const headerCount = document.getElementById('header-cart-count');
  const drawerWeight = document.getElementById('drawer-total-weight');
  const drawerPrice = document.getElementById('drawer-total-price');

  let totalWeight = 0;
  let totalCount = 0;
  let totalToman = 0;

  state.cart.forEach(item => {
    const pr = computeProductPrice(item);
    totalWeight += item.weight * item.qty;
    totalCount += item.qty;
    if (pr.synced) totalToman += pr.total * item.qty;
  });

  headerWeight.textContent = formatGrams(totalWeight);
  headerCount.textContent = toFaDigits(totalCount);
  drawerWeight.textContent = formatGrams(totalWeight);
  drawerPrice.textContent = state.gold18kRate && state.cart.length > 0 ? formatToman(totalToman) : 'در حال بروزرسانی';

  if (!listEl) return;
  if (state.cart.length === 0) {
    listEl.innerHTML = `
      <div style="text-align:center; padding:42px 16px; color:var(--text-muted); font-size:13px;">
        لیست استعلام شما در حال حاضر خالی است.<br>از ویترین آثار یا استودیو لیزری، قطعات دلخواه را انتخاب کنید.
      </div>
    `;
    return;
  }

  listEl.innerHTML = state.cart.map((item, idx) => {
    const pr = computeProductPrice(item);
    return `
      <div style="display:flex; gap:12px; align-items:center; background:var(--bg-surface); border:1px solid var(--border-subtle); border-radius:4px; padding:10px;">
        <img src="${item.image}" alt="${item.title}" style="width:56px; height:64px; border-radius:2px; object-fit:cover; flex-shrink:0;">
        <div style="flex:1; min-width:0;">
          <div style="font-size:12px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${item.title}</div>
          <div style="font-size:11px; color:var(--text-muted);" class="tnum">${formatGrams(item.weight)} • اجرت ${toFaDigits(pr.wagePct)}٪</div>
          <div style="font-size:12px; font-weight:700; color:var(--gold-primary); margin-top:2px;" class="tnum">${pr.synced ? formatToman(pr.total * item.qty) : 'قیمت: در حال بروزرسانی'}</div>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <button type="button" class="icon-btn" style="height:28px; padding-inline:8px;" onclick="changeCartQty(${idx}, -1)">-</button>
          <span class="tnum" style="font-size:12px; font-weight:700;">${toFaDigits(item.qty)}</span>
          <button type="button" class="icon-btn" style="height:28px; padding-inline:8px;" onclick="changeCartQty(${idx}, 1)">+</button>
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

  const url = `https://wa.me/${window.DILAN_BRAND.whatsappMain}?text=${encodeURIComponent(lines.join('\n'))}`;
  window.open(url, '_blank', 'noopener');
}

function printProFormaInvoice() {
  if (state.cart.length === 0) {
    showToast('لیست استعلام خالی است.');
    return;
  }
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
    <div style="border:1px solid var(--border-subtle); border-radius:4px; padding:16px; font-size:12px;">
      <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
        <div><strong>گالری طلا دیلان</strong> • ${window.DILAN_BRAND.address}</div>
        <div class="tnum">نرخ مبنا: ${state.gold18kRate ? formatToman(state.gold18kRate) : 'در حال بروزرسانی'}</div>
      </div>
      <div style="margin-bottom:12px; color:var(--text-secondary);">نام خریدار: <strong>${name}</strong> | تماس: <strong class="tnum">${phone}</strong></div>
      <table style="width:100%; border-collapse:collapse; text-align:right;">
        <thead>
          <tr style="background:var(--bg-surface);">
            <th style="padding:8px;">ردیف</th>
            <th style="padding:8px;">شرح کالا</th>
            <th style="padding:8px;">تعداد</th>
            <th style="padding:8px;">وزن</th>
            <th style="padding:8px;">اجرت</th>
            <th style="padding:8px;">جمع</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="display:flex; justify-content:space-between; margin-top:14px; font-size:14px; font-weight:700;">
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
      a: 'تمام قطعات گالری دیلان در کارگاه اختصاصی ما تولید شده و بدون واسطه‌گری بنکدار و ویترین‌دارهای سطح شهر عرضه می‌شوند. به همین دلیل هنگام استعلام نرخ، تنها قیمت خام طلای روز + ۵٪ اجرت کارگاهی محاسبه می‌گردد.'
    },
    {
      q: 'چرا روی آثار فعلاً عبارت «در حال بروزرسانی» نمایش داده می‌شود؟',
      a: 'با توجه به نوسانات لحظه‌ای مظنه در بازار تهران و تا زمان اتصال مستقیم وب‌سرویس نرخ روز، قیمت تمام آثار به حالت «در حال بروزرسانی» نمایش داده می‌شود تا قیمت غیرواقعی درج نگردد. البته از بالای صفحه می‌توانید مظنه روز را دستی وارد کرده و مبلغ دقیق را مشاهده کنید.'
    },
    {
      q: 'آیا وزن سنگ و نگین در فاکتور از وزن طلا کسر می‌شود؟',
      a: 'بله، تمامی نگین‌ها، سنگ‌های فیروزه یا برلیان پیش از وزن‌کشی نهایی از وزن خالص طلای ۱۸ عیار کسر شده و در فاکتور رسمی اتحادیه به‌صورت جداگانه قید می‌شوند.'
    },
    {
      q: 'شرایط همکاری بنکداری و فروش عمده برای همکاران طلافروش چیست؟',
      a: 'همکاران صنف در سراسر ایران می‌توانند از نوار بالای سایت گزینه «بنکداری همکار» را انتخاب کرده و فرم احراز هویت صنفی را تکمیل کنند تا دسترسی به اجرت عمده (۳.۵٪ تا ۳.۹٪) و تسویه وزن طلایی (گرم ۷۵۰) فعال شود.'
    },
    {
      q: 'امکان خرید حضوری در بازار بزرگ یا تعویض طلای کارکرده وجود دارد؟',
      a: 'بله، همه روزه از شنبه تا پنج‌شنبه (۱۰ تا ۱۸:۳۰) می‌توانید به نشانی تهران، بازار بزرگ، پاساژ دلگشا، طبقه سوم، پلاک ۸۴ مراجعه کرده و حتی طلای کارکرده خود را به نرخ روز با محصولات دیلان معاوضه کنید.'
    }
  ];

  const wrap = document.getElementById('faq-list');
  if (!wrap) return;
  wrap.innerHTML = faqs.map((f, idx) => `
    <div class="faq-item ${idx === 0 ? 'open' : ''}">
      <button type="button" class="faq-q" onclick="this.parentElement.classList.toggle('open')">
        <span>${f.q}</span>
        <svg class="faq-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="transition:transform 0.25s;"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="faq-a">${f.a}</div>
    </div>
  `).join('');
}

/* --- Modals & B2B --- */
function openModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function closeVideoModal() {
  const v = document.getElementById('atelier-video-el');
  if (v) v.pause();
  closeModal('video-modal');
}

function submitB2BForm(e) {
  e.preventDefault();
  const shop = document.getElementById('b2b-shop-name').value;
  closeModal('b2b-modal');
  setPurchaseMode('b2b');
  showToast(`درخواست همکاری «${shop}» ثبت شد و ویترین در حالت بنکداری فعال گردید.`);
}

/* --- Scroll Reveal Observer --- */
function revealVisibleSections() {
  const vh = window.innerHeight || 800;
  document.querySelectorAll('.reveal:not(.visible)').forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top <= vh * 1.08) {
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

/* --- Initialize Everything --- */
document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('dilan_theme_v2');
  if (savedTheme === 'dark') {
    document.documentElement.classList.add('dark');
    const lbl = document.getElementById('theme-label');
    if (lbl) lbl.textContent = 'تم سفید';
  }
  syncHeaderMarketUI();
  renderCategories();
  renderCatalogTabs();
  renderCatalog();
  updateLaserStudio();
  updateGoldCalculator();
  initStackBuilder();
  updateRingSizer('mm');
  renderFAQ();
  renderCart();
  initScrollReveal();

  // Gentle auto-cycle hero showcase every 7s
  setInterval(() => {
    selectHeroSlide((state.heroSlideIndex + 1) % window.DILAN_HERO_SLIDES.length);
  }, 7000);
});
