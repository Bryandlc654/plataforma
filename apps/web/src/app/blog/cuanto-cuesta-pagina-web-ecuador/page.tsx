import Link from "next/link";
import { Article, DataTable, Source, postMetadata } from "@/components/landing/article";
import { REGISTER_SHOP, type FaqItem } from "@/components/landing/site";
import { POSTS } from "@/lib/blog";

// Precios de terceros consultados el 17/12/2026. Revisarlos cada trimestre y actualizar `updated` en lib/blog.ts.
export const metadata = postMetadata(POSTS.precio);

const FAQ: FaqItem[] = [
  {
    q: "¿Cuánto cuesta una página web básica en Ecuador?",
    a: "Entre los proveedores que revisamos, una página sencilla hecha por encargo va de $150 a $500. Con una plataforma la armas tú y pagas una mensualidad.",
  },
  {
    q: "¿Cuánto cuesta una tienda online en Ecuador?",
    a: "Los precios publicados que revisamos empiezan entre $500 y $2,000 por una tienda hecha por encargo. En Klibix, el plan con tienda cuesta $29.99 al mes.",
  },
  {
    q: "¿Qué se paga cada año?",
    a: "El dominio y el hosting, o la mensualidad si usas una plataforma. Si alguien mantiene la web por ti, también el mantenimiento.",
  },
  {
    q: "¿Los precios incluyen IVA?",
    a: "Depende del proveedor. Algunos publican el precio más IVA y otros no lo aclaran. Pide siempre el total con impuestos por escrito.",
  },
];

export default function Page() {
  return (
    <Article
      post={POSTS.precio}
      faq={FAQ}
      lead={
        <p>
          Una página web sencilla hecha por encargo cuesta en Ecuador <strong>entre $150 y $500</strong>, y una tienda online parte de{" "}
          <strong>$500 a $2,000</strong>, según los precios que publican tres proveedores del país. Si la haces tú en una plataforma,
          pagas una mensualidad en lugar de un proyecto.
        </p>
      }
      cta={{
        title: "Haz la prueba antes de pagar",
        text: "Arma tu página con una plantilla y mira cómo queda. 3 días gratis, sin tarjeta.",
        href: REGISTER_SHOP,
        label: "Crear mi página",
      }}
    >
      <h2>Precios publicados por proveedores en Ecuador</h2>
      <p>Revisamos estas páginas el 17 de diciembre de 2026. El total final depende de lo que pidas.</p>
      <DataTable
        caption="Precios publicados de páginas web y tiendas online en Ecuador"
        head={["Proveedor", "Página sencilla", "Tienda online", "Qué aclara"]}
        rows={[
          [
            <Source key="a" href="https://www.pabloronquillo.com/servicios-diseno-web-ecuador/">Pablo Ronquillo</Source>,
            "$150",
            "Desde $500, hasta 50 productos",
            "Dominio y hosting aparte",
          ],
          [
            <Source key="b" href="https://paginaswebquito.com/">Páginas Web Quito</Source>,
            "$397 + IVA",
            "$647 + IVA",
            "Primer año de hosting y dominio incluido; luego $147 + IVA al año",
          ],
          [
            <Source key="c" href="https://www.nmtechstudio.com/servicios">NM Tech Studio</Source>,
            "Desde $500",
            "Desde $2,000",
            "Hosting y dominio incluidos; la renovación se cotiza aparte",
          ],
          ["Klibix (plataforma)", "$29.99 al mes", "Incluida en el mismo plan", "La armas tú con una plantilla; el dominio se paga aparte"],
        ]}
      />

      <h2>Qué estás pagando</h2>
      <ul>
        <li>
          <strong>Dominio.</strong> Es tu dirección. Un .ec o .com.ec ronda los $55 al año, según{" "}
          <Source href="https://www.neolo.com/blog/precio-pagina-web-ecuador.php">Neolo</Source>.
        </li>
        <li>
          <strong>Hosting.</strong> Es el espacio donde vive la web. La misma fuente lo sitúa entre $5 y $35 al mes según el nivel.
        </li>
        <li>
          <strong>Diseño y montaje.</strong> Es la parte que más varía: depende de cuántas páginas, textos y funciones necesitas.
        </li>
        <li>
          <strong>Mantenimiento.</strong> Cambios de precios, fotos y textos. Pregunta si puedes hacerlos tú o si te cobran cada uno.
        </li>
      </ul>

      <h2>Lo que cuesta una tienda en tres años</h2>
      <p>Comparar solo el primer pago engaña. Este ejemplo suma el IVA del 15% donde el proveedor lo cobra aparte:</p>
      <DataTable
        caption="Costo de una tienda online en tres años"
        head={["Opción", "Primer año", "Cada año siguiente", "Total a 3 años"]}
        rows={[
          ["Páginas Web Quito ($647 + IVA)", "$744.05", "$169.05", "$1,082.15"],
          ["Klibix Pro ($29.99 al mes)", "$359.88", "$359.88", "$1,079.64, más el dominio"],
        ]}
      />
      <p>
        El total es parecido. La diferencia está en otra parte: con el proveedor pagas más al inicio y alguien la hace por ti; con la
        plataforma repartes el pago y la cambias tú cuando quieras. Para una web informativa que casi no cambia, un proyecto por
        encargo puede salirte más barato a largo plazo.
      </p>

      <h2>Cuál te conviene</h2>
      <ul>
        <li>
          <strong>Agencia o freelancer:</strong> si necesitas funciones a medida o no quieres ocuparte de nada. Puedes{" "}
          <Link href="/job/freelancers">buscar freelancers en Ecuador</Link>.
        </li>
        <li>
          <strong>Hosting con WordPress:</strong> si ya sabes usarlo o quieres aprender, y aceptas encargarte de actualizaciones y copias.
        </li>
        <li>
          <strong>Plataforma:</strong> si quieres publicar pronto, cambiar precios y productos tú mismo y cobrar en línea. Así funcionan
          las <Link href="/paginas-web">páginas web de Klibix</Link>.
        </li>
      </ul>

      <h2>Qué preguntar antes de contratar</h2>
      <ol>
        <li>¿El precio incluye IVA, dominio y hosting? ¿Cuánto pago el segundo año?</li>
        <li>¿El dominio queda registrado a mi nombre?</li>
        <li>¿Puedo cambiar textos, fotos y precios sin pagar?</li>
        <li>¿Cuántos productos o páginas incluye?</li>
        <li>Si dejo el servicio, ¿qué me llevo?</li>
      </ol>
    </Article>
  );
}
