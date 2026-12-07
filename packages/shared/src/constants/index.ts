export const PERMISSIONS = {
  SITE_CREATE: "site.create",
  SITE_READ: "site.read",
  SITE_UPDATE: "site.update",
  SITE_DELETE: "site.delete",
  SITE_PUBLISH: "site.publish",
  USER_CREATE: "user.create",
  USER_READ: "user.read",
  USER_UPDATE: "user.update",
  USER_DELETE: "user.delete",
  USER_INVITE: "user.invite",
  ROLE_MANAGE: "role.manage",
  REVIEW_MANAGE: "reviews.manage",
  BILLING_MANAGE: "billing.manage",
  BILLING_READ: "billing.read",
  SUBSCRIPTION_MANAGE: "subscription.manage",
  SUBSCRIPTION_READ: "subscription.read",
  ANALYTICS_VIEW: "analytics.view",
  ANALYTICS_EXPORT: "analytics.export",
  LEAD_CREATE: "lead.create",
  LEAD_READ: "lead.read",
  LEAD_UPDATE: "lead.update",
  LEAD_EXPORT: "lead.export",
  INTEGRATION_MANAGE: "integration.manage",
  CONFIG_TENANT: "config.tenant",
  CONFIG_SYSTEM: "config.system",
  AUDIT_VIEW: "audit.view",
  TEMPLATE_MANAGE: "template.manage",
  PLAN_MANAGE: "plan.manage",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLES = {
  SUPER_ADMIN: "super_admin",
  PLATFORM_ADMIN: "platform_admin",
  SUPPORT: "support",
  OWNER: "owner",
  ADMIN: "admin",
  EDITOR: "editor",
  MARKETING: "marketing",
  BILLING: "billing",
  VIEWER: "viewer",
} as const;

export type RoleSlug = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_PERMISSIONS: Record<RoleSlug, string[]> = {
  super_admin: Object.values(PERMISSIONS),
  platform_admin: Object.values(PERMISSIONS),
  support: [
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.SUBSCRIPTION_READ,
  ],
  owner: [
    PERMISSIONS.SITE_CREATE,
    PERMISSIONS.SITE_READ,
    PERMISSIONS.SITE_UPDATE,
    PERMISSIONS.SITE_DELETE,
    PERMISSIONS.SITE_PUBLISH,
    PERMISSIONS.USER_CREATE,
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.USER_DELETE,
    PERMISSIONS.USER_INVITE,
    PERMISSIONS.ROLE_MANAGE,
    PERMISSIONS.REVIEW_MANAGE,
    PERMISSIONS.BILLING_MANAGE,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.SUBSCRIPTION_MANAGE,
    PERMISSIONS.SUBSCRIPTION_READ,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.ANALYTICS_EXPORT,
    PERMISSIONS.LEAD_CREATE,
    PERMISSIONS.LEAD_READ,
    PERMISSIONS.LEAD_UPDATE,
    PERMISSIONS.LEAD_EXPORT,
    PERMISSIONS.INTEGRATION_MANAGE,
    PERMISSIONS.CONFIG_TENANT,
    PERMISSIONS.AUDIT_VIEW,
  ],
  admin: [
    PERMISSIONS.SITE_CREATE,
    PERMISSIONS.SITE_READ,
    PERMISSIONS.SITE_UPDATE,
    PERMISSIONS.SITE_PUBLISH,
    PERMISSIONS.USER_READ,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.REVIEW_MANAGE,
    PERMISSIONS.LEAD_CREATE,
    PERMISSIONS.LEAD_READ,
    PERMISSIONS.LEAD_UPDATE,
    PERMISSIONS.LEAD_EXPORT,
    PERMISSIONS.CONFIG_TENANT,
    PERMISSIONS.INTEGRATION_MANAGE,
  ],
  editor: [
    PERMISSIONS.SITE_READ,
    PERMISSIONS.SITE_UPDATE,
  ],
  marketing: [
    PERMISSIONS.SITE_READ,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.ANALYTICS_EXPORT,
    PERMISSIONS.LEAD_CREATE,
    PERMISSIONS.LEAD_READ,
    PERMISSIONS.LEAD_UPDATE,
    PERMISSIONS.LEAD_EXPORT,
    PERMISSIONS.INTEGRATION_MANAGE,
  ],
  billing: [
    // Lectura de sitios: Inicio y Dominios listan los sitios del negocio.
    PERMISSIONS.SITE_READ,
    PERMISSIONS.BILLING_MANAGE,
    PERMISSIONS.BILLING_READ,
    PERMISSIONS.SUBSCRIPTION_MANAGE,
    PERMISSIONS.SUBSCRIPTION_READ,
  ],
  viewer: [
    // Lectura de sitios: Inicio y Analítica listan los sitios del negocio.
    PERMISSIONS.SITE_READ,
    PERMISSIONS.ANALYTICS_VIEW,
    PERMISSIONS.LEAD_READ,
  ],
};

export const DEFAULT_PLANS = [
  {
    name: "Free",
    slug: "free",
    price: 0,
    maxUsers: 1,
    maxSites: 1,
    maxStorage: 50 * 1024 * 1024,
    features: ["1 sitio web", "Subdominio", "Editor visual", "Formulario de contacto", "Analytics básicos"],
  },
  {
    name: "Pro",
    slug: "pro",
    price: 29.99,
    maxUsers: 3,
    maxSites: 3,
    maxStorage: 500 * 1024 * 1024,
    features: ["3 sitios web", "Dominio personalizado", "SEO avanzado", "Formularios ilimitados", "Exportación leads", "Integración WhatsApp", "Google Analytics", "Facebook Pixel"],
  },
  {
    name: "Business",
    slug: "business",
    price: 79.99,
    maxUsers: 10,
    maxSites: 10,
    maxStorage: 5 * 1024 * 1024 * 1024,
    features: ["10 sitios web", "Dominio personalizado", "SEO avanzado", "Roles avanzados", "API pública", "Webhooks", "Soporte prioritario", "White-label"],
  },
] as const;

/** Planes de Klibix Food (menú digital). La prueba usa el plan "free" común a ambos productos. */
export const DEFAULT_FOOD_PLANS = [
  {
    name: "Food Básico",
    slug: "food-basico",
    price: 14.99,
    maxUsers: 2,
    maxSites: 1,
    maxStorage: 500 * 1024 * 1024,
    features: ["Menú digital ilimitado", "Pedidos por WhatsApp", "Delivery, retiro y mesa", "Código QR", "Panel de pedidos en vivo"],
  },
  {
    name: "Food Pro",
    slug: "food-pro",
    price: 29.99,
    maxUsers: 5,
    maxSites: 1,
    maxStorage: 2 * 1024 * 1024 * 1024,
    features: ["Todo lo de Básico", "Hasta 5 usuarios", "Reportes de ventas", "Notificaciones en la app móvil", "Soporte prioritario"],
  },
] as const;

/** Nombre y descripción en español de los roles de un negocio (panel y correos). */
export const ROLE_LABELS: Record<string, { label: string; description: string }> = {
  owner: { label: "Propietario", description: "Control total del negocio, incluida la facturación." },
  admin: { label: "Administrador", description: "Gestiona la tienda, el sitio, los clientes y la configuración. No ve la facturación." },
  editor: { label: "Editor", description: "Gestiona productos, pedidos y el contenido del sitio." },
  marketing: { label: "Marketing", description: "Ve clientes, estadísticas e integraciones. En la tienda solo puede mirar." },
  billing: { label: "Facturación", description: "Gestiona el plan y los pagos de Klibix. En la tienda solo puede mirar." },
  viewer: { label: "Solo lectura", description: "Puede ver la información, pero no cambiar nada." },
};

export function roleLabel(name: string): string {
  return ROLE_LABELS[name]?.label || name;
}
