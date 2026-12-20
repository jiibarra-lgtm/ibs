import type { Metadata } from "next";
import InfoPage from "@/components/InfoPage";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Defensa de las y los consumidores", description: "Información y canales oficiales para reclamos de consumidores.", alternates: { canonical: "/defensa-del-consumidor" } };

export default function Page() {
  return <InfoPage crumb="Defensa del consumidor" titulo="Defensa de las y los consumidores" bajada="Si tuviste un problema con una compra, primero escribinos: lo resolvemos directamente." secciones={[
    { h2: "Contacto directo", items: [`WhatsApp y teléfono: ${site.phoneDisplay}`, `Email: ${site.email}`, `Horario: ${site.hours}`] },
    { h2: "Reclamos ante organismos oficiales", p: ["Para reclamos de consumo podés ingresar en la Ventanilla Única Federal de Defensa del Consumidor: argentina.gob.ar/produccion/defensadelconsumidor/formulario."] },
    { h2: "Botón de arrepentimiento", p: ["Podés revocar la aceptación de una compra dentro de los 10 días corridos desde la entrega."], links: [{ href: "/garantia-y-devoluciones", label: "Ir al botón de arrepentimiento" }] },
  ]} />;
}
