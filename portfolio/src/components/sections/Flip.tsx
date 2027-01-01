"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Locale } from "@/types/content";

const CARD: Record<Locale, { head: string; title: string; sub: string; step: string; phone: string }> = {
  ar: { head: "تفاصيل الحجز", title: "شاليه في صلالة", sub: "ثلاث ليالٍ، ضيفان", step: "الخطوة", phone: "هاتف المالك" },
  en: { head: "Booking details", title: "Chalet in Salalah", sub: "Three nights, two guests", step: "Step", phone: "Owner phone" },
};

/** "Not everything flips": one booking card the visitor mirrors between RTL and LTR. */
export function Flip() {
  const t = useTranslations("flip");
  const locale = useLocale() as Locale;
  const [side, setSide] = useState<Locale>(locale);
  const c = CARD[side];
  const list = (key: "moves" | "stays") => (
    <div>
      <h3>{t(key)}</h3>
      <ul>
        {(t.raw(`${key}List`) as string[]).map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  );

  return (
    <section className="flip on-pink" id="flip">
      <div className="flip__text">
        <h2 className="section-title">{t("title")}</h2>
        <p>{t("text")}</p>
        <div className="flip__lists">
          {list("moves")}
          {list("stays")}
        </div>
        <button type="button" className="btn btn--solid" onClick={() => setSide(side === "ar" ? "en" : "ar")}>
          <span>{t(side === "ar" ? "toEn" : "toAr")}</span>
        </button>
      </div>
      <div className="fcard" dir={side === "ar" ? "rtl" : "ltr"} lang={side} aria-live="polite">
        <div className="fcard__bar">
          <svg className="fcard__back" viewBox="0 0 28 28" aria-hidden="true"><path d="M17 5 8 14l9 9" /></svg>
          <span>{c.head}</span>
          <bdi className="fcard__logo" dir="ltr">YA.</bdi>
        </div>
        <div className="fcard__row">
          <span className="fcard__media"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="M12 6v32l26-16z" /></svg></span>
          <span><strong>{c.title}</strong>{c.sub}</span>
        </div>
        <div>
          <div className="fcard__pair"><span>{c.step}</span><bdi dir="ltr">3 / 5</bdi></div>
          <div className="fcard__track"><i /></div>
        </div>
        <div className="fcard__pair fcard__phone"><span>{c.phone}</span><bdi dir="ltr">+968 5550 0123</bdi></div>
      </div>
    </section>
  );
}
