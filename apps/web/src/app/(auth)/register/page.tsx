import type { Metadata } from "next";
import { AuthFlow } from "@/components/auth/auth-flow";

export const metadata: Metadata = {
  title: { absolute: "Crea tu cuenta gratis | Klibix" },
  description: "Crea tu cuenta de Klibix y prueba 3 días gratis, sin tarjeta: página web, tienda online o menú digital para tu negocio.",
  alternates: { canonical: "https://klibix.com/register" },
};

export default function RegisterPage() {
  return <AuthFlow mode="register" />;
}
