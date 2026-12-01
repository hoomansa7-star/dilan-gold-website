/* ==========================================================================
   DILAN GOLD GALLERY & ATELIER — CATALOG & BRAND DATA
   Prices start in honest "در حال بروزرسانی" state until connected to a live
   price API or manual shop rate override.
   ========================================================================== */

window.DILAN_BRAND = {
  nameFa: "گالری طلا دیلان",
  nameEn: "DILAN • TEHRAN",
  tagline: "از تولید به مصرف • کارگاه اختصاصی بازار بزرگ تهران",
  address: "تهران، بازار بزرگ، پاساژ دلگشا، طبقه سوم، پلاک ۸۴",
  phones: ["09122339790", "09129548266", "09184241025"],
  whatsappMain: "989122339790",
  instagram: "@Dilan_gold_",
  hours: "شنبه تا پنج‌شنبه ۱۰:۰۰ الی ۱۸:۳۰",
  workshopWagePercent: 5,
  wholesaleMinWagePercent: 3.5
};

window.DILAN_HERO_SLIDES = [
  {
    id: "01",
    image: "assets/images/hero-editorial.jpg",
    kicker: "کلکسیون امضای دیلان • ۱۸ عیار",
    title: "طوق و بنگل برگ زیتون — ساخت کارگاه اختصاصی"
  },
  {
    id: "02",
    image: "assets/images/product-crown-ring-1.jpg",
    kicker: "اثر واقعی ویترین • ۵.۳۰ گرم",
    title: "انگشتر سلطنتی تاج تایگر با قلم‌زنی کناره"
  },
  {
    id: "03",
    image: "assets/images/product-laser-halfset.jpg",
    kicker: "تراش الماسه و لیزری • بدون نگین",
    title: "نیم‌ست هندسی تراش آینه‌ای مستقیم از کارگاه"
  }
];

window.DILAN_CATEGORIES = [
  {
    id: "laser",
    title: "طلای لیزری و پلاک اسم",
    subtitle: "برش CNC آینه‌ای • کادویی از ۰.۶ گرم",
    image: "assets/images/cat-laser.jpg",
    layoutClass: "cat-tile-wide"
  },
  {
    id: "ring",
    title: "انگشتر و حلقه ست",
    subtitle: "کلکسیون تاج، سولیتر و پلاک نقشه ایران",
    image: "assets/images/product-crown-ring-1.jpg",
    layoutClass: "cat-tile-std"
  },
  {
    id: "necklace",
    title: "گردنبند و نیم‌ست",
    subtitle: "هرینگبون، مارکیز و برگ زیتون",
    image: "assets/images/cat-necklaces.jpg",
    layoutClass: "cat-tile-med"
  },
  {
    id: "bracelet",
    title: "دستبند و بنگل",
    subtitle: "کاف برگ زیتون، بنگل قفلی و زنجیر",
    image: "assets/images/cat-bracelets.jpg",
    layoutClass: "cat-tile-med"
  },
  {
    id: "earring",
    title: "گوشواره",
    subtitle: "کروسانت، تراش الماسه و آویز فیروزه",
    image: "assets/images/cat-earrings.jpg",
    layoutClass: "cat-tile-std"
  },
  {
    id: "bullion",
    title: "شمش و آبشده سرمایه‌ای",
    subtitle: "عیار ۹۹۵ و ۷۵۰ با انگ و ری‌گیری معتبر",
    image: "assets/images/cat-bullion.svg",
    layoutClass: "cat-tile-wide"
  }
];

window.DILAN_PRODUCTS = [
  {
    id: "DLN-101",
    title: "انگشتر سلطنتی تاج تایگر دیلان",
    category: "ring",
    categoryFa: "انگشتر",
    weight: 5.30,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.8,
    wholesalePack: 3,
    readyToday: true,
    bestseller: true,
    image: "assets/images/product-crown-ring-1.jpg",
    altImage: "assets/images/product-crown-ring-2.jpg",
    finishes: ["زرد ۱۸ عیار", "رزگلد"],
    sizes: ["۵۲", "۵۴", "۵۶", "۵۸", "۶۰"],
    craftType: "ریخته‌گری دقیق + قلم‌زنی دست‌ساز",
    description: "اثر واقعی کارگاه دیلان با جزئیات برجسته تاج، قلم‌زنی کناره و پرداخت آینه‌ای؛ تنها با ۵٪ اجرت کارگاهی و بدون مالیات."
  },
  {
    id: "DLN-102",
    title: "طوق و آویز برگ زیتون لیزری دیلان",
    category: "laser",
    categoryFa: "طلای لیزری",
    weight: 4.85,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.5,
    wholesalePack: 4,
    readyToday: true,
    bestseller: true,
    image: "assets/images/cat-laser.jpg",
    altImage: "assets/images/product-olive-macro.jpg",
    finishes: ["زرد ۱۸ عیار", "رزگلد"],
    sizes: ["۴۰ سانت", "۴۵ سانت", "۵۰ سانت"],
    craftType: "برش لیزر فایبر CNC آینه‌ای",
    description: "کلکسیون امضای گالری دیلان با بافت ظریف برگ‌های زیتون، درخشش بی‌نظیر در نور و کمترین اجرت کارگاهی بازار."
  },
  {
    id: "DLN-103",
    title: "نیم‌ست تراش الماسه هندسی دیلان",
    category: "necklace",
    categoryFa: "گردنبند و نیم‌ست",
    weight: 3.95,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.6,
    wholesalePack: 3,
    readyToday: true,
    bestseller: true,
    image: "assets/images/product-laser-halfset.jpg",
    altImage: "assets/images/product-laser-earring.jpg",
    finishes: ["زرد ۱۸ عیار"],
    sizes: ["۴۲ سانت", "۴۵ سانت"],
    craftType: "تراش الماسه CNC",
    description: "نیم‌ست شامل گردنبند و گوشواره آویز با تراش هندسی درخشان بدون نگین، بسیار سبک و پرتقاضا برای هدیه و ویترین."
  },
  {
    id: "DLN-104",
    title: "کاف و بنگل لولایی برگ زیتون",
    category: "bracelet",
    categoryFa: "دستبند و بنگل",
    weight: 8.60,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.8,
    wholesalePack: 2,
    readyToday: true,
    bestseller: true,
    image: "assets/images/cat-bracelets.jpg",
    altImage: "assets/images/hero-editorial.jpg",
    finishes: ["زرد ۱۸ عیار", "سفید"],
    sizes: ["سایز ۱ (۵۵mm)", "سایز ۲ (۵۸mm)", "سایز ۳ (۶۲mm)"],
    craftType: "ساخت استحکامی کارگاهی",
    description: "بنگل تمام‌طلای دیلان با طراحی ارگانیک برگ زیتون و سطح مقاوم؛ ترکیب شکوه مجلسی و سرمایه‌گذاری کم‌اجرت."
  },
  {
    id: "DLN-105",
    title: "گوشواره کروسانت و آویز الماسه",
    category: "earring",
    categoryFa: "گوشواره",
    weight: 2.85,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.6,
    wholesalePack: 4,
    readyToday: true,
    bestseller: false,
    image: "assets/images/cat-earrings.jpg",
    altImage: "assets/images/product-laser-earring.jpg",
    finishes: ["زرد ۱۸ عیار", "سفید"],
    sizes: ["استاندارد"],
    craftType: "تراش الماسه دو رنگ",
    description: "گوشواره حلقه‌ای کروسانت سبک و مقاوم به همراه مدل آویز تراش‌خورده، گزینه‌ای عالی برای استفاده روزمره و هدیه."
  },
  {
    id: "DLN-106",
    title: "انگشتر لیزری نقشه ایران (مینیمال)",
    category: "ring",
    categoryFa: "انگشتر",
    weight: 2.40,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.5,
    wholesalePack: 5,
    readyToday: true,
    bestseller: true,
    image: "assets/images/product-iran-ring.png",
    altImage: "assets/images/product-crown-ring-1.jpg",
    finishes: ["زرد ۱۸ عیار", "رزگلد"],
    sizes: ["۵۰", "۵۲", "۵۴", "۵۶", "۵۸"],
    craftType: "برش لیزر دقیق + پولیش آینه‌ای",
    description: "انگشتر سیگنت ظریف با برش لیزر نقشه ایران؛ طراحی محبوب نسل جوان با وزن اقتصادی و گردش فروش بالا برای همکاران."
  },
  {
    id: "DLN-107",
    title: "ست زنجیر هرینگبون و مدال آینه‌ای",
    category: "necklace",
    categoryFa: "گردنبند و نیم‌ست",
    weight: 6.80,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.9,
    wholesalePack: 2,
    readyToday: true,
    bestseller: false,
    image: "assets/images/cat-necklaces.jpg",
    altImage: "assets/images/hero-editorial.jpg",
    finishes: ["زرد ۱۸ عیار"],
    sizes: ["۴۲ سانت", "۴۵ سانت"],
    craftType: "زنجیر تخت ایتالیایی + مدال کارگاهی",
    description: "ترکیب دو ردیفه زنجیر هرینگبون و مدال دایره‌ای قابلیت حکاکی لیزری تاریخ یا نام دلخواه روی مدال."
  },
  {
    id: "DLN-108",
    title: "دستبند ظریف مارکیز تک‌نگین",
    category: "bracelet",
    categoryFa: "دستبند و بنگل",
    weight: 4.15,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.8,
    wholesalePack: 3,
    readyToday: false,
    bestseller: false,
    image: "assets/images/product-bracelet-wrist.png",
    altImage: "assets/images/cat-bracelets.jpg",
    finishes: ["سفید رودیوم", "زرد ۱۸ عیار"],
    sizes: ["۱۷ سانت", "۱۸ سانت", "۱۹ سانت"],
    craftType: "مخراج‌کاری میکروپاوه کارگاهی",
    description: "دستبند النگویی ظریف با سنگ تراش مارکیز (وزن سنگ کسر شده) و قفل کلیکی امن؛ ایده‌آل برای ست‌کردن با ساعت."
  },
  {
    id: "DLN-109",
    title: "پلاک و مدال مارکیز سلطنتی دیلان",
    category: "necklace",
    categoryFa: "گردنبند و نیم‌ست",
    weight: 5.90,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.9,
    wholesalePack: 2,
    readyToday: true,
    bestseller: false,
    image: "assets/images/atelier-macro.jpg",
    altImage: "assets/images/product-necklace-editorial.png",
    finishes: ["زرد و سفید دو رنگ"],
    sizes: ["۴۵ سانت", "۵۰ سانت"],
    craftType: "تراش شیاری و مخراج‌کاری دقیق",
    description: "مدال جواهرنمای دیلان با پایه مستحکم و تراش‌های بازتاب‌دهنده نور؛ بدون محاسبه اجرت نجومی جواهرفروشی‌ها."
  },
  {
    id: "DLN-110",
    title: "پلاک لیزری سبک کادویی (زیر ۱.۲ گرم)",
    category: "laser",
    categoryFa: "طلای لیزری",
    weight: 1.05,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.5,
    wholesalePack: 10,
    readyToday: true,
    bestseller: true,
    image: "assets/images/product-laser-earring.jpg",
    altImage: "assets/images/cat-laser.jpg",
    finishes: ["زرد ۱۸ عیار"],
    sizes: ["۴۰ سانت", "۴۵ سانت"],
    craftType: "برش لیزر فایبر فوق‌ظریف",
    description: "گزینه اقتصادی و کادویی برای هدیه و تیراژ بنکداری؛ قابلیت انتخاب نام، تاریخ یا طرح دلخواه در استودیو لیزری دیلان."
  },
  {
    id: "DLN-111",
    title: "گوشواره آویز فیروزه نیشابور و طلا",
    category: "earring",
    categoryFa: "گوشواره",
    weight: 3.40,
    carat: 750,
    retailWage: 5,
    wholesaleWage: 3.9,
    wholesalePack: 3,
    readyToday: false,
    bestseller: false,
    image: "assets/images/product-earring-model.png",
    altImage: "assets/images/cat-earrings.jpg",
    finishes: ["زرد ۱۸ عیار", "سفید"],
    sizes: ["استاندارد"],
    craftType: "هنر دست اصیل + نگین فیروزه",
    description: "گوشواره آویز چشم‌نواز با الهام از هنر ایرانی (وزن سنگ فیروزه به‌طور کامل از وزن طلا کسر می‌گردد)."
  },
  {
    id: "DLN-112",
    title: "شمش ۵ گرمی پرس استاندارد دیلان (عیار ۹۹۵)",
    category: "bullion",
    categoryFa: "شمش و آبشده",
    weight: 5.00,
    carat: 995,
    retailWage: 1.5,
    wholesaleWage: 0.9,
    wholesalePack: 5,
    readyToday: true,
    bestseller: true,
    image: "assets/images/cat-bullion.svg",
    altImage: "assets/images/cat-bullion.svg",
    finishes: ["طلای ناب ۲۴ عیار (۹۹۵)"],
    sizes: ["۵ گرم", "۱۰ گرم", "۲۰ گرم"],
    craftType: "ضرب هولوگرام‌دار با گواهی عیار",
    description: "مناسب پس‌انداز و حفظ ارزش سرمایه با نقدشوندگی فوری در بازار بزرگ تهران و گارانتی بازخرید مستقیم از دیلان."
  }
];
