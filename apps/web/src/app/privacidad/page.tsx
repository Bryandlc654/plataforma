import type { Metadata } from "next";
import { LegalPage } from "@/components/landing/legal-page";
import { SITE_URL } from "@/components/landing/site";
import { LEGAL, LEGAL_IS_DRAFT } from "@/lib/legal";

export const metadata: Metadata = {
  title: { absolute: "Política de privacidad | Klibix" },
  description: "Cómo Klibix recoge, usa y protege tus datos personales y los de los clientes de tu tienda, y cómo ejercer tus derechos.",
  alternates: { canonical: `${SITE_URL}/privacidad` },
  // Sin datos reales de la empresa es un borrador: que Google no lo indexe.
  robots: { index: !LEGAL_IS_DRAFT, follow: true },
};

export default function PrivacidadPage() {
  const { brand, address, email } = LEGAL;
  return (
    <LegalPage
      title="Política de privacidad"
      intro={
        <p>
          Esta política explica qué datos personales tratamos en {brand}, para qué y cómo puedes ejercer tus derechos, conforme a la
          Ley Orgánica de Protección de Datos Personales del Ecuador (LOPDP).
        </p>
      }
      sections={[
        {
          id: "responsable",
          title: "Quién es el responsable",
          body: (
            <p>
              El responsable del tratamiento de los datos de las cuentas de {brand} es el titular del servicio, con domicilio en{" "}
              {address}. Puedes contactarnos en <a href={`mailto:${email}`} className="underline">{email}</a>.
            </p>
          ),
        },
        {
          id: "datos",
          title: "Qué datos recogemos",
          body: (
            <ul>
              <li><strong>Cuenta:</strong> nombre, correo, contraseña (guardada cifrada) y, si entras con Google, los datos básicos de tu perfil.</li>
              <li><strong>Negocio:</strong> nombre, logo, datos de contacto, productos, pedidos y el contenido que publicas.</li>
              <li><strong>Pagos de tu plan:</strong> los procesa la pasarela de pago; nosotros no guardamos los datos completos de tu tarjeta, solo la referencia y el estado del pago.</li>
              <li><strong>Uso técnico:</strong> dirección IP, navegador, dispositivo, páginas visitadas y registros de seguridad y errores.</li>
            </ul>
          ),
        },
        {
          id: "finalidad",
          title: "Para qué los usamos",
          body: (
            <ul>
              <li>Prestarte el servicio y publicar tus sitios (ejecución del contrato).</li>
              <li>Cobrar tu plan, emitir comprobantes y cumplir obligaciones legales y tributarias (obligación legal).</li>
              <li>Enviarte avisos del servicio: códigos de acceso, pedidos, vencimientos y cambios importantes (ejecución del contrato).</li>
              <li>Proteger la plataforma, prevenir fraudes y mejorar el producto con estadísticas de uso (interés legítimo).</li>
              <li>Enviarte novedades y promociones, solo si lo aceptas; puedes darte de baja en cualquier correo (consentimiento).</li>
            </ul>
          ),
        },
        {
          id: "clientes",
          title: "Datos de los clientes de tu tienda",
          body: (
            <>
              <p>
                Cuando alguien compra en una tienda o pide en un menú hecho con {brand}, sus datos (nombre, teléfono, correo, dirección
                de entrega y detalle del pedido) los trata <strong>el negocio como responsable</strong>. {brand} actúa como{" "}
                <strong>encargado del tratamiento</strong>: guarda esos datos y los usa solo para que el negocio reciba y gestione el
                pedido, enviar las confirmaciones y mantener la seguridad.
              </p>
              <p>
                Si eres cliente de una tienda y quieres ejercer tus derechos, escribe primero al negocio. Si no logras contactarlo,
                escríbenos y te ayudamos.
              </p>
            </>
          ),
        },
        {
          id: "compartir",
          title: "Con quién los compartimos",
          body: (
            <>
              <p>No vendemos tus datos. Solo los compartimos con proveedores que necesitamos para operar, bajo contratos de confidencialidad:</p>
              <ul>
                <li>Alojamiento en la nube, bases de datos y almacenamiento de archivos.</li>
                <li>Envío de correos y notificaciones.</li>
                <li>Pasarelas de pago (por ejemplo PayPal y Payphone) y registradores de dominios.</li>
                <li>Autoridades, cuando una ley u orden judicial lo exija.</li>
              </ul>
              <p>
                Algunos de estos proveedores están fuera del Ecuador. En esos casos exigimos garantías adecuadas de protección conforme a
                la LOPDP.
              </p>
            </>
          ),
        },
        {
          id: "conservacion",
          title: "Cuánto tiempo los guardamos",
          body: (
            <p>
              Mientras tu cuenta esté activa y hasta 30 días después de cancelarla, salvo los datos que la ley nos obligue a conservar
              por más tiempo (por ejemplo, la información contable y tributaria). Después los eliminamos o anonimizamos.
            </p>
          ),
        },
        {
          id: "seguridad",
          title: "Seguridad",
          body: (
            <p>
              Usamos conexiones cifradas (HTTPS), contraseñas y credenciales de pago cifradas, control de acceso por roles y registros de
              auditoría. Ningún sistema es infalible: si ocurre una vulneración que afecte tus datos, te avisaremos y lo comunicaremos a
              la autoridad según la ley.
            </p>
          ),
        },
        {
          id: "derechos",
          title: "Tus derechos",
          body: (
            <>
              <p>
                Puedes pedir acceso, rectificación, actualización, eliminación, oposición, portabilidad y suspensión del tratamiento de tus
                datos, y retirar tu consentimiento cuando sea la base del tratamiento. Escríbenos a{" "}
                <a href={`mailto:${email}`} className="underline">{email}</a> desde el correo de tu cuenta; respondemos en un máximo de 15 días.
              </p>
              <p>Si no estás conforme con nuestra respuesta, puedes acudir a la Superintendencia de Protección de Datos Personales.</p>
            </>
          ),
        },
        {
          id: "cookies",
          title: "Cookies y almacenamiento local",
          body: (
            <>
              <p>Usamos cookies y almacenamiento del navegador solo para que el servicio funcione:</p>
              <ul>
                <li><strong>Sesión:</strong> mantienen tu sesión iniciada en el panel de forma segura.</li>
                <li><strong>Carrito:</strong> en las tiendas, recuerdan los productos que agregaste hasta que compres.</li>
                <li><strong>Preferencias:</strong> recuerdan ajustes del panel, como el sonido de los pedidos o si ya viste el recorrido del editor.</li>
              </ul>
              <p>
                Hoy no usamos cookies de publicidad. Si en el futuro agregamos herramientas de analítica o publicidad, actualizaremos esta
                sección y te pediremos consentimiento cuando corresponda. Puedes borrar las cookies desde tu navegador, aunque eso cerrará tu sesión.
              </p>
            </>
          ),
        },
        {
          id: "menores",
          title: "Menores de edad",
          body: <p>{brand} no está dirigido a menores de 18 años y no creamos cuentas para ellos a sabiendas.</p>,
        },
        {
          id: "cambios",
          title: "Cambios a esta política",
          body: (
            <p>
              Si cambiamos esta política de forma importante, te avisaremos por correo o en el panel antes de que el cambio entre en
              vigor. La fecha de la última actualización aparece al inicio.
            </p>
          ),
        },
      ]}
    />
  );
}
