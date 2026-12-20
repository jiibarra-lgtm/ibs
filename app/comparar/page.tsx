import type { Metadata } from "next";
import Link from "next/link";
import Comparador from "@/components/Comparador";

export const metadata: Metadata = { title: "Comparar productos", robots: { index: false, follow: true }, alternates: { canonical: "/comparar" } };

export default function Page() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <nav className="crumbs" aria-label="Migas"><Link href="/">Inicio</Link> / <span>Comparar</span></nav>
          <h1>Comparar productos</h1>
          <p>Hasta 4 productos lado a lado, con los datos que figuran en cada ficha.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 36 }}><div className="wrap"><Comparador /></div></section>
    </>
  );
}
