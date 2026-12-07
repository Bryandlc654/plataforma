// Copia de ROLE_LABELS de packages/shared/src/constants (la web no depende de shared).
export const ROLE_LABELS: Record<string, { label: string; description: string }> = {
  owner: { label: "Propietario", description: "Control total del negocio, incluida la facturación." },
  admin: { label: "Administrador", description: "Gestiona la tienda, el sitio, los clientes y la configuración. No ve la facturación." },
  editor: { label: "Editor", description: "Gestiona productos, pedidos y el contenido del sitio." },
  marketing: { label: "Marketing", description: "Ve clientes, estadísticas e integraciones. En la tienda solo puede mirar." },
  billing: { label: "Facturación", description: "Gestiona el plan y los pagos de Klibix. En la tienda solo puede mirar." },
  viewer: { label: "Solo lectura", description: "Puede ver la información, pero no cambiar nada." },
};

export const roleLabel = (name: string) => ROLE_LABELS[name]?.label || name;
export const roleDescription = (name: string, fallback?: string | null) => ROLE_LABELS[name]?.description || fallback || "";
