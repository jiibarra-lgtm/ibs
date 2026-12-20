"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";
import { site, waLink } from "@/lib/site";
import { AnnouncementBar } from "./Fx";
import { Ico, SearchBox, useLista } from "./Listas";

const links = [
  { href: "/productos", label: "Productos" },
  { href: "/kits", label: "Kits" },
  { href: "/nuestra-fabrica", label: "Fábrica" },
  { href: "/promos", label: "Ofertas" },
  { href: "/carga-rapida", label: "⚡ Carga rápida" },
  { href: "/guias", label: "Guías" },
  { href: "/#contacto", label: "Contacto" },
];

export default function Header() {
  const { count, setOpen } = useCart();
  const [menu, setMenu] = useState(false);
  const [buscar, setBuscar] = useState(false);
  const favs = useLista("favoritos").lista.length;
  const path = usePathname();
  useEffect(() => { setMenu(false); setBuscar(false); }, [path]);

  return (
    <>
      <AnnouncementBar />
      <header className="header">
        <div className="wrap">
          <Link href="/" className="logo" aria-label={`${site.name} — inicio`}>
            <img src="/img/marca/isotipo.webp" alt="" width={36} height={44} />
            <span className="logo-txt"><b>IBARRA</b><span>INSUMOS</span><small>Fabricantes y distribuidores</small></span>
          </Link>
          <div className="h-search"><SearchBox /></div>
          <div className="h-actions">
            <button className="h-ic h-ic--search" onClick={() => setBuscar((v) => !v)} aria-label="Buscar productos" aria-expanded={buscar}><Ico n="search" s={20} /></button>
            <Link className="h-ic" href="/favoritos" aria-label={`Favoritos${favs ? `, ${favs}` : ""}`} title="Favoritos">
              <Ico n="heart" s={20} />{favs > 0 && <span className="h-count">{favs}</span>}
            </Link>
            <button className="btn btn-primary btn-sm cart-btn" onClick={() => setOpen(true)} aria-label={`Cotización, ${count} productos`}>
              🛒 <span className="label">Cotización</span>
              {count > 0 && <span className="badge">{count}</span>}
            </button>
            <button className="burger" aria-label="Menú" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>{menu ? "✕" : "☰"}</button>
          </div>
        </div>
        <nav className="nav nav-row" aria-label="Principal">
          <div className="wrap">{links.map((l) => <Link key={l.href} href={l.href} className={path === l.href ? "on" : ""}>{l.label}</Link>)}</div>
        </nav>
        {buscar && <div className="m-search"><div className="wrap"><SearchBox autoFocus onClose={() => setBuscar(false)} /></div></div>}
        <nav className={`mobile-nav ${menu ? "open" : ""}`} aria-label="Menú móvil">
          {links.map((l) => <Link key={l.href} href={l.href} onClick={() => setMenu(false)}>{l.label}</Link>)}
          <Link href="/favoritos" onClick={() => setMenu(false)}>♡ Favoritos{favs ? ` (${favs})` : ""}</Link>
          <a href={waLink("Hola! Quiero hacer una consulta.")} target="_blank" rel="noopener">💬 WhatsApp</a>
        </nav>
      </header>
    </>
  );
}
