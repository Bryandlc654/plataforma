import Link from "next/link";
import { Article, DataTable, Source, postMetadata } from "@/components/landing/article";
import { REGISTER_SHOP, type FaqItem } from "@/components/landing/site";
import { POSTS } from "@/lib/blog";

// Comisión de Payphone tomada de payphone.app el 17/12/2026. Revisarla cada trimestre.
export const metadata = postMetadata(POSTS.pagos);

const FAQ: FaqItem[] = [
  {
    q: "¿Cuánto cobra Payphone de comisión?",
    a: "Payphone publica una tarifa del 5% más IVA sobre esa comisión por cada cobro con tarjeta, sin mensualidad. Con IVA del 15%, son $5.75 por cada $100.",
  },
  {
    q: "¿Shopify Payments funciona en Ecuador?",
    a: "No. Ecuador no está en la lista de países de Shopify Payments, así que una tienda Shopify necesita un proveedor de pagos externo.",
  },
  {
    q: "¿Puedo cobrar en línea sin página web?",
    a: "Sí, con un enlace de pago que envías por WhatsApp. Una tienda te ahorra crear cada cobro a mano y deja el pedido registrado.",
  },
  {
    q: "¿Klibix cobra comisión por venta?",
    a: "No. Pagas la mensualidad de Klibix y, aparte, la comisión de la pasarela que elijas.",
  },
];

export default function Page() {
  return (
    <Article
      post={POSTS.pagos}
      faq={FAQ}
      lead={
        <p>
          Para empezar a cobrar con tarjeta en Ecuador, <strong>Payphone</strong> es una opción sencilla: no tiene mensualidad y cobra{" "}
          <strong>5% más IVA</strong> por cobro. Con mucho volumen conviene pedir cotización a Datafast o Kushki, y para clientes del
          exterior, sumar PayPal.
        </p>
      }
      cta={{
        title: "Conecta Payphone a tu tienda",
        text: "Catálogo, carrito y cobro con tarjeta en tu propia tienda. 3 días gratis, sin tarjeta.",
        href: REGISTER_SHOP,
        label: "Crear mi tienda",
      }}
    >
      <h2>Las opciones, de un vistazo</h2>
      <DataTable
        caption="Opciones para cobrar en línea en Ecuador"
        head={["Opción", "Costo", "Para quién"]}
        rows={[
          [
            <Source key="p" href="https://www.payphone.app/">Payphone</Source>,
            "5% más IVA por cobro, sin mensualidad",
            "Negocios que empiezan o venden por temporadas",
          ],
          ["Datafast", "La comisión la cobra el banco adquirente: pide cotización", "Negocios con ventas altas y constantes"],
          ["Kushki", "No publica tarifas: pide cotización", "Empresas con volumen o desarrollo propio"],
          ["PayPal", "Varía según el país y el tipo de pago: revisa su página de tarifas", "Ventas a clientes del exterior"],
          ["Deuna", "Consulta las condiciones para comercios", "Cobros por QR a clientes que ya usan la app"],
        ]}
      />
      <p>
        Lo de Datafast y Kushki viene de esta{" "}
        <Source href="https://www.nmtechstudio.com/blog/pasarelas-pago-ecuador-2026-comparativa">comparativa de NM Tech Studio</Source>,
        consultada el 17 de diciembre de 2026.
      </p>

      <h2>Cuánto te queda de una venta de $100 con Payphone</h2>
      <ul>
        <li>Venta: $100.00</li>
        <li>Comisión del 5%: $5.00</li>
        <li>IVA del 15% sobre la comisión: $0.75</li>
        <li>
          <strong>Recibes: $94.25</strong>
        </li>
      </ul>
      <p>Cuenta ese costo al fijar tus precios. En productos con poco margen, un 5.75% puede ser buena parte de la ganancia.</p>

      <h2>Cuidado con la doble comisión</h2>
      <p>
        Algunas plataformas de tienda cobran su propio porcentaje además del de la pasarela. Shopify, por ejemplo, suma un 2% en su plan
        Basic cuando usas un proveedor externo, y en Ecuador no está disponible su sistema propio. Lo explicamos con números en{" "}
        <Link href="/comparar/shopify-ecuador">Klibix o Shopify en Ecuador</Link>.
      </p>

      <h2>Cómo elegir</h2>
      <ol>
        <li>
          <strong>Suma lo que vendes al mes con tarjeta.</strong> Si es poco o irregular, prioriza no pagar mensualidad.
        </li>
        <li>
          <strong>Pregunta cuándo recibes el dinero,</strong> si hay un máximo por día y si llega directo al banco.
        </li>
        <li>
          <strong>Pregunta por los diferidos.</strong> Si tus clientes pagan en cuotas, la comisión puede cambiar.
        </li>
        <li>
          <strong>Comprueba que se conecte a tu tienda.</strong> Las <Link href="/tienda-online">tiendas online de Klibix</Link> aceptan
          Payphone, PayPal y pago contra entrega.
        </li>
      </ol>

      <h2>Si tienes un restaurante</h2>
      <p>
        En un local suele funcionar mejor combinar métodos. El <Link href="/menu-digital">menú digital de Klibix</Link> permite efectivo,
        transferencia y Deuna, además del cobro con tarjeta.
      </p>
    </Article>
  );
}
