/** Unidad de venta: nombre en singular/plural para mostrar en ficha, carrito y WhatsApp. */
const U: Record<string, [string, string]> = {
  unidad: ["unidad", "unidades"], paquete: ["paquete", "paquetes"], caja: ["caja", "cajas"], bulto: ["bulto", "bultos"],
  bidon: ["bidón", "bidones"], botella: ["envase", "envases"], rollo: ["rollo", "rollos"], pack: ["pack", "packs"],
};
export const UNIDADES_VENTA = Object.keys(U);
export function unidadTxt(u: string | null | undefined, n = 1) {
  const par = U[u ?? ""] ?? U.unidad;
  return n === 1 ? par[0] : par[1];
}
