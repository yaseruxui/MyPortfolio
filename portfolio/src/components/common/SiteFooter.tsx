"use client";

import { useTranslations } from "next-intl";
import { useMotion } from "@/components/fx/MotionProvider";

export function SiteFooter() {
  const t = useTranslations("footer");
  const { scrollTo } = useMotion();

  return (
    <footer className="footer on-blue">
      <span>{t("rights")}</span>
      <a
        href="#top"
        className="link-roll"
        onClick={(e) => {
          e.preventDefault();
          const el = document.getElementById("top");
          if (el) scrollTo(el);
          else scrollTo(0);
        }}
      >
        <span data-text={t("top")}>{t("top")}</span>
      </a>
    </footer>
  );
}
