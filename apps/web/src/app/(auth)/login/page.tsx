import type { Metadata } from "next";
import { AuthFlow } from "@/components/auth/auth-flow";

export const metadata: Metadata = {
  title: { absolute: "Iniciar sesión | Klibix" },
  description: "Entra a tu panel de Klibix para gestionar tu página web, tienda online o menú digital.",
  alternates: { canonical: "https://klibix.com/login" },
};

export default function LoginPage() {
  return <AuthFlow mode="login" />;
}
