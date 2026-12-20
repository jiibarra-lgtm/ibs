import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";
import { envioGratis } from "@/lib/promos";

export const metadata: Metadata = { title: "Envíos y entregas", description: "Reparto propio en CABA y GBA en 24–48 hs hábiles. Envío gratis desde el mínimo vigente en pedidos elegibles. Otras zonas a convenir.", alternates: { canonical: "/envios-y-entregas" } };

export default function Page() {
  const min = envioGratis.minimo.toLocaleString("es-AR");
  return <InfoPage crumb="Envíos y entregas" titulo="Envíos y entregas" bajada="Entregamos con nuestras propias camionetas desde la planta de Parque Avellaneda." revision="diciembre de 2026" secciones={[
    { h2: "Zonas y plazos", items: ["Ciudad de Buenos Aires: reparto propio en 24 a 48 horas hábiles.", "Gran Buenos Aires: reparto propio en 24 a 48 horas hábiles.", "Otras localidades de la Provincia de Buenos Aires: te confirmamos si llegamos con reparto propio y el plazo.", "Otras provincias: envío por transporte, con costo a convenir antes de confirmar."], links: [{ href: "/zonas", label: "Ver los 48 barrios de CABA donde entregamos" }] },
    { h2: "Envío gratis", p: [envioGratis.activo ? `El envío es gratis en compras desde $${min} en CABA y GBA para pedidos elegibles. Productos voluminosos (por ejemplo, carros o contenedores) o pedidos especiales pueden tener un costo de envío, que te informamos antes de confirmar.` : "El costo del envío te lo informamos antes de confirmar el pedido."] },
    { h2: "Cotización de envío con Andreani", p: ["Para destinos fuera de nuestra zona de reparto podés cotizar el envío con Andreani al finalizar el pedido, ingresando el código postal."] },
    { h2: "Al recibir", items: ["Revisá la mercadería al momento de la entrega y avisanos ante cualquier faltante o daño.", "Indicá en el pedido el horario y la persona que recibe para evitar demoras."], links: [{ href: "/garantia-y-devoluciones", label: "Garantía, cambios y devoluciones" }] },
  ]} />;
}
