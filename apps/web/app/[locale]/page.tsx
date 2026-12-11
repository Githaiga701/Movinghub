import { t, type Locale } from "@movinghub/i18n";
import Link from "next/link";
import { Calculator } from "./calculator";

export default async function Home({ params }: PageProps<"/[locale]">) {
  const locale = (await params).locale as Locale;
  return (
    <main className="mx-auto max-w-xl space-y-6 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t(locale, "app.name")}</h1>
        <Link href={locale === "en" ? "/sw" : "/en"} className="text-sm underline">
          {t(locale, "lang.switch")}
        </Link>
      </header>
      <p className="text-lg">{t(locale, "home.tagline")}</p>
      <p className="text-sm text-stone-600">{t(locale, "home.howItWorks")}</p>
      <Calculator locale={locale} />
    </main>
  );
}
