"use client";

import Link from "next/link";
import { useI18n } from "@/components/I18nProvider";
import { href } from "@/lib/format";

export default function NotFound() {
  const { locale, t } = useI18n();
  return (
    <div className="container page page-narrow success">
      <h1>{t.notFound.title}</h1>
      <p className="lead">{t.notFound.text}</p>
      <Link href={href(locale)} className="button">
        {t.success.back}
      </Link>
    </div>
  );
}
