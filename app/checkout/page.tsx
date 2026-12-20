import type { Metadata } from "next";
import Link from "next/link";
import Checkout from "@/components/Checkout";

export const metadata: Metadata = { title: "Finalizar pedido", robots: { index: false, follow: false }, alternates: { canonical: "/checkout" } };

export default function Page() {
  return (
    <>
      <section className="page-head page-head--sm">
        <div className="wrap">
          <nav className="crumbs" aria-label="Migas"><Link href="/">Inicio</Link> / <span>Finalizar pedido</span></nav>
          <h1>Finalizar pedido</h1>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 30 }}><div className="wrap"><Checkout /></div></section>
    </>
  );
}
