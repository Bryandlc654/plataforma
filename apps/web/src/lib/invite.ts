/** Claves para retomar una invitación después de crear la cuenta o iniciar sesión. */
export const INVITE_TOKEN_KEY = "klibix:invite";
export const INVITE_EMAIL_KEY = "klibix:invite-email";

/** Ruta de la invitación pendiente en esta pestaña, si la hay. */
export function pendingInvitePath(): string | null {
  try {
    const token = sessionStorage.getItem(INVITE_TOKEN_KEY);
    return token ? `/invitacion?token=${encodeURIComponent(token)}` : null;
  } catch {
    return null;
  }
}
