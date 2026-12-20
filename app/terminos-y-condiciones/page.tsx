import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Términos y condiciones", description: "Condiciones de uso del sitio y de los pedidos realizados en ibarrainsumos.com.ar.", alternates: { canonical: "/terminos-y-condiciones" } };

// Texto base: revisarlo con un abogado antes de considerarlo definitivo.
export default function Page() {
  return <InfoPage crumb="Términos y condiciones" titulo="Términos y condiciones" bajada={`Condiciones para usar este sitio y hacer pedidos a ${site.name}.`} revision="diciembre de 2026" secciones={[
    { h2: "Datos de la empresa", items: [`Razón social / titular: ${site.name}`, `CUIT: ${site.cuit}`, `Domicilio: ${site.address.locality}, Ciudad Autónoma de Buenos Aires`, `Contacto: ${site.phoneDisplay} · ${site.email}`] },
    { h2: "Pedidos y cotizaciones", p: ["Los pedidos y cotizaciones enviados desde el sitio son solicitudes: quedan confirmados cuando te comunicamos precio final, disponibilidad y fecha de entrega, y vos los aceptás. Hasta ese momento no se realiza ningún cobro."] },
    { h2: "Precios", p: ["Los precios publicados están expresados en pesos argentinos. Si un producto figura como “Consultar precio” o “A confirmar”, el valor se informa al confirmar el pedido. Ante un error evidente de precio o de stock, te avisamos antes de entregar y podés cancelar sin costo."] },
    { h2: "Entregas", p: ["Las condiciones de entrega están detalladas en la página de envíos. Los plazos son estimados y pueden variar por causas ajenas (clima, tránsito, feriados)."] },
    { h2: "Cambios, devoluciones y arrepentimiento", p: ["Podés ejercer el derecho de arrepentimiento dentro de los 10 días corridos de recibido el producto, según la normativa de defensa del consumidor. Las condiciones de cambios y garantía están en su página."] },
    { h2: "Datos personales", p: ["Usamos tus datos solo para gestionar tus pedidos y comunicarnos con vos. Más información en la política de privacidad."] },
  ].map((s) => ({ ...s, links: s.h2.startsWith("Entregas") ? [{ href: "/envios-y-entregas", label: "Envíos y entregas" }] : s.h2.startsWith("Cambios") ? [{ href: "/garantia-y-devoluciones", label: "Garantía y devoluciones" }] : s.h2.startsWith("Datos personales") ? [{ href: "/privacidad", label: "Política de privacidad" }] : undefined }))} />;
}
