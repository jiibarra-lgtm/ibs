import Link from "next/link";
import { site, waLink } from "@/lib/site";

export type InfoSeccion = { h2: string; p?: string[]; items?: string[]; links?: { href: string; label: string }[] };

/** Página informativa (pagos, envíos, legales) con estilo unificado. */
export default function InfoPage({ titulo, bajada, crumb, secciones, revision }: { titulo: string; bajada: string; crumb: string; secciones: InfoSeccion[]; revision?: string }) {
  return (
    <>
      <section className="page-head">
        <div className="wrap">
          <nav className="crumbs" aria-label="Migas"><Link href="/">Inicio</Link> / <span>{crumb}</span></nav>
          <h1>{titulo}</h1>
          <p>{bajada}</p>
        </div>
      </section>
      <section className="section" style={{ paddingTop: 36 }}>
        <div className="wrap info">
          {secciones.map((s) => (
            <section key={s.h2} className="info-sec">
              <h2>{s.h2}</h2>
              {s.p?.map((t) => <p key={t.slice(0, 30)}>{t}</p>)}
              {s.items && <ul className="checks">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>}
              {s.links && <p className="info-links">{s.links.map((l) => <Link key={l.href} href={l.href}>{l.label} →</Link>)}</p>}
            </section>
          ))}
          <aside className="info-cta">
            <b>¿Te quedó alguna duda?</b>
            <p>Escribinos por WhatsApp de {site.hours.toLowerCase()}.</p>
            <a className="btn btn-wa btn-sm" href={waLink("Hola! Tengo una consulta.")} target="_blank" rel="noopener">💬 Consultar</a>
          </aside>
          {revision && <p className="note">Última actualización: {revision}.</p>}
        </div>
      </section>
    </>
  );
}
