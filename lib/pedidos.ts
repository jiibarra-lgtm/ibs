/** Pedidos: se crean y se leen con funciones de la base que validan todo del lado del servidor. */
import { SB_KEY, SB_URL } from "@/lib/supabase";

export type PedidoItem = { slug: string; nombre: string; sku: string | null; cantidad: number; disponibilidad: string; precio_unit: number | null };
export type Pedido = {
  numero: string; token: string; estado: string; pago_estado: string; pago_medio: string;
  cliente: { nombre: string; empresa?: string | null; tipo?: string | null; email: string; telefono: string; cuit?: string | null; condicion_iva?: string; factura?: string };
  entrega: { zona: string; direccion: string; localidad?: string; provincia?: string; cp?: string; horario?: string };
  items: PedidoItem[]; cupon: string | null; programado: string | null; observaciones: string | null;
  subtotal: number | null; descuento: number | null; envio: number | null; total: number | null; precios_confirmados: boolean;
  created_at: string;
};

export const ZONAS_ENTREGA = {
  caba: { label: "Ciudad de Buenos Aires", detalle: "Reparto propio en 24–48 hs hábiles." },
  gba: { label: "Gran Buenos Aires", detalle: "Reparto propio en 24–48 hs hábiles." },
  provincia: { label: "Provincia de Buenos Aires (otras localidades)", detalle: "Te confirmamos si llegamos con reparto propio y el plazo." },
  otra: { label: "Otra provincia", detalle: "Envío por transporte a convenir; te pasamos el costo antes de confirmar." },
} as const;

export const MEDIOS_PAGO = {
  transferencia: { label: "Transferencia bancaria", detalle: "Te pasamos los datos de la cuenta al confirmar el pedido." },
  efectivo: { label: "Efectivo", detalle: "Contra entrega." },
  cheque: { label: "Cheque", detalle: "Para clientes con cuenta habilitada." },
  cuenta_corriente: { label: "Cuenta corriente", detalle: "Para clientes con cuenta corriente aprobada (30, 60 o 90 días)." },
} as const;

export const ESTADOS_PEDIDO: Record<string, string> = { nuevo: "Recibido", confirmado: "Confirmado", preparando: "En preparación", en_camino: "En camino", entregado: "Entregado", cancelado: "Cancelado" };

async function rpc<T>(fn: string, body: unknown): Promise<T> {
  const r = await fetch(`${SB_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j as { message?: string } | null)?.message || "No se pudo completar la operación. Probá de nuevo.");
  return j as T;
}
export const crearPedido = (p: unknown) => rpc<{ numero: string; token: string; repetido: boolean }>("crear_pedido", { p });
export const verPedido = (token: string) => rpc<Pedido | null>("ver_pedido", { p_token: token });
