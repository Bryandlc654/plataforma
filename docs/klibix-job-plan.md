# Klibix Job: plan de implementación en 4 fases

Klibix Job es el tercer producto de Klibix (junto a Shop y Food): un mercado de servicios donde
**freelancers** ofrecen su trabajo y **clientes** los contratan, al estilo de Freelancer.com.

Decisiones base:
- Una cuenta de Job es un tenant con `product = "job"` (reutiliza el registro, la sesión y el panel).
- La persona dentro del mercado es un `JobProfile` (uno por usuario) con el rol `freelancer` o `client`.
- Los datos del mercado (perfiles, proyectos, contratos) son globales, no se separan por tenant.
- Los documentos de identidad y de certificaciones se guardan como **archivos privados**: nunca se
  publica su URL; solo el dueño y el equipo de Klibix los abren a través del API.
- Sin prueba de 3 días: crear la cuenta de Job es gratis. Klibix cobra una comisión por contrato (fase 4).

## Estado de implementación

- **Fase 1: completa.** Cuentas, perfiles, certificaciones, identidad y cola de revisión del equipo.
- **Fase 2: completa.** Perfil público, directorio, proyectos, propuestas y proyectos guardados.
- **Fase 3: completa.** Mensajería, ofertas y contraofertas, contratos con hitos, aceptación de ambas partes, versiones, PDF y bloqueo de datos de contacto antes de contratar.
- **Fase 4: completa.** Pagos en garantía (PayPal/Payphone), entregas con archivos y aprobación automática, comisión, saldo y retiros, reseñas, disputas y métricas del administrador.

---

## Fase 1: cuentas, perfiles y verificación (esta entrega)

- Registro con el producto "Klibix Job" (`/register?product=job`).
- Primer ingreso: elegir rol, **freelancer** (con su categoría) o **cliente**.
- Perfil del freelancer: titular, categoría, habilidades, tarifa por hora, descripción, idiomas,
  ubicación y portafolio (enlaces).
- Perfil del cliente: nombre o empresa, descripción y ubicación.
- Certificaciones del freelancer: título, emisor, fechas, enlace de verificación y archivo (PDF o
  imagen). Cada una queda "En revisión" hasta que Klibix la apruebe o rechace.
- Verificación de identidad (clientes y freelancers): tipo y número de documento, país, foto del
  documento (frente y reverso) y selfie con el documento. El número se guarda cifrado.
- Correo verificado: ya ocurre con el código del registro; se muestra en el panel.
- Panel del administrador de Klibix: cola de verificaciones de identidad y certificaciones, ver los
  archivos, aprobar o rechazar con un motivo. La persona recibe un correo con el resultado.
- Insignias: "Correo verificado", "Identidad verificada", "N certificaciones verificadas".

## Fase 2: mercado (directorio y proyectos)

- Perfil público del freelancer (`/job/f/:slug`) y opción de publicarlo u ocultarlo.
- Directorio de freelancers con búsqueda por categoría, habilidad, tarifa, país y verificación.
- El cliente publica proyectos: título, descripción, categoría, habilidades, presupuesto (fijo o por
  hora), plazo y archivos adjuntos.
- Listado de proyectos para freelancers con filtros; guardar proyectos.
- Propuestas: el freelancer envía precio, plazo y carta; el cliente las compara, preselecciona o
  descarta. Solo un cliente con correo e identidad verificados puede publicar proyectos.

## Fase 3: contacto, negociación y contrato

- Mensajería interna entre cliente y freelancer (por proyecto o directa desde el perfil), con
  archivos adjuntos y avisos de mensajes nuevos.
- Ofertas y contraofertas de precio y plazo dentro de la conversación.
- Contrato: alcance, precio total, hitos (monto y fecha de cada uno), condiciones. Ambos lo aceptan
  dentro de la plataforma; queda versión y fecha de aceptación (PDF descargable).
- Estados del contrato: borrador, enviado, activo, en entrega, completado, cancelado.
- Bloqueo de datos de contacto en los mensajes antes de contratar (para que el trato quede en la
  plataforma).

## Fase 4: pagos, entregas y confianza

- Pago de hitos en garantía: el cliente deposita (PayPal o Payphone), Klibix retiene el dinero y lo
  libera al freelancer cuando el cliente aprueba la entrega.
- Entregas por hito con archivos, pedido de cambios y aprobación (se aprueba sola tras N días).
- Comisión de Klibix por contrato y saldo del freelancer con solicitud de retiro.
- Calificaciones y reseñas de ambos lados al cerrar un contrato.
- Disputas: el equipo de Klibix revisa la conversación y las entregas y decide.
- Notificaciones por correo y en el panel; reportes y métricas en el panel del administrador.
