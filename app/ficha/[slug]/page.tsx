import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCategorias, getProducto, getProductos } from "@/lib/catalog";
import { atrValor, atributos, ATR_LABEL, type Atributos } from "@/lib/buscar";
import { site } from "@/lib/site";
import { absUrl } from "@/lib/site";
import { escalas } from "@/lib/promos";
import Imprimir from "@/components/Imprimir";

export const revalidate = 300;
export const metadata: Metadata = { title: "Ficha técnica", robots: { index: false, follow: true } };

export default async function Ficha({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await getProducto(slug);
  if (!p) notFound();
  const [cats, todos] = await Promise.all([getCategorias(), getProductos()]);
  const cat = cats.find((c) => c.slug === p.categoria);
  const a = atributos(p);
  const filas: [string, string][] = [
    ["Categoría", `${cat?.nombre ?? p.categoria}${p.subcategoria ? ` · ${p.subcategoria}` : ""}`],
    ...(p.sku ? [["Código", p.sku] as [string, string]] : []),
    ...(p.marca ? [["Marca", p.marca] as [string, string]] : []),
    ...(p.presentacion ? [["Presentación", p.presentacion] as [string, string]] : []),
    ...(Object.keys(ATR_LABEL) as (keyof Atributos)[]).filter((k) => a[k] !== undefined).map((k) => [ATR_LABEL[k], atrValor(k, a[k])] as [string, string]),
    ...(p.unidadesPorCaja ? [["Unidades por caja", String(p.unidadesPorCaja)] as [string, string]] : []),
    ...(p.unidadesPorBulto ? [["Unidades por bulto", String(p.unidadesPorBulto)] as [string, string]] : []),
    ...(p.pesoKg ? [["Peso por unidad", `${String(p.pesoKg).replace(".", ",")} kg`] as [string, string]] : []),
    ...(p.dimensiones ? [["Medidas del bulto", p.dimensiones] as [string, string]] : []),
    ["Origen", p.fabricacionPropia ? "Fabricación propia" : "Distribución"],
  ];
  const comp = (p.compatibles ?? []).map((s) => todos.find((t) => t.slug === s)?.nombre).filter(Boolean);
  return (
    <section className="section" style={{ paddingTop: 30 }}>
      <div className="wrap" style={{ maxWidth: 860 }}>
        <Imprimir producto={p.nombre} />
        <article className="pv-doc ficha">
          <header className="pv-doc-h">
            <div className="pv-brand"><img src="/img/marca/isotipo.webp" alt="" width={40} height={48} /><div><b>{site.name}</b><small>Fabricantes y distribuidores · {site.address.locality}, CABA</small><small>{site.phoneDisplay} · {site.email}{site.cuit ? ` · CUIT ${site.cuit}` : ""}</small></div></div>
            <div className="pv-num"><small>Ficha técnica</small><b>{p.nombre}</b><small>{new Date().toLocaleDateString("es-AR")}</small></div>
          </header>
          <div className="ficha-top">
            <img src={absUrl(p.imagenes[0])} alt={p.nombre} />
            <div>
              <p className="ficha-desc">{p.descripcion}</p>
              <table className="pv-table"><tbody>{filas.map(([k, v]) => <tr key={k}><th scope="row" style={{ width: 190 }}>{k}</th><td>{v}</td></tr>)}</tbody></table>
            </div>
          </div>
          {p.detalle && <section><h3>Descripción</h3><p>{p.detalle}</p></section>}
          {p.usos?.length ? <section><h3>Usos recomendados</h3><ul>{p.usos.map((u) => <li key={u}>{u}</li>)}</ul></section> : null}
          {comp.length > 0 && <section><h3>Productos compatibles</h3><ul>{comp.map((c) => <li key={c}>{c}</li>)}</ul></section>}
          <section><h3>Descuentos por cantidad</h3><p>{escalas.filter((e) => e.off > 0).map((e) => `−${e.off}% desde ${e.min} unidades`).join(" · ")}</p></section>
          <footer className="pv-foot">Datos según la información publicada del producto. Ante cualquier duda técnica o de seguridad, respetá el rótulo del envase. {site.url.replace("https://", "")}/producto/{p.slug}</footer>
        </article>
      </div>
    </section>
  );
}
