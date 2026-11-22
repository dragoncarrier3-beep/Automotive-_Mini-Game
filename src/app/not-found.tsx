"use client";

import Link from "next/link";
import { useApp } from "@/components/AppProvider";
import { Icon } from "@/components/Icon";

export default function NotFound() {
  const { t } = useApp();
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <Icon name="flag" size={40} className="text-brand" />
      <h1 className="text-2xl font-bold">{t("notFound")}</h1>
      <Link href="/" className="btn btn-primary">
        {t("goHome")}
      </Link>
    </div>
  );
}
