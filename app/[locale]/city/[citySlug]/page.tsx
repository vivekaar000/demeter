import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CityDirectory } from "@/app/components/CityDirectory";
import { SiteFooter, SiteHeader } from "@/app/components/SiteChrome";
import { getPublishedCity } from "@/lib/demeter/catalog";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { directoryPage, normalizeDirectoryQuery } from "@/lib/demeter/discovery";

const copy = {
  es: { eyebrow: "Directorio de restaurantes", title: "Explora restaurantes en", map: "Abrir el mapa", intro: "Explora restaurantes por nombre, cocina, barrio y dirección.", directory: "Directorio de restaurantes", search: "Buscar restaurantes", searchPlaceholder: "Nombre, cocina, barrio o dirección", neighborhood: "Barrio", allNeighborhoods: "Todos los barrios", results: "restaurantes", empty: "Ningún restaurante coincide con estos filtros.", more: "Mostrar más restaurantes" },
  fr: { eyebrow: "Répertoire des restaurants", title: "Explorez les restaurants à", map: "Ouvrir la carte", intro: "Explorez des restaurants par nom, cuisine, quartier et adresse.", directory: "Répertoire des restaurants", search: "Rechercher", searchPlaceholder: "Nom, cuisine, quartier ou adresse", neighborhood: "Quartier", allNeighborhoods: "Tous les quartiers", results: "restaurants", empty: "Aucun restaurant ne correspond à ces filtres.", more: "Afficher plus de restaurants" },
  it: { eyebrow: "Elenco dei ristoranti", title: "Esplora i ristoranti a", map: "Apri la mappa", intro: "Esplora ristoranti per nome, cucina, quartiere e indirizzo.", directory: "Elenco dei ristoranti", search: "Cerca ristoranti", searchPlaceholder: "Nome, cucina, quartiere o indirizzo", neighborhood: "Quartiere", allNeighborhoods: "Tutti i quartieri", results: "ristoranti", empty: "Nessun ristorante corrisponde ai filtri.", more: "Mostra altri ristoranti" },
} as const;

export const revalidate = 3600;

export function generateStaticParams() {
  return Object.keys(copy).map((locale) => ({ locale, citySlug: "nashville" }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; citySlug: string }> }): Promise<Metadata> {
  const { locale, citySlug } = await params;
  const words = copy[locale as keyof typeof copy];
  if (!words || !getPublishedCity(citySlug)) notFound();
  return {
    title: `${words.title} Nashville`,
    description: words.intro,
    alternates: {
      canonical: `/${locale}/city/${citySlug}`,
      languages: {
        en: `/city/${citySlug}`,
        es: `/es/city/${citySlug}`,
        fr: `/fr/city/${citySlug}`,
        it: `/it/city/${citySlug}`,
      },
    },
  };
}

export default async function LocalizedCityPage({ params, searchParams }: { params: Promise<{ locale: string; citySlug: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale, citySlug } = await params;
  const words = copy[locale as keyof typeof copy];
  if (!words || !getPublishedCity(citySlug)) notFound();
  const snapshot = await getPublicCitySnapshot(citySlug);
  if (!snapshot) notFound();
  const queryInput = await searchParams;
  const normalizedParams = new URLSearchParams();
  for (const [key, value] of Object.entries(queryInput ?? {})) if (typeof value === "string" && value) normalizedParams.set(key, value);
  const pageData = directoryPage(snapshot.restaurants, normalizeDirectoryQuery(normalizedParams));
  return (
    <>
      <SiteHeader />
      <main id="main-content" lang={locale} tabIndex={-1}>
        <section className="city-hero localized-city sun-page-hero">
          <div className="page-sun" aria-hidden="true" />
          <p className="eyebrow">{words.eyebrow} / {locale.toUpperCase()}</p>
          <h1>{words.title} <em>{snapshot.city.name}.</em></h1>
          <div className="city-hero-meta"><p>{words.intro}</p><Link href={`/city/${snapshot.city.slug}/map`}>{words.map}</Link></div>
        </section>
        <CityDirectory citySlug={snapshot.city.slug} restaurants={pageData.items} facets={pageData.facets} query={pageData.query} pagination={pageData.pagination} labels={words} />
      </main>
      <SiteFooter />
    </>
  );
}
