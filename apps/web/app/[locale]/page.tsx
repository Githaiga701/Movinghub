import { t, type Locale } from "@movinghub/i18n";
import Link from "next/link";
import { Calculator } from "./calculator";

export default async function Home({ params }: PageProps<"/[locale]">) {
  const locale = (await params).locale as Locale;
  return (
    <main className="mx-auto max-w-xl space-y-6 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t(locale, "app.name")}</h1>
        <nav className="flex flex-wrap justify-end gap-x-4 text-sm underline">
          <Link href={`/${locale}/request/new`}>{t(locale, "nav.postMove")}</Link>
          <Link href={`/${locale}/movers`}>{t(locale, "nav.movers")}</Link>
          <Link href={`/${locale}/mover`}>{t(locale, "nav.forMovers")}</Link>
          <Link href={`/${locale}/sign-in`}>{t(locale, "nav.signIn")}</Link>
          <Link href={locale === "en" ? "/sw" : "/en"}>{t(locale, "lang.switch")}</Link>
        </nav>
      </header>
      <p className="text-lg">{t(locale, "home.tagline")}</p>
      <p className="text-sm text-stone-600">{t(locale, "home.howItWorks")}</p>
      <Calculator locale={locale} />
    </main>
  );
}
