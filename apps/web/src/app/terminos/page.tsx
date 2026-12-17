import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/landing/legal-page";
import { SITE_URL } from "@/components/landing/site";
import { LEGAL, LEGAL_IS_DRAFT } from "@/lib/legal";

export const metadata: Metadata = {
  title: { absolute: "Términos y condiciones | Klibix" },
  description: "Condiciones de uso de Klibix: planes, pagos, cancelación, tu tienda online y tus responsabilidades como vendedor.",
  alternates: { canonical: `${SITE_URL}/terminos` },
  // Sin datos reales de la empresa es un borrador: que Google no lo indexe.
  robots: { index: !LEGAL_IS_DRAFT, follow: true },
};

export default function TerminosPage() {
  const { brand, address, city, email, trialDays } = LEGAL;
  return (
    <LegalPage
      title="Términos y condiciones"
      intro={
        <>
          <p>
            Estos términos regulan el uso de {brand} (klibix.com, el panel, la app y los sitios, tiendas y menús que se publican con
            ella), un servicio con domicilio en {address} (“{brand}”, “nosotros”).
          </p>
          <p>
            Al crear una cuenta o usar el servicio aceptas estos términos y la <Link href="/privacidad" className="underline">Política de privacidad</Link>.
            Si usas {brand} en nombre de un negocio, declaras que puedes aceptarlos en su nombre.
          </p>
        </>
      }
      sections={[
        {
          id: "servicio",
          title: "El servicio",
          body: (
            <p>
              {brand} es una plataforma para crear y administrar páginas web, tiendas online (Klibix Shop) y menús digitales con
              pedidos (Klibix Food). Incluye un editor, un panel de gestión, alojamiento, subdominio, conexión de dominio propio e
              integración con pasarelas de pago de terceros. Las funciones disponibles dependen del plan contratado.
            </p>
          ),
        },
        {
          id: "cuenta",
          title: "Tu cuenta",
          body: (
            <ul>
              <li>Debes ser mayor de edad y dar datos verdaderos y actualizados.</li>
              <li>Eres responsable de lo que pase con tu cuenta y de mantener tu contraseña en secreto. Avísanos de inmediato si sospechas un acceso no autorizado.</li>
              <li>Puedes invitar a otras personas a tu negocio; tú respondes por lo que hagan con los permisos que les des.</li>
            </ul>
          ),
        },
        {
          id: "planes",
          title: "Prueba gratis, planes y pagos",
          body: (
            <ul>
              <li>Puedes probar {brand} gratis durante {trialDays} días sin ingresar una tarjeta. Al terminar la prueba, necesitas un plan pagado para seguir publicando.</li>
              <li>Los precios están en dólares de los Estados Unidos (USD) e incluyen o detallan los impuestos según la ley ecuatoriana. Cada período se paga por adelantado.</li>
              <li>Si un período vence sin pago, podemos pausar la publicación de tus sitios hasta que regularices. Tus datos se conservan según la sección “Cancelación”.</li>
              <li>Podemos cambiar los precios avisándote con al menos 30 días de anticipación; el cambio aplica desde tu siguiente período.</li>
              <li>Los dominios que compres a través de {brand} se pagan aparte, se registran a tu nombre o al de tu negocio y no son reembolsables una vez registrados.</li>
            </ul>
          ),
        },
        {
          id: "cancelacion",
          title: "Cancelación y reembolsos",
          body: (
            <>
              <p>
                Puedes cancelar tu plan en cualquier momento desde el panel. La cancelación evita el siguiente cobro y tu plan sigue
                activo hasta el final del período pagado. No hacemos reembolsos proporcionales por períodos ya iniciados, salvo cuando
                la ley lo exija o cuando el servicio no haya funcionado por una causa atribuible a nosotros.
              </p>
              <p>
                Tras la cancelación o el vencimiento conservamos tu contenido durante 30 días para que puedas reactivarlo o pedirnos una
                copia. Pasado ese plazo podemos eliminarlo de forma definitiva.
              </p>
            </>
          ),
        },
        {
          id: "tu-tienda",
          title: "Tu tienda y tus ventas",
          body: (
            <>
              <p>
                Cuando vendes con {brand}, <strong>tú eres el vendedor</strong>. {brand} provee la herramienta, pero no es parte de la
                compraventa entre tu negocio y tus clientes.
              </p>
              <ul>
                <li>Eres responsable de tus productos, precios, stock, envíos, cambios, devoluciones, garantías y de atender a tus clientes, conforme a la Ley Orgánica de Defensa del Consumidor.</li>
                <li>Eres responsable de emitir tus comprobantes de venta y cumplir tus obligaciones tributarias ante el SRI.</li>
                <li>Los cobros en línea se hacen con tus propias cuentas de PayPal, Payphone u otras pasarelas: el dinero va directo a ti y {brand} no lo recibe ni lo retiene. Cada pasarela aplica sus propios términos y comisiones.</li>
                <li>Debes publicar en tu tienda tus datos de contacto y tus políticas de envío, cambios y devoluciones.</li>
                <li>Los datos de tus clientes son tuyos: los tratamos por tu cuenta, como se explica en la <Link href="/privacidad" className="underline">Política de privacidad</Link>, y tú debes usarlos conforme a la ley.</li>
              </ul>
            </>
          ),
        },
        {
          id: "uso",
          title: "Uso permitido",
          body: (
            <>
              <p>No puedes usar {brand} para:</p>
              <ul>
                <li>Vender productos o servicios ilegales, falsificados, robados o que requieran permisos que no tienes.</li>
                <li>Publicar contenido que infrinja derechos de autor o marcas de terceros, o que sea fraudulento, engañoso, difamatorio, violento o sexual con menores.</li>
                <li>Suplantar a otra persona o empresa, hacer phishing o recolectar datos sin consentimiento.</li>
                <li>Enviar spam, distribuir software malicioso o intentar vulnerar la plataforma o las cuentas de otros.</li>
              </ul>
              <p>Si detectamos un uso así, podemos retirar el contenido o suspender la cuenta, avisándote cuando sea posible.</p>
            </>
          ),
        },
        {
          id: "contenido",
          title: "Tu contenido y nuestra propiedad intelectual",
          body: (
            <>
              <p>
                Tu contenido (textos, imágenes, productos, logos) sigue siendo tuyo. Nos das permiso para alojarlo, copiarlo y mostrarlo
                solo en la medida necesaria para prestarte el servicio.
              </p>
              <p>
                La plataforma, el editor, las plantillas y la marca {brand} son nuestros. Puedes usar las plantillas dentro de {brand}
                para tus sitios, pero no copiarlas ni revenderlas fuera de la plataforma.
              </p>
            </>
          ),
        },
        {
          id: "disponibilidad",
          title: "Disponibilidad del servicio",
          body: (
            <p>
              Trabajamos para que {brand} esté disponible siempre, pero puede haber interrupciones por mantenimiento, fallas de
              proveedores o causas fuera de nuestro control. Hacemos respaldos periódicos, pero te recomendamos guardar tu propia copia
              de la información importante de tu negocio.
            </p>
          ),
        },
        {
          id: "responsabilidad",
          title: "Limitación de responsabilidad",
          body: (
            <p>
              En la medida que permita la ley, {brand} no responde por ventas perdidas, lucro cesante ni daños indirectos, ni por
              problemas causados por pasarelas de pago, proveedores de dominio u otros servicios de terceros. Nuestra responsabilidad
              total frente a ti se limita a lo que nos hayas pagado en los 12 meses anteriores al hecho que la origine.
            </p>
          ),
        },
        {
          id: "cambios",
          title: "Cambios a estos términos",
          body: (
            <p>
              Podemos actualizar estos términos. Si el cambio es importante, te avisaremos por correo o en el panel con al menos 15 días
              de anticipación. Si sigues usando {brand} después de esa fecha, aceptas la nueva versión.
            </p>
          ),
        },
        {
          id: "ley",
          title: "Ley aplicable y contacto",
          body: (
            <p>
              Estos términos se rigen por las leyes de la República del Ecuador. Cualquier controversia se intentará resolver primero
              de buena fe; si no es posible, la resolverán los jueces competentes de {city}. Para cualquier consulta escríbenos a{" "}
              <a href={`mailto:${email}`} className="underline">{email}</a>.
            </p>
          ),
        },
      ]}
    />
  );
}
