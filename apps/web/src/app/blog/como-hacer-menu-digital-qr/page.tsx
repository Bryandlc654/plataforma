import Link from "next/link";
import { Article, DataTable, postMetadata } from "@/components/landing/article";
import { REGISTER_FOOD, type FaqItem } from "@/components/landing/site";
import { POSTS } from "@/lib/blog";

export const metadata = postMetadata(POSTS.menu);

const FAQ: FaqItem[] = [
  {
    q: "¿Puedo hacer un menú digital gratis?",
    a: "Sí. Diseña la carta, guárdala como PDF, súbela a un enlace público y crea un código QR con esa dirección. Sirve para mostrar la carta, pero no recibe pedidos.",
  },
  {
    q: "¿El cliente necesita descargar una aplicación?",
    a: "No. Escanea el código con la cámara del celular y el menú se abre en el navegador.",
  },
  {
    q: "¿Tengo que imprimir otro QR si cambio los precios?",
    a: "No, siempre que la dirección del menú sea la misma. Si cada versión del PDF tiene un enlace distinto, sí tendrás que cambiar el código.",
  },
  {
    q: "¿Cuánto cuesta un menú digital con pedidos?",
    a: "En Klibix cuesta desde $14.99 al mes, sin comisión por pedido, y puedes probarlo 3 días gratis sin tarjeta.",
  },
];

export default function Page() {
  return (
    <Article
      post={POSTS.menu}
      faq={FAQ}
      lead={
        <p>
          Hay dos formas de hacer un menú digital: <strong>un PDF con un código QR</strong>, que es gratis y solo muestra la carta, o{" "}
          <strong>una carta en línea que recibe pedidos</strong>. Si solo quieres dejar de imprimir, basta la primera. Si quieres vender
          por delivery o tomar pedidos en la mesa, necesitas la segunda.
        </p>
      }
      cta={{
        title: "Publica tu carta con QR y pedidos",
        text: "Sube tus platos, imprime el código y recibe los pedidos en WhatsApp. 3 días gratis, sin tarjeta.",
        href: REGISTER_FOOD,
        label: "Crear mi menú",
      }}
    >
      <h2>Cuál necesitas</h2>
      <DataTable
        caption="Menú en PDF frente a menú digital con pedidos"
        head={["Qué cambia", "PDF con QR", "Menú digital con pedidos"]}
        rows={[
          ["Costo", "Gratis", "Mensualidad"],
          ["Cambiar un precio", "Editar y volver a subir el archivo", "Se cambia en el panel"],
          ["Plato agotado", "Sigue apareciendo", "Se marca como agotado"],
          ["Lectura en el celular", "A menudo hay que ampliar la página", "Se adapta a la pantalla"],
          ["Pedidos", "El cliente llama al mesero o escribe", "El pedido llega con el total calculado"],
        ]}
      />

      <h2>Opción 1: menú gratis en PDF con código QR</h2>
      <ol>
        <li>Diseña la carta en formato vertical, pensada para celular. Canva o un documento sencillo sirven.</li>
        <li>Usa letra grande y pocas columnas. Una carta de mesa reducida no se lee en una pantalla pequeña.</li>
        <li>Expórtala como PDF liviano, para que abra rápido con datos móviles.</li>
        <li>Súbela a un enlace público que no cambie cuando reemplaces el archivo.</li>
        <li>Genera el código QR con ese enlace y pruébalo con varios celulares antes de imprimir.</li>
      </ol>

      <h2>Opción 2: menú digital con pedidos</h2>
      <ol>
        <li>
          <strong>Organiza la carta.</strong> Pocas categorías y los platos más pedidos arriba.
        </li>
        <li>
          <strong>Sube fotos propias.</strong> Luz natural y fondo limpio bastan. Empieza por tus diez platos principales.
        </li>
        <li>
          <strong>Agrega extras y opciones.</strong> Término de la carne, tamaño o porción adicional: el cliente elige sin preguntar.
        </li>
        <li>
          <strong>Define cómo entregas.</strong> Delivery, retiro o mesa, con condiciones claras.
        </li>
        <li>
          <strong>Haz un pedido de prueba.</strong> Pide como si fueras un cliente y revisa que llegue bien a la cocina.
        </li>
        <li>
          <strong>Imprime el código</strong> y comparte el mismo enlace en Instagram y WhatsApp.
        </li>
      </ol>
      <p>
        Así funciona el <Link href="/menu-digital">menú digital de Klibix para restaurantes</Link>: los pedidos entran a un panel en vivo
        y a tu WhatsApp.
      </p>

      <h2>Dónde poner el código QR</h2>
      <ul>
        <li>En cada mesa, sobre un soporte que se pueda limpiar.</li>
        <li>En la entrada o la vitrina, para quien pasa y quiere ver precios.</li>
        <li>En las fundas y cajas de delivery, para que vuelvan a pedir directo.</li>
      </ul>
      <p>Imprímelo con buen contraste y margen blanco alrededor, y escribe debajo qué hace: “Escanea y mira el menú”.</p>

      <h2>Errores comunes</h2>
      <ul>
        <li>No dar alternativa a quien no tiene datos. Ofrece Wi-Fi o guarda un par de cartas impresas.</li>
        <li>Mostrar precios distintos en la mesa y en el menú digital.</li>
        <li>Imprimir el código sobre un fondo oscuro o con brillo que la cámara no lee.</li>
      </ul>
    </Article>
  );
}
