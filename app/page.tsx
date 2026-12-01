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

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Encabezado unificado */}
      <Header />

      {/* Cuerpo Principal en el orden definido */}
      <main className="flex-grow">
        <HeroBanner />
        <BenefitsStrip />
        <CategoryGrid />
        <FeaturedProducts />
        <WholesaleBannerSection />
        <BrandGrid />
        <StoreInfoSection />
      </main>

      {/* Pie de página y botón flotante de WhatsApp */}
      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
