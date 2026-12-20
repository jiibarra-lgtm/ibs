import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";

export const metadata: Metadata = { title: "Formas de pago y financiación", description: "Pagá por transferencia, efectivo o cheque. Cuenta corriente a 30, 60 y 90 días para clientes aprobados. Factura A y B.", alternates: { canonical: "/formas-de-pago" } };

export default function Page() {
  return <InfoPage crumb="Formas de pago" titulo="Formas de pago y financiación" bajada="No pagás nada al hacer el pedido: primero te confirmamos precio, stock y fecha de entrega." revision="diciembre de 2026" secciones={[
    { h2: "Medios de pago", items: ["Transferencia bancaria: te pasamos los datos de la cuenta al confirmar el pedido.", "Efectivo: contra entrega.", "Cheque: para clientes con cuenta habilitada.", "Cuenta corriente: para clientes aprobados, con plazos de 30, 60 o 90 días.", "Tarjetas y Mercado Pago: próximamente."] },
    { h2: "Facturación", p: ["Emitimos factura A y B. Para factura A necesitamos el CUIT y la condición frente al IVA, que podés cargar al finalizar el pedido."] },
    { h2: "Descuentos", p: ["Los descuentos por cantidad y los cupones vigentes se aplican sobre el precio de lista. No se acumulan dos descuentos por cantidad sobre el mismo producto: se aplica el mayor."], links: [{ href: "/compras-mayoristas", label: "Ver condiciones mayoristas" }] },
    { h2: "Compras públicas", p: ["Para organismos públicos trabajamos con orden de compra según el proceso (BAC, Convenios Marco o COMPR.AR)."], links: [{ href: "/insumos-de-limpieza-para-organismos-publicos", label: "Proveedor para organismos públicos" }] },
  ]} />;
}
