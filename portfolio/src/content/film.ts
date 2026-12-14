import type { Locale } from "@/types/content";

/** One scene of the scroll film = one step of the design workflow.
    `still` is the poster (and the fallback while no clip exists);
    `clip` is the scene's camera clip, `connector` the flight into the NEXT scene.
    Clips are added once they are rendered — until then the film crossfades stills. */
export interface FilmScene {
  id: string;
  accent: string;
  still: string;
  clip?: string;
  clipMobile?: string;
  connector?: string;
  copy: Record<Locale, { label: string; eyebrow: string; title: string; body: string; tags: string[] }>;
}

export const FILM_SCENES: FilmScene[] = [
  {
    id: "brief",
    accent: "#FF5B2E",
    still: "/film/scene-01.jpg",
    connector: "/film/clip-1-2.mp4",
    copy: {
      en: {
        label: "The brief",
        eyebrow: "Scene 01 · The brief",
        title: "Every product starts as a blank canvas.",
        body: "A message lands: an idea, a deadline, a problem worth solving. Scroll to watch it become a real product.",
        tags: ["UX/UI Designer", "Cairo"],
      },
      ar: {
        label: "البريف",
        eyebrow: "المشهد 01 · البريف",
        title: "كل منتج يبدأ بلوحة بيضاء.",
        body: "تصل رسالة: فكرة، موعد تسليم، ومشكلة تستحق الحل. مرّر لتشاهدها تتحول إلى منتج حقيقي.",
        tags: ["مصمم UX/UI", "القاهرة"],
      },
    },
  },
  {
    id: "discovery",
    accent: "#2E6BFF",
    still: "/film/scene-02.jpg",
    connector: "/film/clip-2-3.mp4",
    copy: {
      en: {
        label: "Discovery",
        eyebrow: "Scene 02 · Discovery",
        title: "First, I listen.",
        body: "Interviews, competitors, user journeys. I find what people actually need before drawing a single pixel.",
        tags: ["Research", "User journeys", "Insights"],
      },
      ar: {
        label: "الاكتشاف",
        eyebrow: "المشهد 02 · الاكتشاف",
        title: "أولاً، أستمع.",
        body: "مقابلات، منافسون، ورحلات مستخدم. أكتشف ما يحتاجه الناس فعلاً قبل أن أرسم أي بكسل.",
        tags: ["بحث", "رحلة المستخدم", "استنتاجات"],
      },
    },
  },
  {
    id: "wireframes",
    accent: "#6B6B6B",
    still: "/film/scene-03.jpg",
    connector: "/film/clip-3-4.mp4",
    copy: {
      en: {
        label: "Wireframes",
        eyebrow: "Scene 03 · Wireframes",
        title: "Structure before style.",
        body: "Grey boxes, clear flows. Every screen earns its place before it earns its colour.",
        tags: ["Information architecture", "User flows"],
      },
      ar: {
        label: "الوايرفريم",
        eyebrow: "المشهد 03 · الوايرفريم",
        title: "الهيكل قبل الشكل.",
        body: "صناديق رمادية ومسارات واضحة. كل شاشة تستحق مكانها قبل أن تستحق ألوانها.",
        tags: ["هيكلة المعلومات", "مسارات المستخدم"],
      },
    },
  },
  {
    id: "design",
    accent: "#B14DFF",
    still: "/film/scene-04.jpg",
    connector: "/film/clip-4-5.mp4",
    copy: {
      en: {
        label: "UI design",
        eyebrow: "Scene 04 · UI design",
        title: "Then it comes alive.",
        body: "Type, colour, components and a design system that scales from the first screen to the hundredth.",
        tags: ["Design systems", "Visual identity", "Figma"],
      },
      ar: {
        label: "تصميم الواجهات",
        eyebrow: "المشهد 04 · تصميم الواجهات",
        title: "ثم تدب فيه الحياة.",
        body: "خطوط وألوان ومكونات، ونظام تصميم يكبر من الشاشة الأولى حتى المئة.",
        tags: ["أنظمة التصميم", "الهوية البصرية", "Figma"],
      },
    },
  },
  {
    id: "prototype",
    accent: "#00A870",
    still: "/film/scene-05.jpg",
    connector: "/film/clip-5-6.mp4",
    copy: {
      en: {
        label: "Prototype",
        eyebrow: "Scene 05 · Prototype & handoff",
        title: "Tested, then handed off clean.",
        body: "Clickable prototypes, real feedback, and specs developers can build from without guessing.",
        tags: ["Prototyping", "Usability tests", "Dev handoff"],
      },
      ar: {
        label: "النموذج التفاعلي",
        eyebrow: "المشهد 05 · النموذج والتسليم",
        title: "نختبره، ثم نسلّمه نظيفاً.",
        body: "نماذج تفاعلية، ملاحظات حقيقية، ومواصفات يبني منها المطورون دون تخمين.",
        tags: ["نماذج تفاعلية", "اختبار الاستخدام", "تسليم للمطورين"],
      },
    },
  },
  {
    id: "launch",
    accent: "#FFB000",
    still: "/film/scene-06.jpg",
    copy: {
      en: {
        label: "Go live",
        eyebrow: "Scene 06 · Go live",
        title: "Your product, in people's hands.",
        body: "That's how I work. Your project could be the next scene.",
        tags: [],
      },
      ar: {
        label: "الإطلاق",
        eyebrow: "المشهد 06 · الإطلاق",
        title: "منتجك بين أيدي الناس.",
        body: "هكذا أعمل. ومشروعك قد يكون المشهد التالي.",
        tags: [],
      },
    },
  },
];
