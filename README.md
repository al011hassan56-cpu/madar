# مدار (MADAR) by TEXLINK

منصة تشغيل الإنتاج والمشاركة في الأوردرات.

## التشغيل المحلي

```bash
cp .env.example .env
npm install
npm run db:migrate   # بعد كتابة الـ schema في المرحلة 1
npm run dev
```

## الأصول

- `public/brand/madar_logo_primary.png` للوضع الفاتح.
- `public/brand/madar_logo_dark.png` للوضع الداكن.
- `public/brand/madar_app_icon.png` للفافيكون وأيقونة PWA.
