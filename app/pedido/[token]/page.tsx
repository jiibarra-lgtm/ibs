import type { Metadata } from "next";
import PedidoVista from "@/components/PedidoVista";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <section className="section" style={{ paddingTop: 30 }}><div className="wrap"><PedidoVista token={token} /></div></section>;
}
