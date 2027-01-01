import type { Locale } from "@/types/content";

type Text = Record<Locale, string>;

export interface Journey {
  /** project slug: the journey also appears on /work/<slug> */
  slug: string;
  name: Text;
  /** section background and accent, taken from the product itself */
  bg: string;
  accent: string;
  steps: { img: string; name: Text; note: Text }[];
}

const shots = (slug: string, steps: [ar: string, en: string, noteAr: string, noteEn: string][]): Journey["steps"] =>
  steps.map(([ar, en, noteAr, noteEn], i) => ({
    img: `images/try/${slug}-${i + 1}.webp`,
    name: { ar, en },
    note: { ar: noteAr, en: noteEn },
  }));

/** Walkable demos built from real screens (the "five steps" slide of each showcase). */
export const JOURNEYS: Journey[] = [
  {
    slug: "sekaa-app",
    name: { ar: "سكة", en: "Sekaa" },
    bg: "#1240d6",
    accent: "#35f5c9",
    steps: shots("sekaa-app", [
      ["البحث", "Search", "كل مدخلات البحث في بطاقة واحدة، وتبديل بلمسة بين الإقامات والسيارات.", "Every search field in one card, and one tap to switch between stays and cars."],
      ["النتائج", "Results", "سعر الليلة والتقييم ونسبة المطابقة ظاهرة قبل فتح العقار.", "Nightly price, rating and match score are visible before you open a property."],
      ["تفاصيل العقار", "Property", "الصورة أولًا، ثم المواصفات في ست خانات، ثم مالك موثّق.", "Photo first, then the specs in six tiles, then a verified owner."],
      ["ملخص الطلب", "Summary", "الليالي ثم الضرائب ثم الإجمالي، وزر الدفع بجانب الرقم النهائي.", "Nights, then tax, then the total, with the pay button beside the final number."],
      ["حجوزاتي", "My bookings", "كل حجز بحالته وتاريخه ورقمه، والبحث برقم الحجز في الأعلى.", "Each booking with its status, dates and number, and search by number on top."],
    ]),
  },
  {
    slug: "dhofar-seasons",
    name: { ar: "مواسم ظفار", en: "Dhofar Seasons" },
    bg: "#341a63",
    accent: "#ffc933",
    steps: shots("dhofar-seasons", [
      ["الفعاليات", "Events", "الصورة تبيع الفعالية، والتاريخ والمكان تحتها مباشرة.", "The photo sells the event, with date and place right under it."],
      ["تفاصيل الفعالية", "Event details", "زران فقط في الأسفل: احجز الآن، أو أضف لخطة الزيارة.", "Only two buttons at the bottom: book now, or add to your visit plan."],
      ["اختيار المقعد", "Pick a seat", "الموعد والجناح في شاشة واحدة، وخريطة المقاعد تواجه المسرح.", "Date and section on one screen, with a seat map that faces the stage."],
      ["ملخص الطلب", "Summary", "التذكرة نفسها تظهر قبل الدفع، مع الخصم والإجمالي.", "The ticket itself appears before you pay, with the discount and total."],
      ["التذكرة", "Ticket", "رمز QR جاهز للمسح، وزر لإهداء التذكرة لصديق.", "A QR code ready to scan, and a button to gift the ticket to a friend."],
    ]),
  },
];
