/**
 * Klibix Job: catálogos y tipos compartidos por el panel.
 * Las categorías y tipos deben coincidir con apps/api/src/modules/job/job-categories.ts
 * (la web no depende de ese paquete).
 */

export const JOB_CATEGORIES = [
  { slug: "desarrollo", label: "Desarrollo web y software" },
  { slug: "diseno", label: "Diseño gráfico y UX/UI" },
  { slug: "marketing", label: "Marketing digital y redes sociales" },
  { slug: "redaccion", label: "Redacción y traducción" },
  { slug: "video", label: "Video, animación y fotografía" },
  { slug: "audio", label: "Música y audio" },
  { slug: "datos", label: "Datos e inteligencia artificial" },
  { slug: "finanzas", label: "Contabilidad y finanzas" },
  { slug: "legal", label: "Asesoría legal" },
  { slug: "ingenieria", label: "Arquitectura e ingeniería" },
  { slug: "administrativo", label: "Asistencia virtual y administración" },
  { slug: "ventas", label: "Ventas y atención al cliente" },
  { slug: "educacion", label: "Clases y capacitación" },
  { slug: "oficios", label: "Oficios y servicios técnicos" },
] as const;

export const DOCUMENT_TYPES: Record<string, string> = {
  dni: "Documento nacional de identidad",
  passport: "Pasaporte",
  foreign_id: "Carné de extranjería",
  driver_license: "Licencia de conducir",
};

export const CREDENTIAL_TYPES: Record<string, string> = {
  certification: "Certificación",
  degree: "Título universitario o técnico",
  license: "Licencia o colegiatura",
  course: "Curso",
};

export const JOB_ROLE_LABELS: Record<string, string> = {
  freelancer: "Freelancer",
  client: "Cliente",
};

export const BUDGET_TYPES: Record<string, string> = {
  fixed: "Presupuesto fijo",
  hourly: "Por hora",
};

export const PROJECT_STATUS: Record<string, { label: string; badge: string }> = {
  open: { label: "Abierto", badge: "badge-success" },
  paused: { label: "Pausado", badge: "badge-warning" },
  closed: { label: "Cerrado", badge: "" },
};

export const PROPOSAL_STATUS: Record<string, { label: string; badge: string }> = {
  submitted: { label: "Enviada", badge: "badge-info" },
  shortlisted: { label: "Preseleccionada", badge: "badge-success" },
  discarded: { label: "Descartada", badge: "" },
};

export const CONTRACT_STATUS: Record<string, { label: string; badge: string }> = {
  draft: { label: "Borrador", badge: "" },
  sent: { label: "Enviado", badge: "badge-warning" },
  active: { label: "Activo", badge: "badge-success" },
  in_delivery: { label: "En entrega", badge: "badge-info" },
  completed: { label: "Completado", badge: "badge-success" },
  cancelled: { label: "Cancelado", badge: "badge-critical" },
};

export const OFFER_STATUS: Record<string, { label: string; badge: string }> = {
  pending: { label: "Pendiente", badge: "badge-warning" },
  accepted: { label: "Aceptada", badge: "badge-success" },
  declined: { label: "Rechazada", badge: "badge-critical" },
  superseded: { label: "Reemplazada", badge: "" },
};

export const ESCROW_STATUS: Record<string, { label: string; badge: string }> = {
  unfunded: { label: "Sin pagar", badge: "" },
  pending: { label: "Pago pendiente", badge: "badge-warning" },
  funded: { label: "En garantía", badge: "badge-info" },
  released: { label: "Liberado", badge: "badge-success" },
  refunded: { label: "Reembolsado", badge: "badge-critical" },
  refund_pending: { label: "Reembolso pendiente", badge: "badge-warning" },
  disputed: { label: "En disputa", badge: "badge-critical" },
};

export const DELIVERY_STATUS: Record<string, { label: string; badge: string }> = {
  submitted: { label: "En revisión", badge: "badge-warning" },
  changes_requested: { label: "Cambios pedidos", badge: "badge-attention" },
  approved: { label: "Aprobada", badge: "badge-success" },
  auto_approved: { label: "Aprobada automáticamente", badge: "badge-success" },
};

export const WITHDRAWAL_STATUS: Record<string, { label: string; badge: string }> = {
  pending: { label: "Pendiente", badge: "badge-warning" },
  paid: { label: "Pagado", badge: "badge-success" },
  rejected: { label: "Rechazado", badge: "badge-critical" },
  cancelled: { label: "Cancelado", badge: "" },
};

export const DISPUTE_STATUS: Record<string, { label: string; badge: string }> = {
  open: { label: "Abierta", badge: "badge-critical" },
  resolved_release: { label: "Resuelta: pago liberado", badge: "badge-success" },
  resolved_refund: { label: "Resuelta: reembolso", badge: "badge-info" },
  cancelled: { label: "Cancelada", badge: "" },
};

export type JobRole = "freelancer" | "client";
export type JobStatus = "none" | "pending" | "verified" | "rejected";

export interface JobPortfolioItem {
  title: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  description?: string | null;
}

export interface JobProfile {
  id: string;
  userId: string;
  tenantId: string;
  role: JobRole;
  displayName: string;
  headline: string | null;
  bio: string | null;
  category: string | null;
  skills: string[] | null;
  hourlyRate: number | null;
  currency: string;
  languages: string[] | null;
  portfolio: JobPortfolioItem[] | null;
  companyName: string | null;
  country: string | null;
  city: string | null;
  avatarUrl: string | null;
  publicSlug: string | null;
  isPublic: boolean;
  identityStatus: JobStatus;
  identityVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobCredential {
  id: string;
  profileId: string;
  type: string;
  title: string;
  issuer: string;
  issuedAt: string | null;
  expiresAt: string | null;
  credentialId: string | null;
  credentialUrl: string | null;
  fileId: string | null;
  status: Exclude<JobStatus, "none">;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface JobIdentity {
  id: string;
  documentType: string;
  documentLast4: string;
  country: string;
  fullName: string;
  status: Exclude<JobStatus, "none">;
  reviewNote: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export interface CompletenessItem {
  key: string;
  label: string;
  done: boolean;
}

export interface JobMe {
  profile: JobProfile | null;
  email?: string;
  emailVerified: boolean;
  credentials?: JobCredential[];
  identity?: JobIdentity | null;
  completeness?: { percent: number; items: CompletenessItem[] };
}

export interface JobVerifiedCredential {
  id: string;
  type: string;
  title: string;
  issuer: string;
  issuedAt: string | null;
  expiresAt: string | null;
  credentialUrl: string | null;
}

export interface JobPublicProfile {
  id: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  category: string | null;
  skills: string[];
  hourlyRate: number | null;
  currency: string;
  languages: string[];
  portfolio: JobPortfolioItem[];
  country: string | null;
  city: string | null;
  avatarUrl: string | null;
  publicSlug: string | null;
  identityVerified: boolean;
  credentialsVerified: number;
  rating: number;
  ratingCount: number;
  createdAt: string;
  emailVerified?: boolean;
  credentials?: JobVerifiedCredential[];
  reviews?: Array<{ id: string; rating: number; comment: string | null; createdAt: string; from: { displayName: string; publicSlug: string | null; avatarUrl: string | null } }>;
}

export interface JobDirectory {
  items: JobPublicProfile[];
  total: number;
  page: number;
  pages: number;
}

export interface JobProjectClient {
  id?: string;
  displayName: string;
  companyName: string | null;
  country: string | null;
  city: string | null;
  avatarUrl: string | null;
  publicSlug: string | null;
  identityStatus: string;
}

export interface JobProjectAttachment {
  id: string;
  fileId: string;
  name: string | null;
  file?: { size: number; mimeType: string };
}

export interface JobProject {
  id: string;
  title: string;
  description: string;
  category: string;
  skills: string[] | null;
  budgetType: "fixed" | "hourly" | string;
  budgetAmount: number | null;
  currency: string;
  deadline: string | null;
  status: "open" | "paused" | "closed" | string;
  createdAt: string;
  client?: JobProjectClient;
  _count?: { proposals?: number; attachments?: number };
  saved?: boolean;
  myProposalStatus?: string | null;
  isOwner?: boolean;
  attachments?: JobProjectAttachment[];
}

export interface JobProposalFreelancer {
  id: string;
  displayName: string;
  headline: string | null;
  category: string | null;
  hourlyRate: number | null;
  currency: string;
  country: string | null;
  city: string | null;
  avatarUrl: string | null;
  publicSlug: string | null;
  identityStatus: string;
  skills?: string[];
}

export interface JobProposal {
  id: string;
  projectId?: string;
  freelancerId?: string;
  amount: number;
  currency: string;
  deliveryDays: number;
  coverLetter: string;
  status: "submitted" | "shortlisted" | "discarded" | string;
  createdAt: string;
  freelancer?: JobProposalFreelancer;
  project?: JobProject;
}

export interface JobProjectDetail {
  project: JobProject;
  proposals: JobProposal[];
  myProposal: JobProposal | null;
  saved: boolean;
  role: JobRole;
}

export interface JobPersonSummary {
  id: string;
  role: string;
  displayName: string;
  headline: string | null;
  companyName: string | null;
  avatarUrl: string | null;
  publicSlug: string | null;
  identityVerified: boolean;
}

export interface JobChatOffer {
  id: string;
  fromId: string;
  amount: number;
  currency: string;
  deliveryDays: number;
  note: string | null;
  status: string;
}

export interface JobChatAttachment {
  id: string;
  fileId: string;
  name: string | null;
  size: number | null;
  mimeType: string | null;
}

export interface JobChatMessage {
  id: string;
  kind: "text" | "offer" | "system" | string;
  body: string;
  mine: boolean;
  sender: { id: string; displayName: string; role: string; avatarUrl: string | null };
  readAt: string | null;
  createdAt: string;
  attachments: JobChatAttachment[];
  offer: JobChatOffer | null;
}

export interface JobDelivery {
  id: string;
  status: string;
  message: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  autoApproveAt: string | null;
  clientNote: string | null;
  attachments: JobChatAttachment[];
}

export interface JobEscrowPayment {
  id: string;
  provider: string;
  status: string;
  amount: number;
  currency: string;
  createdAt: string;
  paidAt: string | null;
}

export interface JobContractReview {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  mine?: boolean;
  from: { id: string; displayName: string } | null;
}

export interface JobContractDispute {
  id: string;
  milestoneId: string | null;
  status: string;
  reason: string;
  details: string | null;
  resolution: string | null;
  openedById: string;
  resolvedAt: string | null;
  createdAt: string;
}

export interface JobMilestone {
  id?: string;
  title: string;
  amount: number;
  dueDate: string | null;
  sortOrder?: number;
  status: string;
  escrowStatus: string;
  fundedAt?: string | null;
  releasedAt?: string | null;
  platformFee?: number | null;
  netAmount?: number | null;
  payments?: JobEscrowPayment[];
  deliveries?: JobDelivery[];
}

export interface JobConversationLastMessage {
  body: string;
  kind: string;
  createdAt: string;
  mine: boolean;
  offer: { amount: number; currency: string } | null;
}

export interface JobConversation {
  id: string;
  myRole: JobRole;
  project: { id: string; title: string; status: string } | null;
  other: JobPersonSummary;
  lastMessageAt: string | null;
  createdAt: string;
  unread: number;
  lastMessage: JobConversationLastMessage | null;
}

export interface JobConversationDetail {
  conversation: JobConversation;
  messages: JobChatMessage[];
  contracts: Array<{
    id: string;
    title: string;
    status: string;
    version: number;
    totalAmount: number;
    currency: string;
    createdAt: string;
  }>;
  hasActiveContract: boolean;
  viewerIsAdmin?: boolean;
}

export interface JobContractVersion {
  id: string;
  version: number;
  createdAt: string;
}

export interface JobContract {
  id: string;
  title: string;
  scope: string;
  terms: string | null;
  totalAmount: number;
  currency: string;
  status: string;
  version: number;
  myRole: JobRole;
  other: JobPersonSummary;
  createdBy?: { id: string; displayName: string; role: string };
  project: { id: string; title: string } | null;
  conversationId: string | null;
  milestones: JobMilestone[];
  milestonesCount?: number;
  myAcceptedAt: string | null;
  myAcceptedVersion: number | null;
  otherAcceptedAt: string | null;
  otherAcceptedVersion: number | null;
  canAccept: boolean;
  activatedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  versions: JobContractVersion[];
  reviews: JobContractReview[];
  disputes: JobContractDispute[];
  viewerIsAdmin?: boolean;
}

export interface JobLedgerEntry {
  id: string;
  type: string;
  amount: number;
  currency: string;
  description: string;
  createdAt: string;
}

export interface JobWithdrawal {
  id: string;
  amount: number;
  currency: string;
  method: string;
  accountHint: string | null;
  status: string;
  note: string | null;
  requestedAt: string;
  resolvedAt: string | null;
}

export interface JobWalletSummary {
  availableBalance: number;
  currency: string;
  ledger: JobLedgerEntry[];
  withdrawals: JobWithdrawal[];
}

export interface JobFinanceMetrics {
  escrowHeld: number;
  releasedGross: number;
  commissionEarned: number;
  releasedNet: number;
  pendingWithdrawals: number;
  pendingWithdrawalsCount: number;
  paidWithdrawals: number;
  activeContracts: number;
  completedContracts: number;
  openDisputes: number;
  ratingAverage: number;
  reviewsCount: number;
  gmv: number;
}

export interface JobAdminWithdrawal {
  id: string;
  amount: number;
  currency: string;
  method: string;
  account: string;
  accountHint: string | null;
  status: string;
  note: string | null;
  profile: { displayName: string; email: string | null };
  requestedAt: string;
  resolvedAt: string | null;
}

export interface JobAdminRefund {
  id: string;
  amount: number;
  currency: string;
  provider: string;
  createdAt: string;
  milestone: { id: string; title: string };
  contract: { id: string; title: string; clientName: string; clientEmail: string | null };
}

export interface JobAdminDispute {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
  openedBy: { id: string; displayName: string; role: string };
  milestone: { id: string; title: string; amount: number; escrowStatus: string; paymentId?: string | null; paymentStatus?: string | null } | null;
  contract: {
    id: string;
    title: string;
    status: string;
    totalAmount: number;
    currency: string;
    conversationId?: string | null;
    client: { displayName: string; email: string | null };
    freelancer: { displayName: string; email: string | null };
  };
}

export const unwrap = <T,>(res: any): T => (res?.data ?? res) as T;

export function money(amount: number | string | null | undefined, currency = "USD"): string {
  const n = Number(amount ?? 0);
  try {
    return new Intl.NumberFormat("es-EC", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(Number.isFinite(n) ? n : 0);
  } catch {
    return `$${Number.isFinite(n) ? n.toFixed(2) : "0.00"}`;
  }
}

export function budgetLabel(project: Pick<JobProject, "budgetType" | "budgetAmount" | "currency">): string {
  if (project.budgetAmount === null || project.budgetAmount === undefined) return "A convenir";
  return project.budgetType === "hourly"
    ? `${money(project.budgetAmount, project.currency)} / hora`
    : money(project.budgetAmount, project.currency);
}

export function dateLabel(value: string | null | undefined): string {
  if (!value) return "Sin fecha";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Sin fecha";
  return d.toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" });
}

export function dateTimeLabel(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("es", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export function timeAgo(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  const diff = Date.now() - d.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "hace un momento";
  if (min < 60) return `hace ${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `hace ${days} ${days === 1 ? "día" : "días"}`;
  const months = Math.floor(days / 30);
  return `hace ${months} ${months === 1 ? "mes" : "meses"}`;
}

export function categoryLabel(slug: string | null | undefined): string {
  return JOB_CATEGORIES.find((c) => c.slug === slug)?.label || "Sin categoría";
}

export const STATUS_META: Record<string, { label: string; badge: string }> = {
  none: { label: "Sin enviar", badge: "" },
  pending: { label: "En revisión", badge: "badge-warning" },
  verified: { label: "Verificado", badge: "badge-success" },
  rejected: { label: "Rechazado", badge: "badge-critical" },
};

/** Lista separada por comas -> array limpio y sin duplicados (como en el API). */
export function splitList(value: string, maxItems = 20): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value.split(",")) {
    const item = raw.replace(/\s+/g, " ").trim().slice(0, 60);
    if (!item || seen.has(item.toLowerCase())) continue;
    seen.add(item.toLowerCase());
    out.push(item);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function jobFileUrl(fileId: string): string {
  return `/job/files/${encodeURIComponent(fileId)}`;
}
