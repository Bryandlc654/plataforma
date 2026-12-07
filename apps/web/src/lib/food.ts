/** Tipos y utilidades compartidas de Klibix Food (panel y menú público). */

export type Fulfillment = "delivery" | "pickup" | "dine_in";
export type PaymentMethod = "cash" | "transfer" | "card" | "deuna" | "payphone";

export interface FoodOption {
  id: string;
  name: string;
  price: number;
}

export interface FoodOptionGroup {
  id: string;
  name: string;
  required: boolean;
  max: number;
  options: FoodOption[];
}

export interface FoodProduct {
  id: string;
  categoryId: string | null;
  name: string;
  description: string;
  price: number;
  comparePrice: number | null;
  image: string;
  isActive?: boolean;
  isFeatured: boolean;
  optionGroups: FoodOptionGroup[];
  tags: string[];
  soldOut: boolean;
}

export interface FoodCategory {
  id: string;
  name: string;
  sortOrder?: number;
}

export interface DayHours {
  open: boolean;
  from: string;
  to: string;
}

export type MenuTemplate = "street" | "gallery" | "bistro" | "cafe" | "smash";

/** Plantillas del menú público: cambian el diseño, no el contenido. */
export const MENU_TEMPLATES: Array<{ id: MenuTemplate; name: string; description: string; theme: "dark" | "light"; accent: string; bestFor: string }> = [
  { id: "smash", name: "Smash", description: "Negro, crema y naranja con letras gruesas, portada en carrusel, cintillo diagonal y barra inferior tipo app.", theme: "dark", accent: "#E8641E", bestFor: "Smash burgers, alitas, cócteles, comida callejera" },
  { id: "street", name: "Urbano", description: "Portada grande, tipografía fuerte y tarjetas con foto a un lado.", theme: "dark", accent: "#F97316", bestFor: "Hamburguesas, comida rápida, bares" },
  { id: "gallery", name: "Galería", description: "Cuadrícula de fotos grandes: el plato es el protagonista.", theme: "light", accent: "#E11D48", bestFor: "Menús con buenas fotos, postres, sushi" },
  { id: "bistro", name: "Bistró", description: "Carta elegante con tipografía clásica y precios alineados.", theme: "light", accent: "#9A3412", bestFor: "Restaurantes, cocina de autor, vinos" },
  { id: "cafe", name: "Café", description: "Suave y cercano, lista compacta con miniaturas.", theme: "light", accent: "#B45309", bestFor: "Cafeterías, panaderías, heladerías" },
];

export interface FoodSettings {
  tagline: string;
  description: string;
  coverUrl: string;
  template: MenuTemplate;
  accentColor: string;
  theme: "dark" | "light";
  announcement: string;
  whatsapp: string;
  phone: string;
  address: string;
  mapsUrl: string;
  instagram: string;
  currency: string;
  currencySymbol: string;
  timezone: string;
  acceptingOrders: boolean;
  ordersWhenClosed: boolean;
  delivery: { enabled: boolean; fee: number; minOrder: number; note: string };
  pickup: { enabled: boolean; note: string };
  dineIn: { enabled: boolean };
  paymentMethods: PaymentMethod[];
  transferInfo: string;
  hours: DayHours[];
}

export interface FoodOrderItem {
  id: string;
  productId: string;
  name: string;
  image: string;
  quantity: number;
  price: number;
  total: number;
  options: Array<{ group: string; name: string; price: number }>;
  notes: string;
}

export interface FoodOrder {
  id: string;
  number: number | null;
  status: OrderStatus;
  fulfillment: Fulfillment | null;
  customerName: string | null;
  customerPhone: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  paymentMethod: PaymentMethod | null;
  paid: boolean;
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  updatedAt: string;
  items: FoodOrderItem[];
}

export type OrderStatus = "pending" | "preparing" | "ready" | "on_the_way" | "delivered" | "cancelled";

export const STATUS_META: Record<OrderStatus, { label: string; badge: string; dot: string }> = {
  pending: { label: "Nuevo", badge: "badge-attention", dot: "#e8590c" },
  preparing: { label: "En preparación", badge: "badge-warning", dot: "#c79a00" },
  ready: { label: "Listo", badge: "badge-info", dot: "#0b7bb5" },
  on_the_way: { label: "En camino", badge: "badge-info", dot: "#5b3cc4" },
  delivered: { label: "Entregado", badge: "badge-success", dot: "#13804a" },
  cancelled: { label: "Cancelado", badge: "badge-critical", dot: "#c70a24" },
};

/** Siguiente paso natural de un pedido, según cómo se entrega. */
export function nextStatus(o: Pick<FoodOrder, "status" | "fulfillment">): { status: OrderStatus; label: string } | null {
  switch (o.status) {
    case "pending":
      return { status: "preparing", label: "Aceptar y preparar" };
    case "preparing":
      return { status: "ready", label: "Marcar listo" };
    case "ready":
      return o.fulfillment === "delivery"
        ? { status: "on_the_way", label: "Enviar" }
        : { status: "delivered", label: "Entregar" };
    case "on_the_way":
      return { status: "delivered", label: "Marcar entregado" };
    default:
      return null;
  }
}

export const FULFILLMENT_LABELS: Record<Fulfillment, string> = {
  delivery: "Delivery",
  pickup: "Retiro en local",
  dine_in: "En el local",
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta (al recibir)",
  deuna: "DeUna",
  payphone: "Tarjeta en línea",
};

export const DAY_LABELS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export const money = (n: number, symbol = "$") => `${symbol}${(Number(n) || 0).toFixed(2)}`;

/** Enlace público del menú de un restaurante. */
export function menuUrl(slug: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/menu/${slug}`;
}

export function timeAgo(date: string | Date) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 60) return "ahora";
  const m = Math.floor(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h} h`;
  return new Date(date).toLocaleDateString("es", { day: "numeric", month: "short" });
}

export const unwrap = <T,>(res: any): T => (res?.data ?? res) as T;

/** Código de país telefónico según la zona horaria del restaurante (para números escritos en formato local). */
const TZ_CALLING_CODE: Record<string, string> = {
  "America/Guayaquil": "593", "America/Bogota": "57", "America/Lima": "51", "America/Mexico_City": "52",
  "America/Santiago": "56", "America/Argentina/Buenos_Aires": "54", "America/Caracas": "58",
  "America/Santo_Domingo": "1", "America/Panama": "507", "America/Costa_Rica": "506", "America/Montevideo": "598",
  "America/La_Paz": "591", "America/Asuncion": "595", "America/New_York": "1", "Europe/Madrid": "34",
};

/**
 * Número para wa.me (solo dígitos, con código de país). Acepta lo que la gente escribe:
 * "+593 99 123 4567", "0991234567" o "991234567" → "593991234567". Devuelve "" si no sirve.
 */
export function whatsappNumber(phone: string | null | undefined, timezone = "America/Guayaquil"): string {
  const raw = String(phone || "").trim();
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length < 7) return "";
  // Con "+" o "00" delante, la persona ya escribió el código de país.
  if (raw.startsWith("+") || raw.replace(/\s/g, "").startsWith("00")) return d;
  const cc = TZ_CALLING_CODE[timezone] || "593";
  if (d.startsWith(cc) && d.length > 10) return d;
  // Formato local (con o sin el 0 inicial): se antepone el código del país del restaurante.
  if (d.length <= 10) return cc + d.replace(/^0+/, "");
  return d;
}
