// Página pilar SEO. Contenido en lib/seo/landings.ts
import SeoLanding, { landingMetadata } from "@/components/seo/SeoLanding";

export const metadata = landingMetadata("insumos-de-limpieza-para-organismos-publicos");
export default function Page() { return <SeoLanding slug="insumos-de-limpieza-para-organismos-publicos" />; }
