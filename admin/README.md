# لوحة البورتفوليو (admin)

لوحة تحكم لإضافة وتعديل مشاريع البورتفوليو بدون كود، بنفس واجهة لوحة سكة
(React 19 · Vite · Tailwind 4 · shadcn/ui · RTL).

- **المشاريع**: جدول/بطاقات، بحث وفلترة، ترتيب بالسحب، إظهار/إخفاء، تمييز، نسخ، حذف.
- **محرّر المشروع**: المعلومات الأساسية، المحتوى بالعربي والإنجليزي، الغلاف والمعرض
  (رفع بالسحب، تحويل تلقائي لـ WebP، ترتيب بالسحب)، الروابط، NDA. مسودة محلية تلقائية.
- **نظرة عامة**: أرقام سريعة وآخر التعديلات.

## كيف بتحفظ؟

ما في قاعدة بيانات. اللوحة بتقرأ وبتكتب نفس ملف الموقع
`portfolio/src/content/projects.json` والصور بـ `portfolio/public/images/work/<slug>/`.

- **على فيرسل**: كل «نشر» = commit واحد على GitHub (الـ JSON + الصور الجديدة)، وفيرسل
  بيبني الموقع من جديد تلقائيًا (دقيقة أو دقيقتين). الحفظ بيطبّق التعديل على آخر نسخة
  من الملف، فتعديلين من مكانين ما بيمسحوا بعض.
- **محليًا** (`npm run dev` بدون `GITHUB_TOKEN`): بتكتب مباشرة بمجلد `../portfolio`.

## التشغيل محليًا

```bash
cd admin
npm install
echo "ADMIN_PASSWORD=أي-كلمة-سر" > .env.local
npm run dev        # http://localhost:4331
```

## النشر على فيرسل (مرة وحدة)

1. مشروع جديد على فيرسل من نفس الريبو `yaseruxui/MyPortfolio`، و **Root Directory = `admin`**
   (الـ framework بيتعرّف لحاله: Vite).
2. متغيرات البيئة:

| المتغير | شو هو |
| --- | --- |
| `ADMIN_PASSWORD` | كلمة سر الدخول للوحة. تغييرها بيطلّع كل الجلسات. |
| `GITHUB_TOKEN` | Fine-grained token لريبو `MyPortfolio` بس، بصلاحية **Contents: Read and write**. |
| `GITHUB_REPO` | اختياري، الافتراضي `yaseruxui/MyPortfolio`. |
| `GITHUB_BRANCH` | اختياري، الافتراضي `main`. |
| `SITE_URL` | اختياري، رابط الموقع لأزرار «عرض في الموقع» (الافتراضي `https://yaser.design`). |

3. بمشروع الموقع (`portfolio`) على فيرسل، الأفضل تضيف بـ Settings → Git →
   **Ignored Build Step** هالأمر، عشان تعديلات `admin/` لحالها ما تبني الموقع:
   `git diff HEAD^ HEAD --quiet -- .` (وبمشروع اللوحة نفس الشي).

## ملاحظات

- `hidden: true` بالمشروع = محفوظ باللوحة وما بيظهر بالموقع (الموقع بيفلتره بـ `src/content/projects.ts`).
- مشاريع NDA: اللوحة بتشغّل/بتطفّي العلامة بس. الرابط والصورة السرية لسا بـ
  `portfolio/src/content/nda.server.ts` و `portfolio/private/` (لازم يضلّوا خارج المتصفح).
- نوع البيانات المشترك بـ `shared/content.ts` نسخة من `portfolio/src/types/content.ts`، خليهم متطابقين.
- لما تحذف مشروع، صوره بتضل بالريبو.
