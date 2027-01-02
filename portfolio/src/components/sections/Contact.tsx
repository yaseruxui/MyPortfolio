import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";
import { SITE } from "@/content/site";
import { img } from "@/utils/img";
import { ContactMail } from "./ContactMail";
import { SOCIAL_PATHS } from "@/content/tool-icons";
import { BrandIcon } from "@/components/ui/BrandIcon";

const SOCIAL = [
  { key: "behance", label: "Behance" },
  { key: "dribbble", label: "Dribbble" },
  { key: "linkedin", label: "LinkedIn" },
] as const;

export function Contact() {
  const t = useTranslations("contact");
  const ar = useLocale() === "ar";
  const En = ar ? "p" : "h2";
  const Ar = ar ? "h2" : "p";

  return (
    <section className="contact on-blue" id="contact">
      <div className="contact__title" dir="ltr">
        <En lang="en" aria-hidden={ar || undefined}>Start from<br />either side.</En>
        <Ar lang="ar" dir="rtl" aria-hidden={!ar || undefined}>ابدأ من أي<br />جهة تريد.</Ar>
      </div>

      <div className="contact__mail">
        <span className="contact__hint">{t("mailHint")}</span>
        <ContactMail email={SITE.email} labels={{ copy: t("copy"), copied: t("copied") }} />
      </div>

      <div className="contact__links">
        <div className="contact__actions">
          {SITE.whatsapp && (
            <a href={`https://wa.me/${SITE.whatsapp}`} className="btn btn--solid" target="_blank" rel="noopener">
              <BrandIcon name="whatsapp" />
              <span>{t("whatsapp")}</span>
            </a>
          )}
          <a href={img(SITE.cv)} className="btn" download>
            <span>{t("cv")}</span> <i aria-hidden="true">↓</i>
          </a>
        </div>
        <div className="contact__social">
          {SOCIAL.filter((s) => SITE.social[s.key]).map((s) => (
            <a
              key={s.key}
              href={SITE.social[s.key]}
              className="social"
              target="_blank"
              rel="noopener"
              style={{ "--brand": SOCIAL_PATHS[s.key]!.hex } as CSSProperties}
            >
              <BrandIcon name={s.key} />
              <span dir="ltr">{s.label}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
