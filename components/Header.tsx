"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";
import { site, waLink } from "@/lib/site";
import { AnnouncementBar } from "./Fx";
import { Ico, SearchBox, useIndice, useLista } from "./Listas";

const links = [
  { href: "/productos", label: "Productos" },
  { href: "/kits", label: "Kits" },
  { href: "/nuestra-fabrica", label: "Fábrica" },
  { href: "/promos", label: "Ofertas" },
  { href: "/carga-rapida", label: "Carga rápida" },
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
              <Ico n="cart" s={18} /> <span className="label">Cotización</span>
              {count > 0 && <span className="badge">{count}</span>}
            </button>
            <button className="burger" aria-label="Menú" aria-expanded={menu} onClick={() => setMenu((v) => !v)}><Ico n={menu ? "x" : "menu"} s={22} /></button>
          </div>
        </div>
        <nav className="nav nav-row" aria-label="Principal">
          <div className="wrap">{links.map((l) => l.href === "/productos"
            ? <MegaMenu key={l.href} activo={path.startsWith("/producto")} />
            : <Link key={l.href} href={l.href} className={path === l.href ? "on" : ""}>{l.label}</Link>)}</div>
        </nav>
        {buscar && <div className="m-search"><div className="wrap"><SearchBox autoFocus onClose={() => setBuscar(false)} /></div></div>}
        <nav className={`mobile-nav ${menu ? "open" : ""}`} aria-label="Menú móvil">
          {links.map((l) => <Link key={l.href} href={l.href} onClick={() => setMenu(false)}>{l.label}</Link>)}
          <Link href="/favoritos" onClick={() => setMenu(false)}><Ico n="heart" s={18} /> Favoritos{favs ? ` (${favs})` : ""}</Link>
          <a href={waLink("Hola! Quiero hacer una consulta.")} target="_blank" rel="noopener"><Ico n="msg" s={18} /> WhatsApp</a>
        </nav>
      </header>
    </>
  );
}

const RUBROS: [string, string][] = [
  ["/insumos-de-limpieza-para-hospitales", "Hospitales y clínicas"], ["/insumos-de-limpieza-para-gastronomia", "Gastronomía"],
  ["/proveedor-de-limpieza-para-consorcios", "Consorcios"], ["/productos-de-limpieza-industrial", "Industrias"],
  ["/insumos-de-limpieza-para-empresas", "Oficinas y empresas"], ["/insumos-de-limpieza-para-hoteles", "Hoteles"],
  ["/insumos-de-limpieza-para-escuelas", "Escuelas"], ["/insumos-de-limpieza-para-organismos-publicos", "Organismos públicos"],
];

/** Megamenú de productos (escritorio): categorías, rubros y accesos rápidos. */
function MegaMenu({ activo }: { activo: boolean }) {
  const [open, setOpen] = useState(false);
  const ix = useIndice(open);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="mega" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <Link href="/productos" className={activo ? "on" : ""} aria-haspopup="true" aria-expanded={open} onFocus={() => setOpen(true)}>Productos ▾</Link>
      {open && (
        <div className="mega-pop" role="menu">
          <div>
            <h5>Categorías</h5>
            <div className="mega-cats">
              {(ix?.categorias ?? []).map((c) => (
                <Link key={c.slug} href={`/productos/${c.slug}`} role="menuitem">
                  <span>{c.icono}</span>{c.nombre}<small>{ix?.items.filter((p) => p.categoria === c.slug).length}</small>
                </Link>
              ))}
              {!ix && <span className="mega-load">Cargando…</span>}
            </div>
          </div>
          <div>
            <h5>Por rubro</h5>
            <ul>{RUBROS.map(([h, t]) => <li key={h}><Link href={h} role="menuitem">{t}</Link></li>)}</ul>
          </div>
          <div className="mega-side">
            <Link href="/productos" className="mega-all">Ver todo el catálogo →</Link>
            <Link href="/promos"><Ico n="flame" s={16} /> Ofertas del mes</Link>
            <Link href="/kits"><Ico n="gift" s={16} /> Kits por rubro</Link>
            <Link href="/carga-rapida"><Ico n="bolt" s={16} /> Carga rápida</Link>
            <Link href="/compras-mayoristas"><Ico n="truck" s={16} /> Compras mayoristas</Link>
          </div>
        </div>
      )}
    </div>
  );
}
