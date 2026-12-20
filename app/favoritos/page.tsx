import type { Metadata } from "next";
import Link from "next/link";
import Favoritos from "@/components/Favoritos";

export const metadata: Metadata = { title: "Mis favoritos y pedidos", robots: { index: false, follow: true }, alternates: { canonical: "/favoritos" } };

export default function Page() {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <nav className="crumbs" aria-label="Migas"><Link href="/">Inicio</Link> / <span>Favoritos</span></nav>
          <h1>Mis favoritos</h1>
          <p>Tus productos guardados, pedidos anteriores, listas de compra y lo que viste hace poco. Se guardan en este dispositivo, sin crear cuenta.</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 36 }}><div className="wrap"><Favoritos /></div></section>
    </>
  );
}
