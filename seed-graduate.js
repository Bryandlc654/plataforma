require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();

const IMG = {
  // Se sirven desde apps/web/public: la web debe estar desplegada antes de ejecutar este seed.
  heroCutout: "https://klibix.com/images/templates/graduate/hero-estudiante.webp",
  logoClaro: "https://klibix.com/images/templates/graduate/logo-claro.webp",
  flagEcuador: "https://klibix.com/images/templates/graduate/bandera-ecuador.webp",
  heroBg: "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?q=80&w=2070&auto=format&fit=crop",
  cardAgency: "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=600&auto=format&fit=crop",
  cardEcom: "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?q=80&w=600&auto=format&fit=crop",
  cardCreative: "https://images.unsplash.com/photo-1552581234-26160f608093?q=80&w=600&auto=format&fit=crop",
  aboutMain: "https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
  aboutSecondary: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
  avatar1: "https://i.pravatar.cc/150?img=32",
  avatar2: "https://i.pravatar.cc/150?img=11",
  avatar3: "https://i.pravatar.cc/150?img=47",
};

const tpl = {
  name: "Academia Graduate",
  description: "Agencia y academia de marketing digital con hero cinematografico, grilla bento de servicios, cursos, muro de testimonios y tarjeta de WhatsApp.",
  category: "Agencias y Marketing",
  pages: [
    {
      name: "Inicio", slug: "home", path: "/", isDefault: true, sortOrder: 0,
      blocks: [
        { type: "header", content: {
          variant: "graduate",
          brand: "Graduate.",
          brandInitial: "g",
          brandUrl: "#inicio",
          headerStyle: "barra",
          topbarPhone: "+593 96 731 8085",
          topbarEmail: "info@graduate.ec",
          topbarSocials: [
            { icon: "fa-brands fa-facebook-f", url: "#" },
            { icon: "fa-brands fa-instagram", url: "#" },
            { icon: "fa-brands fa-tiktok", url: "#" },
          ],
          links: [
            { label: "Inicio", url: "#inicio" },
            { label: "Sobre Graduate", url: "/nosotros" },
            { label: "Cursos", url: "/cursos" },
            { label: "Contacto", url: "#contacto" },
          ],
          ctaText: "Inscríbete aquí",
          ctaUrl: "#contacto",
        }, sortOrder: 0 },

        { type: "hero", content: {
          variant: "graduate",
          heroStyle: "certificaciones",
          // Foto normal dentro del círculo. Con un PNG sin fondo en heroCutoutImage, la persona sobresale del círculo.
          heroImage: IMG.cardAgency,
          heroCutoutImage: IMG.heroCutout,
          tag: "¡Impulsa tu futuro!",
          titleLine1: "Certificaciones en",
          titleHighlight: "Marketing y",
          titleLine2: "Tecnología",
          studentsValue: "+200",
          studentsLabel: "Estudiantes",
          primaryButtonText: "Inscríbete ahora",
          primaryButtonUrl: "#contacto",
          secondaryButtonText: "Ver cursos",
          secondaryButtonUrl: "/cursos",
          badgeIcon: "fa-solid fa-graduation-cap",
          badgeValue: "3",
          badgeLabel: "Certificaciones",
          countryImage: IMG.flagEcuador,
          countryValue: "100%",
          countryLabel: "Ecuatorianos",
          marqueeText: "Marketing, Ads, Diseño, Tecnología, Contenido",
          scrollUrl: "#academia",
        }, sortOrder: 1 },

        { type: "clients", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          clientsEyebrow: "Formación de calidad",
          clientsHeadline: "Con respaldo oficial y alianzas estratégicas",
          clientsButtonText: "Más sobre nosotros",
          clientsButtonUrl: "/nosotros",
          clients: [
            {
              image: "https://placehold.co/200x80/ffffff/6b7280?text=Graduate",
              alt: "Graduate"
            },
            {
              image: "https://placehold.co/200x80/ffffff/6b7280?text=Meta Ads",
              alt: "Meta Ads"
            },
            {
              image: "https://placehold.co/200x80/ffffff/6b7280?text=E-commerce",
              alt: "E-commerce"
            },
            {
              image: "https://placehold.co/200x80/ffffff/6b7280?text=IA",
              alt: "Inteligencia Artificial"
            }
          ]
        }, sortOrder: 2 },

        { type: "features", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          coursesEyebrow: "Nuestros cursos",
          coursesTitle: "Cursos Certificados con Aval Oficial",
          coursesButtonText: "Ver cursos",
          coursesButtonUrl: "/cursos",
          courses: [
            {
              image: "",
              duration: "80 horas",
              title: "Curso completo de marketing digital",
              labelPresencial: "Presencial",
              pricePresencial: "$ 350.00 + IVA",
              labelOnline: "Online",
              priceOnline: "$ 175.00 + IVA",
              note: "Incluye Certificación",
              buttonText: "Inscríbete aquí",
              buttonUrl: "#contacto"
            },
            {
              image: "",
              duration: "30 horas",
              title: "Curso de especialización en ADS",
              labelPresencial: "Presencial",
              pricePresencial: "$ 475.00 + IVA",
              labelOnline: "Online",
              priceOnline: "$ 250.00 + IVA",
              note: "Incluye Certificación",
              buttonText: "Inscríbete aquí",
              buttonUrl: "#contacto"
            },
            {
              image: "",
              duration: "40 horas",
              title: "Curso de creación y diseño de páginas web",
              labelPresencial: "Presencial",
              pricePresencial: "$ 450.00 + IVA",
              labelOnline: "Online",
              priceOnline: "$ 250.00 + IVA",
              note: "Incluye Certificación",
              buttonText: "Inscríbete aquí",
              buttonUrl: "#contacto"
            }
          ]
        }, sortOrder: 3 },

        { type: "services", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          promoIcon: "fa-solid fa-user-graduate",
          promoEyebrow: "Potencia tu talento",
          promoTitle: "Con nuestras capacitaciones certificadas",
          promoButtonText: "Ver capacitaciones",
          promoButtonUrl: "/cursos",
          offers: [
            {
              eyebrow: "Oferta",
              title: "Inscríbete con un amigo y obtén un descuento en tu matrícula",
              value: "25%",
              valueLabel: "de descuento",
              buttonText: "Inscríbete aquí",
              buttonUrl: "#contacto",
              image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=1200&auto=format&fit=crop"
            },
            {
              eyebrow: "Oferta",
              title: "Descuentos especiales para grupos empresariales ¡Capacita a tu equipo ahora!",
              value: "35%",
              valueLabel: "de descuento",
              buttonText: "Inscríbete aquí",
              buttonUrl: "#contacto",
              image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=1200&auto=format&fit=crop"
            }
          ]
        }, sortOrder: 4 },

        { type: "about", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          mainImage: "https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
          mainImageAlt: "Estudiantes de Graduate",
          secondaryImage: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
          secondaryImageAlt: "Entrega de certificados",
          aboutStats: [
            {
              value: "+5",
              label: "Años de Experiencia"
            },
            {
              value: "+4",
              label: "Cursos y Capacitaciones"
            }
          ],
          aboutEyebrow: "Reconocidos a nivel nacional",
          aboutHeadline: "Impulsando tu futuro con formación certificada",
          aboutText: "Somos una academia respaldada por el Ministerio del Trabajo y en alianza con empresas privadas reguladas por el Ministerio de Educación.",
          aboutItems: [
            {
              icon: "fa-solid fa-award",
              title: "Certificaciones",
              desc: "Avaladas por el Ministerio del Trabajo y Educación"
            },
            {
              icon: "fa-regular fa-building",
              title: "Convenios",
              desc: "Con empresas líderes para potenciar tu empleabilidad"
            }
          ],
          aboutButtonText: "Más sobre nosotros",
          aboutButtonUrl: "/nosotros",
          studentsValue: "+200",
          studentsLabel: "Estudiantes"
        }, sortOrder: 5 },

        { type: "testimonials", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          testiPill: "Testimonios",
          testiHeadline: "Historias de Éxito: Nuestra Mejor Garantía",
          testimonials: [
            {
              quote: "Antes sentía que gastaba dinero en redes sociales sin ver retorno. Desde que aplicaron su estrategia y tomé su taller de ventas, nuestra facturación en la tienda física creció un 40% en apenas dos meses.",
              name: "María Fernanda L.",
              role: "Dueña de Boutique (Quito)",
              avatar: "https://i.pravatar.cc/150?img=32"
            },
            {
              quote: "El curso de Meta Ads fue un antes y un después. Por fin entiendo cómo funciona el Pixel y mis campañas ahora sí son rentables.",
              name: "Carlos M.",
              role: "Emprendedor E-commerce",
              avatar: "https://i.pravatar.cc/150?img=11"
            },
            {
              quote: "La paciencia y el conocimiento del equipo Graduate es increíble. Nuestra clínica dental duplicó sus pacientes en 3 meses.",
              name: "Dra. Andrea V.",
              role: "Centro Odontológico",
              avatar: "https://i.pravatar.cc/150?img=47"
            }
          ],
          videoImage: "",
          videoUrl: "",
          resultStats: [
            {
              value: "+200",
              label: "Estudiantes"
            },
            {
              value: "+50",
              label: "Empresas capacitadas"
            },
            {
              value: "+5",
              label: "Años de Experiencia"
            },
            {
              value: "100%",
              label: "De satisfacción"
            }
          ]
        }, sortOrder: 6 },

        { type: "gallery", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          blogEyebrow: "Nuestro Blog",
          blogTitle: "Descubre, Aprende y Crece",
          posts: [
            {
              title: "Certificaciones Avaladas: Tu Pasaporte al Éxito",
              desc: "Descubre cómo nuestras certificaciones reconocidas por el Ministerio del Trabajo y la SENESCYT pueden impulsar tu carrera y abrir nuevas oportunidades.",
              image: "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?q=80&w=800&auto=format&fit=crop",
              linkText: "Ver artículo",
              url: "/blog"
            },
            {
              title: "Capacita a Tu Equipo y Potencia Resultados",
              desc: "Conoce los beneficios de nuestras capacitaciones para grupos empresariales y cómo mejorar el rendimiento de tu equipo con formación de calidad.",
              image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop",
              linkText: "Ver artículo",
              url: "/blog"
            },
            {
              title: "Cursos Actualizados para el Mundo Laboral",
              desc: "Explora nuestros cursos diseñados por profesionales del sector y mantente a la vanguardia con conocimientos clave para el mercado actual.",
              image: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=800&auto=format&fit=crop",
              linkText: "Ver artículo",
              url: "/blog"
            }
          ]
        }, sortOrder: 7 },

        { type: "cta", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          ctaHeadline: "¡Da el siguiente paso en tu crecimiento profesional!",
          ctaButtonText: "Inscríbete aquí",
          ctaButtonUrl: "#contacto",
          ctaBackground: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=1200&auto=format&fit=crop",
          ctaImage: ""
        }, sortOrder: 8 },

        { type: "footer", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          brand: "Graduate.",
          brandUrl: "/",
          footerLogo: IMG.logoClaro,
          footerText: "Somos una academia respaldada por el Ministerio del Trabajo y en alianza con empresas privadas reguladas por el Ministerio de Educación.",
          socials: [
            {
              icon: "fa-brands fa-facebook-f",
              url: "#"
            },
            {
              icon: "fa-brands fa-instagram",
              url: "#"
            },
            {
              icon: "fa-brands fa-tiktok",
              url: "#"
            }
          ],
          menuTitle: "Menú",
          navLinks: [
            {
              label: "Inicio",
              url: "#inicio"
            },
            {
              label: "Sobre Graduate",
              url: "/nosotros"
            },
            {
              label: "Cursos",
              url: "/cursos"
            },
            { label: "Blog", url: "/blog" },
            {
              label: "Contáctanos",
              url: "#contacto"
            }
          ],
          companyTitle: "La empresa",
          legalLinks: [
            {
              label: "Políticas de privacidad",
              url: "#"
            },
            {
              label: "Términos y condiciones",
              url: "#"
            }
          ],
          contactHeading: "Contáctanos",
          phone: "+593 96 731 8085",
          phoneTel: "+593967318085",
          locationTitle: "Sto. Domingo de los Tsáchilas",
          locationSub: "Av. Río Leila",
          email: "info@graduate.ec",
          copyright: "Copyright © graduate.ec | Todos los derechos reservados"
        }, sortOrder: 9 },
      ]
    },
    {
      name: "Nosotros", slug: "nosotros", path: "/nosotros", isDefault: false, sortOrder: 1,
      blocks: [
        { type: "header", content: {
          variant: "graduate",
          brand: "Graduate.",
          brandInitial: "g",
          brandUrl: "/",
          headerStyle: "barra",
          topbarPhone: "+593 96 731 8085",
          topbarEmail: "info@graduate.ec",
          topbarSocials: [
            { icon: "fa-brands fa-facebook-f", url: "#" },
            { icon: "fa-brands fa-instagram", url: "#" },
            { icon: "fa-brands fa-tiktok", url: "#" },
          ],
          links: [
            { label: "Inicio", url: "/" },
            { label: "Sobre Graduate", url: "/nosotros" },
            { label: "Cursos", url: "/cursos" },
            { label: "Contacto", url: "/#contacto" },
          ],
          ctaText: "Inscríbete aquí",
          ctaUrl: "/#contacto",
        }, sortOrder: 0 },

        { type: "hero", content: {
          variant: "graduate",
          heroStyle: "intro",
          backgroundImage: IMG.heroBg,
          tag: "Quiénes Somos",
          titleLine1: "Más que una",
          titleHighlight: "Agencia",
          titleLine2: "somos tu equipo.",
          subtitle: "Somos una comunidad de estrategas, creativos y docentes obsesionados con resultados. Acompañamos a emprendedores y empresas ecuatorianas a crecer con marketing digital y educación práctica.",
          primaryButtonText: "Conoce al equipo",
          primaryButtonUrl: "#equipo",
          secondaryButtonText: "Hablemos",
          secondaryButtonUrl: "#contacto",
          badgeIcon: "fa-solid fa-user-group",
          badgeLabel: "Comunidad",
          badgeValue: "+500 Marcas",
        }, sortOrder: 1 },

        { type: "stats", content: {
          variant: "graduate",
          items: [
            { icon: "fa-solid fa-medal", value: "+5", label: "Años de experiencia", color: "text-[#fa7202]" },
            { icon: "fa-solid fa-rocket", value: "+500", label: "Marcas impulsadas", color: "text-[#21b1fe]" },
            { icon: "fa-solid fa-arrow-trend-up", value: "40%", label: "Crecimiento promedio", color: "text-[#7dd958]" },
            { icon: "fa-solid fa-headset", value: "24/7", label: "Acompañamiento", color: "text-[#2d2e81]" },
          ],
        }, sortOrder: 2 },

        { type: "timeline", content: {
          variant: "graduate",
          timelineEyebrow: "Nuestra Historia",
          timelineEyebrowIcon: "fa-solid fa-route",
          timelineTitleLine1: "El camino que nos ha",
          timelineHighlight: "traído aquí.",
          items: [
            { year: "2019", icon: "fa-solid fa-lightbulb", color: "text-[#fa7202]", borderColor: "border-[#fa7202]", title: "El inicio", desc: "Nacemos como un pequeño estudio de redes sociales para negocios locales de Quito." },
            { year: "2021", icon: "fa-solid fa-users", color: "text-[#21b1fe]", borderColor: "border-[#21b1fe]", title: "Primer gran equipo", desc: "Sumamos estrategas, creativos y community managers. Superamos los 100 clientes activos." },
            { year: "2023", icon: "fa-solid fa-graduation-cap", color: "text-[#7dd958]", borderColor: "border-[#7dd958]", title: "Nace la Academia", desc: "Lanzamos los primeros cursos de Meta Ads y marketing digital con metodología 100% práctica." },
            { year: "2026", icon: "fa-solid fa-rocket", color: "text-[#2d2e81]", borderColor: "border-[#2d2e81]", title: "Hoy, hacia el futuro", desc: "Una comunidad de +500 marcas y miles de alumnos creciendo junto a nosotros." },
          ],
        }, sortOrder: 3 },

        { type: "team", content: {
          variant: "graduate",
          teamEyebrow: "Conócenos",
          teamTitleLine1: "El talento detrás de",
          teamTitleHighlight: "Graduate.",
          members: [
            { name: "Alejandro Flores", role: "Fundador & CEO", image: "https://i.pravatar.cc/200?img=68", roleColor: "text-[#fa7202]", socials: [{ icon: "fa-brands fa-linkedin-in", url: "#" }, { icon: "fa-brands fa-instagram", url: "#" }] },
            { name: "Valentina Paz", role: "Directora Creativa", image: "https://i.pravatar.cc/200?img=47", roleColor: "text-[#21b1fe]", socials: [{ icon: "fa-brands fa-linkedin-in", url: "#" }, { icon: "fa-brands fa-x-twitter", url: "#" }] },
            { name: "Mateo Andrade", role: "Estratega Meta Ads", image: "https://i.pravatar.cc/200?img=59", roleColor: "text-[#7dd958]", socials: [{ icon: "fa-brands fa-linkedin-in", url: "#" }, { icon: "fa-brands fa-tiktok", url: "#" }] },
            { name: "Camila Ruiz", role: "Head de Academia", image: "https://i.pravatar.cc/200?img=45", roleColor: "text-[#2d2e81]", socials: [{ icon: "fa-brands fa-linkedin-in", url: "#" }, { icon: "fa-brands fa-instagram", url: "#" }] },
          ],
        }, sortOrder: 4 },

        { type: "services", content: {
          variant: "graduate",
          servicesEyebrow: "Lo que nos define",
          servicesEyebrowIcon: "fa-solid fa-gem",
          servicesTitleLine1: "Principios que nos",
          servicesTitleLine2: "guían",
          servicesHighlight: "cada día",
          servicesSubtitle: "Más que una agencia, somos socios estratégicos de tu crecimiento. Estos son los valores que practicamos con cada cliente y estudiante.",
          cards: [
            {
              colSpan: "lg:col-span-2",
              dark: false,
              icon: "fa-solid fa-scale-balanced",
              iconBg: "from-[#2d2e81] to-blue-600",
              iconShadow: "shadow-blue-500/30",
              title: "Transparencia Total",
              titleSize: "text-3xl",
              desc: "Reportes claros, sin tecnicismos y sin letra pequeña. Siempre sabrás qué hacemos, por qué lo hacemos y qué resultados obtiene tu inversión.",
              blob: "from-blue-100",
              checks: ["Reportes mensuales", "Costos claros", "Comunicación directa"],
            },
            {
              icon: "fa-solid fa-lightbulb",
              iconBg: "from-[#fa7202] to-[#ffb347]",
              iconShadow: "shadow-orange-500/30",
              title: "Innovación Constante",
              titleSize: "text-2xl",
              desc: "Nos mantenemos al día con cada cambio de algoritmo y nueva tendencia para que tu marca siempre esté un paso adelante.",
              blob: "from-orange-100",
              linkColor: "text-[#fa7202]",
              linkText: "Nuestros valores",
              linkUrl: "#servicios",
            },
            {
              icon: "fa-solid fa-chart-line",
              iconBg: "from-[#21b1fe] to-sky-400",
              iconShadow: "shadow-sky-500/30",
              title: "Resultados Medibles",
              titleSize: "text-2xl",
              desc: "No trabajamos con \"likes\". Nos importan las ventas, los leads y el ROI. Cada estrategia se mide y se optimiza con datos reales.",
              blob: "from-sky-100",
              linkColor: "text-[#21b1fe]",
              linkText: "Conoce al equipo",
              linkUrl: "#equipo",
            },
            {
              colSpan: "lg:col-span-2",
              dark: true,
              badge: "Compromiso Graduate",
              icon: "fa-solid fa-graduation-cap",
              title: "Educación Continua",
              desc: "Creemos en tu autonomía: te enseñamos las estrategias que aplicamos para que tu equipo y tu marca crezcan incluso después de terminar la relación de servicio.",
              buttonText: "Conocer la Academia",
              buttonUrl: "/#academia",
            },
          ],
        }, sortOrder: 5 },

        { type: "cta", content: {
          variant: "graduate",
          ctaBadge: "Comunidad Abierta",
          ctaTitleLine1: "Sé parte de la",
          ctaHighlight: "comunidad Graduate.",
          ctaSubtitle: "Digitaliza y promociona tu negocio hoy mismo. No dejes que tu competencia se quede con los clientes que te buscan.",
          cardTitle: "Hablemos ahora",
          cardSubtitle: "Te asesoramos sin compromiso sobre la mejor estrategia para ti.",
          whatsappButtonText: "Iniciar chat",
          whatsappNumber: "593000000000",
        }, sortOrder: 6 },

        { type: "footer", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          brand: "Graduate.",
          brandUrl: "/",
          footerLogo: IMG.logoClaro,
          footerText: "Somos una academia respaldada por el Ministerio del Trabajo y en alianza con empresas privadas reguladas por el Ministerio de Educación.",
          socials: [
            {
              icon: "fa-brands fa-facebook-f",
              url: "#"
            },
            {
              icon: "fa-brands fa-instagram",
              url: "#"
            },
            {
              icon: "fa-brands fa-tiktok",
              url: "#"
            }
          ],
          menuTitle: "Menú",
          navLinks: [
            {
              label: "Inicio",
              url: "/"
            },
            {
              label: "Sobre Graduate",
              url: "/nosotros"
            },
            {
              label: "Cursos",
              url: "/cursos"
            },
            { label: "Blog", url: "/blog" },
            {
              label: "Contáctanos",
              url: "/#contacto"
            }
          ],
          companyTitle: "La empresa",
          legalLinks: [
            {
              label: "Políticas de privacidad",
              url: "#"
            },
            {
              label: "Términos y condiciones",
              url: "#"
            }
          ],
          contactHeading: "Contáctanos",
          phone: "+593 96 731 8085",
          phoneTel: "+593967318085",
          locationTitle: "Sto. Domingo de los Tsáchilas",
          locationSub: "Av. Río Leila",
          email: "info@graduate.ec",
          copyright: "Copyright © graduate.ec | Todos los derechos reservados"
        }, sortOrder: 7 },
      ]
    },
    {
      name: "Cursos", slug: "cursos", path: "/cursos", isDefault: false, sortOrder: 2,
      blocks: [
        { type: "header", content: {
          variant: "graduate",
          brand: "Graduate.",
          brandInitial: "g",
          brandUrl: "/",
          headerStyle: "barra",
          topbarPhone: "+593 96 731 8085",
          topbarEmail: "info@graduate.ec",
          topbarSocials: [
            { icon: "fa-brands fa-facebook-f", url: "#" },
            { icon: "fa-brands fa-instagram", url: "#" },
            { icon: "fa-brands fa-tiktok", url: "#" },
          ],
          links: [
            { label: "Inicio", url: "/" },
            { label: "Sobre Graduate", url: "/nosotros" },
            { label: "Cursos", url: "/cursos" },
            { label: "Contacto", url: "/#contacto" },
          ],
          ctaText: "Inscríbete aquí",
          ctaUrl: "/#contacto",
        }, sortOrder: 0 },

        { type: "hero", content: {
          variant: "graduate",
          heroStyle: "intro",
          backgroundImage: IMG.heroBg,
          tag: "Academia Graduate",
          titleLine1: "Capacítate y lleva tu",
          titleHighlight: "carrera digital",
          titleLine2: "al siguiente nivel.",
          subtitle: "Cursos 100% prácticos de publicidad, marketing digital y contenido. Aprende de expertos que escalan marcas reales en Ecuador, con mentoría y certificado.",
          primaryButtonText: "Ver todos los cursos",
          primaryButtonUrl: "#cursos",
          secondaryButtonText: "Hablemos",
          secondaryButtonUrl: "/#contacto",
          badgeIcon: "fa-solid fa-graduation-cap",
          badgeLabel: "Alumnos",
          badgeValue: "+500 Graduados",
        }, sortOrder: 1 },

        { type: "features", content: {
          variant: "graduate",
          academiaEyebrow: "Nuestra Formación",
          academiaEyebrowIcon: "fa-solid fa-graduation-cap",
          academiaTitleLine1: "Nuestros",
          academiaHighlight: "Cursos.",
          academiaRightText: "Metodología 100% práctica: después de cada clase aplicas lo aprendido en un caso real. Acceso a la comunidad, mentoría y certificado avalado.",
          academiaLinkText: "Ver todo el catálogo",
          academiaLinkUrl: "#cursos",
          courses: [
            {
              image: "https://placehold.co/600x400/f97316/white?text=Meta+Ads",
              badge: "Más solicitado",
              title: "Master en Meta Ads",
              desc: "Domina campañas rentables en Facebook e Instagram. Segmentación, Pixel y optimización real.",
              duration: "12 Horas",
              buttonText: "Inscríbete",
              buttonUrl: "#contacto",
            },
            {
              image: "https://placehold.co/600x400/2d2e81/white?text=Marketing+Digital",
              title: "Marketing Digital Ecuador",
              desc: "Aprende a vender con WhatsApp Business, contenido y la mejor estrategia para el mercado local.",
              duration: "16 Horas",
              buttonText: "Inscríbete",
              buttonUrl: "#contacto",
            },
            {
              image: "https://placehold.co/600x400/e86602/white?text=Contenido",
              title: "Estrategia de Contenido",
              desc: "Crea un plan de contenido infalible para vender con Reels, TikToks y posts de alto impacto.",
              duration: "10 Horas",
              buttonText: "Inscríbete",
              buttonUrl: "#contacto",
            },
          ],
        }, sortOrder: 2 },

        { type: "services", content: {
          variant: "graduate",
          servicesId: "cursos",
          servicesEyebrow: "Catálogo de Cursos",
          servicesEyebrowIcon: "fa-solid fa-graduation-cap",
          servicesTitleLine1: "Todos los",
          servicesTitleLine2: "programas,",
          servicesHighlight: "en un solo lugar",
          servicesSubtitle: "Elige el curso que impulse tu próximo nivel. Todos incluyen acceso a la comunidad y certificado de finalización.",
          cards: [
            {
              colSpan: "lg:col-span-2",
              dark: false,
              icon: "fa-solid fa-bullseye",
              iconBg: "from-[#2d2e81] to-blue-600",
              iconShadow: "shadow-blue-500/30",
              title: "Master en Meta Ads",
              titleSize: "text-3xl",
              desc: "El programa estrella de Graduate. Domina Facebook e Instagram Ads desde cero hasta escalar campañas rentables de 6 cifras con el Pixel y Audience Insights.",
              blob: "from-blue-100",
              checks: ["12 horas en vivo", "Meta Blueprint oficial", "Certificado", "Comunidad privada"],
              linkColor: "text-[#21b1fe]",
              linkText: "Inscribirme",
              linkUrl: "/#contacto",
            },
            {
              icon: "fa-solid fa-globe",
              iconBg: "from-[#fa7202] to-[#ffb347]",
              iconShadow: "shadow-orange-500/30",
              title: "Marketing Digital Ecuador",
              titleSize: "text-2xl",
              desc: "La estrategia completa pensada para el mercado local: WhatsApp Business, redes sociales, Google Maps y ventas directas.",
              blob: "from-orange-100",
              linkColor: "text-[#fa7202]",
              linkText: "Inscribirme",
              linkUrl: "/#contacto",
            },
            {
              icon: "fa-solid fa-pen-nib",
              iconBg: "from-[#21b1fe] to-sky-400",
              iconShadow: "shadow-sky-500/30",
              title: "Estrategia de Contenido",
              titleSize: "text-2xl",
              desc: "Aprende a crear Reels, TikToks y copywriting que convierten seguidores en clientes, con un calendario editorial listo para aplicar.",
              blob: "from-sky-100",
              linkColor: "text-[#21b1fe]",
              linkText: "Inscribirme",
              linkUrl: "/#contacto",
            },
            {
              colSpan: "lg:col-span-2",
              dark: true,
              badge: "Programa Premium",
              icon: "fa-solid fa-user-graduate",
              title: "Mentoría 1:1",
              desc: "Acompañamiento personalizado con un estratega de Graduate para hacer crecer tu propio negocio o el de tus clientes. Ideal para quienes buscan resultados a corto plazo.",
              buttonText: "Agendar mentoría",
              buttonUrl: "/#contacto",
            },
          ],
        }, sortOrder: 3 },

        { type: "cta", content: {
          variant: "graduate",
          ctaBadge: "Cupos Limitados",
          ctaTitleLine1: "Empieza a aprender",
          ctaHighlight: "hoy.",
          ctaSubtitle: "Únete a la comunidad de +500 graduados. Pregunta por los cupos disponibles y los descuentos de temporada.",
          cardTitle: "Reserva tu cupo",
          cardSubtitle: "Te contamos todo sobre los cursos y te ayudamos a elegir el ideal para ti.",
          whatsappButtonText: "Iniciar chat",
whatsappNumber: "593000000000",
        }, sortOrder: 7 },

        { type: "footer", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          brand: "Graduate.",
          brandUrl: "/",
          footerLogo: IMG.logoClaro,
          footerText: "Somos una academia respaldada por el Ministerio del Trabajo y en alianza con empresas privadas reguladas por el Ministerio de Educación.",
          socials: [
            {
              icon: "fa-brands fa-facebook-f",
              url: "#"
            },
            {
              icon: "fa-brands fa-instagram",
              url: "#"
            },
            {
              icon: "fa-brands fa-tiktok",
              url: "#"
            }
          ],
          menuTitle: "Menú",
          navLinks: [
            {
              label: "Inicio",
              url: "/"
            },
            {
              label: "Sobre Graduate",
              url: "/nosotros"
            },
            {
              label: "Cursos",
              url: "/cursos"
            },
            { label: "Blog", url: "/blog" },
            {
              label: "Contáctanos",
              url: "/#contacto"
            }
          ],
          companyTitle: "La empresa",
          legalLinks: [
            {
              label: "Políticas de privacidad",
              url: "#"
            },
            {
              label: "Términos y condiciones",
              url: "#"
            }
          ],
          contactHeading: "Contáctanos",
          phone: "+593 96 731 8085",
          phoneTel: "+593967318085",
          locationTitle: "Sto. Domingo de los Tsáchilas",
          locationSub: "Av. Río Leila",
          email: "info@graduate.ec",
          copyright: "Copyright © graduate.ec | Todos los derechos reservados"
        }, sortOrder: 5 },
      ]
    }
  ]
};

async function main() {
  console.log("Inyectando plantilla Academia Graduate con variante...");

  const existing = await p.template.findFirst({ where: { name: tpl.name } });
  if (existing) {
    console.log("Actualizando plantilla existente (se conserva el id para no romper vinculación de sitios)...");
  }

  let cat = await p.templateCategory.findUnique({ where: { slug: tpl.category.toLowerCase().replace(/\s+/g, "-") } });
  if (!cat) {
    cat = await p.templateCategory.create({
      data: {
        name: tpl.category,
        slug: tpl.category.toLowerCase().replace(/\s+/g, "-"),
        sortOrder: 0,
      },
    });
  }

  let template;
  if (existing) {
    // Solo se reemplazan las páginas de este seed: otras (p. ej. /404) se conservan.
    await p.templatePage.deleteMany({ where: { templateId: existing.id, path: { in: tpl.pages.map((page) => page.path) } } });
    template = await p.template.update({
      where: { id: existing.id },
      data: {
        name: tpl.name,
        description: tpl.description,
        categoryId: cat.id,
        isActive: true,
        tags: JSON.stringify([tpl.category.toLowerCase()]),
      },
    });
  } else {
    template = await p.template.create({
      data: {
        name: tpl.name,
        description: tpl.description,
        categoryId: cat.id,
        isActive: true,
        tags: JSON.stringify([tpl.category.toLowerCase()]),
      },
    });
  }

  for (const page of tpl.pages) {
    const tp = await p.templatePage.create({
      data: {
        templateId: template.id,
        name: page.name,
        slug: page.slug,
        path: page.path,
        isDefault: page.isDefault,
        sortOrder: page.sortOrder,
      },
    });

    if (page.blocks.length > 0) {
      await p.templateBlock.createMany({
        data: page.blocks.map((b) => ({
          templatePageId: tp.id,
          type: b.type,
          content: b.content,
          sortOrder: b.sortOrder,
        })),
      });
    }
  }

  console.log("Plantilla Academia Graduate variante a\u00f1adida exitosamente!");
  await p.$disconnect();
  process.exit(0);
}

main().catch(async (e) => {
  console.error(e);
  await p.$disconnect();
  process.exit(1);
});