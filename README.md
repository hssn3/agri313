# 🌱 SmartAgri Analyze v1.2.0

پلتفرم تحلیل آماری طرح‌های آزمایشی کشاورزی — **مستقل از اینترنت، بدون AI API، با محاسبات کاملاً محلی**

## قابلیت‌ها

- **۵ طرح آزمایشی:** CRD، RCBD، مربع لاتین (LSD)، فاکتوریل، کرت‌های خردشده
- **ANOVA کامل** با جداول F دقیق (محاسبهٔ عددی، نه جدول ثابت)
- **مقایسهٔ میانگین:** Duncan، Tukey HSD، LSD — با حروف گروه‌بندی استاندارد (الگوریتم کلیک ماکسیمال)
- **آزمون نرمالیتهٔ Shapiro–Wilk** با الگوریتم Royston (AS R94) — معتبر از n=3 تا 5000
- **همبستگی پیرسون** و **رگرسیون خطی** با مدیریت دادهٔ خالی (pairwise complete)
- **اعتبارسنجی داده** پیش از تحلیل: تعداد مشاهده، تکرارها، سلول‌های خالی، ساختار مربع لاتین
- **Import از CSV** (با پشتیبانی گیومه/ویرگول داخل فیلد) و **Export به Excel** و چاپ/PDF
- **تاریخچهٔ پروژه‌ها** در localStorage با به‌روزرسانی رکورد (بدون تکرار)
- **تفسیر فارسی** rule-based

## اجرای محلی

```bash
npm install

npm run dev:all      # frontend (5173) + backend (3000) با هم
npm run dev          # فقط Vite
npm run server:dev   # فقط Express
```

## Build و اجرا

```bash
npm run build        # typecheck + build فرانت → dist/
npm run server:build # کامپایل سرور → dist-server/index.js
npm start            # node dist-server/index.js
```

## تست

```bash
npm test             # ۲۷ تست موتور آماری (tsx --test)
npm run test:api     # ۱۲ تست یکپارچهٔ بک‌اند (سرور را خودش بالا می‌آورد)
npm run test:e2e     # اجرای ۵ طرح در Chrome واقعی (نیازمند puppeteer-core و یک سرور روی 3111)
npm run test:all     # موتور + API
```

مرجع‌های آماری تست‌ها به‌صورت مستقل با پایتون (`ref_calc.py`) محاسبه شده‌اند.

## اجرا با PM2 (ویندوز/لینوکس)

```powershell
npm install -g pm2
pm2 start ecosystem.config.cjs
pm2 save
pm2 logs smartagri
```

`ecosystem.config.cjs` مسیرها را نسبی می‌گیرد؛ نیازی به ویرایش مسیر نیست.

## متغیرهای محیطی

| متغیر | پیش‌فرض | توضیح |
|---|---|---|
| `PORT` | `3000` | پورت سرور |
| `CLIENT_ORIGIN` | — | فقط برای اجرای جداگانهٔ فرانت (CORS)؛ چند مقدار با ویرگول |
| `ADMIN_TOKEN` | — | فعال‌سازی مسیرهای `/api/admin`؛ بدون آن پنل مدیریت بسته است (503) |

## ساختار

```
src/          فرانت‌اند React + TypeScript (موتور آماری در src/engine)
server/       Express (CSV، Excel، health)
tests/        تست‌های موتور، API و E2E
scripts/      ابزار نسخه‌گذاری
```

## نکته‌ها

- همهٔ محاسبات در مرورگر انجام می‌شود؛ دادهٔ پژوهشی از دستگاه خارج نمی‌شود.
- پنل مدیریت در این نسخه پایگاه داده ندارد؛ عملیات نوشتن با 501 پاسخ می‌دهد.
- آزمون‌های E2E به `puppeteer-core` و Chrome نصب‌شده نیاز دارند.
