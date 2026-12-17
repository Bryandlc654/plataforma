/** Guías del blog de klibix.com. Cada una vive en app/blog/<slug>/page.tsx; esta lista alimenta el índice y el sitemap. */
export type Post = {
  slug: string;
  title: string;
  /** Título para Google (máx. ~60 caracteres). */
  seoTitle: string;
  description: string;
  published: string;
  updated: string;
  image: string;
  imageAlt: string;
};

export const POSTS = {
  precio: {
    slug: "cuanto-cuesta-pagina-web-ecuador",
    title: "Cuánto cuesta una página web en Ecuador",
    seoTitle: "Cuánto cuesta una página web en Ecuador (2026)",
    description: "Precios publicados de agencias, hosting y plataformas en Ecuador, qué incluye cada opción y cuánto pagas el primer año y los siguientes.",
    published: "2026-12-17",
    updated: "2026-12-17",
    image: "/images/landing/emprendedora-caja.jpg",
    imageAlt: "Emprendedora preparando pedidos de su negocio",
  },
  pagos: {
    slug: "pasarelas-de-pago-ecuador",
    title: "Pasarelas de pago en Ecuador: cómo cobrar en línea",
    seoTitle: "Pasarelas de pago en Ecuador: comisiones y opciones",
    description: "Cómo cobrar con tarjeta en Ecuador: la comisión de Payphone con un ejemplo, qué preguntar a Datafast, Kushki, PayPal y Deuna, y cuál te conviene.",
    published: "2026-12-17",
    updated: "2026-12-17",
    image: "/images/landing/cliente-pago-celular.jpg",
    imageAlt: "Cliente pagando una compra desde el celular",
  },
  menu: {
    slug: "como-hacer-menu-digital-qr",
    title: "Cómo hacer un menú digital con código QR",
    seoTitle: "Cómo hacer un menú digital con código QR paso a paso",
    description: "Dos formas de hacer el menú digital de tu restaurante: gratis con un PDF y un QR, o con una carta que recibe pedidos. Pasos y errores comunes.",
    published: "2026-12-17",
    updated: "2026-12-17",
    image: "/images/landing/ensalada-carta-digital.jpg",
    imageAlt: "Plato de restaurante para una carta digital",
  },
} satisfies Record<string, Post>;

export const POST_LIST: Post[] = Object.values(POSTS);
