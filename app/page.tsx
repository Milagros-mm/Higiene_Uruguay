import { Header } from "@/frontend/components/layout/Header";
import { HeroBanner } from "@/frontend/components/home/HeroBanner";
import { BenefitsStrip } from "@/frontend/components/home/BenefitsStrip";
import { CategoryGrid } from "@/frontend/components/home/CategoryGrid";
import { FeaturedProducts } from "@/frontend/components/home/FeaturedProducts";
import { WholesaleBannerSection } from "@/frontend/components/home/WholesaleBannerSection";
import { BrandGrid } from "@/frontend/components/home/BrandGrid";
import { StoreInfoSection } from "@/frontend/components/home/StoreInfoSection";
import { Footer } from "@/frontend/components/layout/Footer";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { getPublicHomeData, type PublicHomeData } from "@/backend/services/publicHomeService";
import { DATA_SOURCE } from "@/frontend/services/storeData";

export const dynamic = "force-dynamic";

interface StoredHomeShape {
  heroTitulo?: string;
  heroTexto?: string;
  heroFotoUrl?: string;
  heroFotos?: string[];
  nuestraTiendaTexto?: string;
  nuestraTiendaFotoUrl?: string;
}

async function loadHomeDataSafe(): Promise<PublicHomeData | null> {
  if (DATA_SOURCE !== "api") return null;
  try {
    return await getPublicHomeData();
  } catch (error) {
    console.error("Error loading public home data:", error);
    return null;
  }
}

export default async function Home() {
  const homeData = await loadHomeDataSafe();
  const cfg = homeData?.storeConfig;
  const homeCfg = (cfg?.home ?? undefined) as StoredHomeShape | undefined;

  const initialHeroImages =
    homeCfg?.heroFotos && homeCfg.heroFotos.length > 0
      ? homeCfg.heroFotos
      : homeCfg?.heroFotoUrl
        ? [homeCfg.heroFotoUrl]
        : undefined;

  const deliveryEnabled =
    typeof cfg?.envioDomicilioHabilitado === "boolean" ? cfg.envioDomicilioHabilitado : undefined;
  const transferDiscountPercent =
    typeof cfg?.descuentoTransferenciaPorcentaje === "number"
      ? cfg.descuentoTransferenciaPorcentaje
      : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main className="flex-grow">
        <HeroBanner
          initialTitle={homeCfg?.heroTitulo}
          initialSubtitle={homeCfg?.heroTexto}
          initialImages={initialHeroImages}
          initialStoreName={typeof cfg?.nombre === "string" ? cfg.nombre : undefined}
        />
        <BenefitsStrip
          initialDeliveryEnabled={deliveryEnabled}
          initialTransferDiscountPercent={transferDiscountPercent}
        />
        <CategoryGrid initialCategories={homeData?.categories} />
        <FeaturedProducts products={homeData?.featuredProducts ?? []} />
        <WholesaleBannerSection />
        <BrandGrid initialBrands={homeData?.brands} />
        <StoreInfoSection
          initialConfig={
            cfg
              ? {
                  nombre: typeof cfg.nombre === "string" ? cfg.nombre : undefined,
                  direccion: typeof cfg.direccion === "string" ? cfg.direccion : undefined,
                  horarios: typeof cfg.horarios === "string" ? cfg.horarios : undefined,
                  mostrarTelefonoPublico: Boolean(cfg.mostrarTelefonoPublico),
                  telefono: typeof cfg.telefono === "string" ? cfg.telefono : undefined,
                  mapsUrl: typeof cfg.mapsUrl === "string" ? cfg.mapsUrl : undefined,
                  nuestraTiendaFotoUrl: homeCfg?.nuestraTiendaFotoUrl,
                  nuestraTiendaTexto: homeCfg?.nuestraTiendaTexto,
                }
              : undefined
          }
        />
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
