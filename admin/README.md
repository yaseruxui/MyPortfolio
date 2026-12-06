# لوحة البورتفوليو (admin)

لوحة تحكم لإضافة وتعديل مشاريع البورتفوليو بدون كود، بنفس واجهة لوحة سكة
(React 19 · Vite · Tailwind 4 · shadcn/ui · RTL).

- **المشاريع**: جدول/بطاقات، بحث وفلترة، ترتيب بالسحب، إظهار/إخفاء، تمييز، نسخ، حذف.
- **محرّر المشروع**: المعلومات الأساسية، المحتوى بالعربي والإنجليزي، الغلاف والمعرض
  (رفع بالسحب، تحويل تلقائي لـ WebP، ترتيب بالسحب)، الروابط، NDA. مسودة محلية تلقائية.
- **نظرة عامة**: أرقام سريعة وآخر التعديلات.

## وين البيانات؟ (Supabase)

- **جدول `projects`**: صف لكل مشروع (`slug`, `position` للترتيب, `hidden`, `data` = باقي الحقول JSON).
- **جدول `admins`**: الإيميلات المسموح لها تعدّل.
- **Storage bucket `portfolio`**: الصور (`work/<slug>/...`)، عامة للقراءة.
- **الدخول**: Supabase Auth (إيميل + كلمة سر).
- **الحماية**: Row Level Security. أي حدا بيقدر يقرأ المشاريع الظاهرة، والكتابة بس للي إيميله بجدول `admins`.
  عشان هيك مفتاح الـ publishable موجود بالكود عادي.

الموقع (`portfolio/`) بيقرأ نفس الجدول (ISR كل 60 ثانية)، فالتعديل بيبيّن خلال دقيقة بدون build.
إذا Supabase ما ردّ، الموقع بيرجع لـ `portfolio/src/content/projects.json`.

## التشغيل محليًا

```bash
cd admin
npm install
npm run dev        # http://localhost:4331
```

متغيرات اختيارية (`.env.local`): `VITE_SUPABASE_URL`, `VITE_SUPABASE_KEY`, `VITE_SITE_URL`.

## النشر على فيرسل

مشروع `portfolio-admin`، Root Directory = `admin`، Framework = Vite. ما في متغيرات لازمة.

## ملاحظات

- مشاريع NDA: اللوحة بتشغّل/بتطفّي العلامة بس. الرابط والصورة السرية لسا بـ
  `portfolio/src/content/nda.server.ts` و `portfolio/private/`.
- نوع البيانات المشترك بـ `shared/content.ts` نسخة من `portfolio/src/types/content.ts`، خليهم متطابقين.
- إضافة أدمن جديد: سجّل المستخدم بـ Supabase Auth وضيف إيميله لجدول `admins`.
