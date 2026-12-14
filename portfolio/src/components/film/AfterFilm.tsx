import { CV } from "@/content/cv";
import { SITE } from "@/content/site";
import { projectCategory } from "@/content/projects";
import type { Locale, Project } from "@/types/content";
import { img } from "@/utils/img";
import { TransitionLink } from "@/components/ui/TransitionLink";

const pad = (n: number) => String(n).padStart(2, "0");

const T = {
  en: {
    aboutLabel: "About",
    aboutTitle: "The designer behind the film.",
    workLabel: "Selected work",
    workTitle: "Products that left the canvas.",
    viewAll: "All projects",
    skillsLabel: "Skills",
    skillsTitle: "What I bring to your team.",
    tools: "Tools",
    ai: "AI in my workflow",
    craft: "Craft",
    ctaLabel: "Next scene",
    ctaTitle: "Let's make your product the next scene.",
    ctaBody: "Startups, agencies and companies across the Gulf and beyond. Tell me about your project and I'll reply within a day.",
    email: "Email me",
    whatsapp: "WhatsApp",
    cv: "Download CV",
    years: "years in design",
    projects: "projects shipped",
    clients: "happy clients",
    arrow: "→",
  },
  ar: {
    aboutLabel: "نبذة",
    aboutTitle: "المصمم وراء هذا الفيلم.",
    workLabel: "أعمال مختارة",
    workTitle: "منتجات خرجت من اللوحة إلى الواقع.",
    viewAll: "كل المشاريع",
    skillsLabel: "المهارات",
    skillsTitle: "ما أضيفه لفريقك.",
    tools: "الأدوات",
    ai: "الذكاء الاصطناعي في عملي",
    craft: "الحِرفة",
    ctaLabel: "المشهد التالي",
    ctaTitle: "لنجعل منتجك المشهد التالي.",
    ctaBody: "شركات ناشئة ووكالات وشركات في الخليج وخارجه. حدّثني عن مشروعك وسأرد خلال يوم.",
    email: "راسلني بالإيميل",
    whatsapp: "واتساب",
    cv: "حمّل السيرة الذاتية",
    years: "سنوات في التصميم",
    projects: "مشروع منجز",
    clients: "عميل سعيد",
    arrow: "←",
  },
} as const;

export function AfterFilm({ locale, projects }: { locale: Locale; projects: Project[] }) {
  const t = T[locale];
  const cv = CV[locale];
  const [years, shipped, clients] = SITE.stats;
  const work = projects.filter((p) => p.study && !p.nda).slice(0, 6);

  return (
    <div className="after">
      {/* ---------- about ---------- */}
      <section className="after__sec after-about" id="about">
        <div className="after-about__photo">
          <img src={img(SITE.portrait)} alt={cv.name} loading="lazy" />
        </div>
        <div className="after-about__text">
          <span className="after__label">{t.aboutLabel}</span>
          <h2 className="after__title">{t.aboutTitle}</h2>
          <p className="after-about__lead">
            <bdi>{cv.name}</bdi> · {cv.role} · {cv.location}
          </p>
          <p className="after-about__body">{cv.tagline}</p>
          <dl className="after-about__stats">
            <div>
              <dt>{years}+</dt>
              <dd>{t.years}</dd>
            </div>
            <div>
              <dt>{shipped}+</dt>
              <dd>{t.projects}</dd>
            </div>
            <div>
              <dt>{clients}+</dt>
              <dd>{t.clients}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ---------- selected work ---------- */}
      <section className="after__sec after-work" id="work">
        <div className="after__head">
          <div>
            <span className="after__label">{t.workLabel}</span>
            <h2 className="after__title">{t.workTitle}</h2>
          </div>
          <TransitionLink href="/work" className="after__link">
            {t.viewAll} <span aria-hidden="true">{t.arrow}</span>
          </TransitionLink>
        </div>
        <ul className="after-work__grid">
          {work.map((p, i) => (
            <li key={p.slug}>
              <TransitionLink href={`/work/${p.slug}`} className="after-card">
                <span className="after-card__img">
                  <img
                    src={img(p.images.card ?? p.images.thumb ?? p.images.cover)}
                    alt={p.title}
                    loading="lazy"
                    style={p.images.cardPosition ? { objectPosition: p.images.cardPosition } : undefined}
                  />
                </span>
                <span className="after-card__meta">
                  <span className="after-card__num">{pad(i + 1)}</span>
                  <span className="after-card__title">
                    <bdi>{p.title}</bdi>
                  </span>
                  <span className="after-card__cat">{projectCategory(p, locale, p.type)}</span>
                </span>
              </TransitionLink>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- skills ---------- */}
      <section className="after__sec after-skills" id="process">
        <span className="after__label">{t.skillsLabel}</span>
        <h2 className="after__title">{t.skillsTitle}</h2>
        <div className="after-skills__cols">
          <div>
            <h3>{t.craft}</h3>
            <ul className="after-chips">
              {[...cv.technical, ...cv.personal].map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>{t.tools}</h3>
            <ul className="after-chips">
              {cv.tools.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>{t.ai}</h3>
            <ul className="after-chips">
              {cv.aiTools.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- contact CTA ---------- */}
      <section className="after__sec after-cta" id="contact">
        <span className="after__label">{t.ctaLabel}</span>
        <h2 className="after-cta__title">{t.ctaTitle}</h2>
        <p className="after-cta__body">{t.ctaBody}</p>
        <div className="after-cta__actions">
          <a className="after-btn after-btn--primary" href={`mailto:${SITE.email}`}>
            {t.email}
          </a>
          <a className="after-btn" href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer">
            {t.whatsapp}
          </a>
          <a className="after-btn" href={img(SITE.cv)} download>
            {t.cv}
          </a>
        </div>
        <a className="after-cta__mail" href={`mailto:${SITE.email}`}>
          {SITE.email}
        </a>
      </section>
    </div>
  );
}
