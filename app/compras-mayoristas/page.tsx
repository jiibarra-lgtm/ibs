import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";
import { escalas } from "@/lib/promos";

export const metadata: Metadata = { title: "Compras mayoristas e institucionales", description: "Descuentos por cantidad, kits por rubro, cuenta corriente, pedidos programados y dispensers en comodato para empresas e instituciones.", alternates: { canonical: "/compras-mayoristas" } };

export default function Page() {
  return <InfoPage crumb="Compras mayoristas" titulo="Compras mayoristas e institucionales" bajada="Fabricantes y distribuidores desde 1985: precio directo y condiciones para empresas, instituciones y revendedores." revision="diciembre de 2026" secciones={[
    { h2: "Descuentos por cantidad", items: escalas.filter((e) => e.off > 0).map((e) => `${e.off}% de descuento desde ${e.min} unidades del mismo producto.`), p: ["Se aplican solos al armar tu pedido o cotización."] },
    { h2: "Herramientas para comprar más rápido", items: ["Carga rápida: pegá tu lista y la convertimos en pedido.", "Pedido programado: recibí lo mismo cada 15 días, cada mes o cada 2 meses.", "Listas guardadas y “volver a pedir” desde Mis favoritos.", "Kits por rubro con descuento."], links: [{ href: "/carga-rapida", label: "Carga rápida" }, { href: "/pedido-programado", label: "Pedido programado" }, { href: "/kits", label: "Kits por rubro" }] },
    { h2: "Cuenta corriente", p: ["Para clientes con consumo regular evaluamos cuenta corriente con plazos de 30, 60 o 90 días. Consultanos por WhatsApp con los datos de tu empresa."] },
    { h2: "Dispensers en comodato", p: ["Instalamos dispensers de toallas, papel, jabón y alcohol en gel sin costo, comprando los insumos compatibles."], links: [{ href: "/dispensers-en-comodato", label: "Cómo funciona el comodato" }] },
    { h2: "Instituciones y organismos", p: ["Abastecemos hospitales, escuelas, consorcios, empresas y organismos públicos."], links: [{ href: "/insumos-de-limpieza-para-organismos-publicos", label: "Organismos públicos" }, { href: "/insumos-de-limpieza-para-hospitales", label: "Hospitales y clínicas" }] },
  ]} />;
}
