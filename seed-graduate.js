require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const p = new PrismaClient();

const IMG = {
  // Se sirven desde apps/web/public: la web debe estar desplegada antes de ejecutar este seed.
  heroCutout: "https://klibix.com/images/templates/graduate/hero-estudiante.webp",
  logoClaro: "https://klibix.com/images/templates/graduate/logo-claro.webp",
  flagEcuador: "https://klibix.com/images/templates/graduate/bandera-ecuador.webp",
  classroom: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=2000&auto=format&fit=crop",
  students: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=2000&auto=format&fit=crop",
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
            { label: "Contacto", url: "/contacto" },
          ],
          ctaText: "Inscríbete aquí",
          ctaUrl: "/contacto",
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
          primaryButtonUrl: "/contacto",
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
              buttonUrl: "/contacto"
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
              buttonUrl: "/contacto"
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
              buttonUrl: "/contacto"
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
              buttonUrl: "/contacto",
              image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=1200&auto=format&fit=crop"
            },
            {
              eyebrow: "Oferta",
              title: "Descuentos especiales para grupos empresariales ¡Capacita a tu equipo ahora!",
              value: "35%",
              valueLabel: "de descuento",
              buttonText: "Inscríbete aquí",
              buttonUrl: "/contacto",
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
          ctaButtonUrl: "/contacto",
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
              url: "/contacto"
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
            { label: "Sobre Graduate", url: "/nosotros", active: true },
            { label: "Cursos", url: "/cursos" },
            { label: "Contacto", url: "/contacto" },
          ],
          ctaText: "Inscríbete aquí",
          ctaUrl: "/contacto",
        }, sortOrder: 0 },

        { type: "hero", content: {
          variant: "graduate",
          heroStyle: "pagina",
          pageTitle: "Sobre Nosotros",
          breadcrumbText: "Inicio",
          breadcrumbUrl: "/",
          pageBackground: IMG.classroom,
          bandImage: IMG.students,
          bandImageAlt: "Estudiantes de Graduate",
          badgeIcon: "fa-solid fa-graduation-cap",
          badgeValue: "3",
          badgeLabel: "Certificaciones",
          countryImage: IMG.flagEcuador,
          countryValue: "100%",
          countryLabel: "Ecuatorianos",
        }, sortOrder: 1 },

        { type: "about", content: {
          variant: "graduate",
          sectionStyle: "valores",
          aboutEyebrow: "Sobre Nosotros",
          aboutHeadline: "Formación de calidad con respaldo oficial",
          aboutText: "Somos una academia reconocida por el Ministerio del Trabajo y respaldada por instituciones de prestigio. Nuestros programas están diseñados para brindarte conocimientos actualizados y certificaciones con validez nacional e internacional. ¡Haz crecer tu futuro con nosotros!",
          valuesTitle: "Nuestros Valores, Nuestra Esencia",
          values: [
            { icon: "fa-solid fa-shield-halved", title: "Honestidad" },
            { icon: "fa-regular fa-lightbulb", title: "Innovación" },
            { icon: "fa-solid fa-award", title: "Excelencia" },
          ],
        }, sortOrder: 2 },

        { type: "clients", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          clientsEyebrow: "Formación de calidad",
          clientsHeadline: "Con respaldo oficial y alianzas estratégicas",
          clientsButtonText: "Más sobre nosotros",
          clientsButtonUrl: "#nosotros",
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
        }, sortOrder: 3 },

        { type: "about", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          mainImage: IMG.aboutMain,
          mainImageAlt: "Estudiantes de Graduate",
          secondaryImage: IMG.aboutSecondary,
          secondaryImageAlt: "Entrega de certificados",
          aboutStats: [
            { value: "+5", label: "Años de Experiencia" },
            { value: "+4", label: "Cursos y Capacitaciones" },
          ],
          aboutEyebrow: "Nuestra Misión y Visión",
          aboutHeadline: "Comprometidos con el Futuro",
          aboutText: "Trabajamos con pasión para formar profesionales altamente capacitados, impulsando el crecimiento personal y laboral.",
          aboutItems: [
            { icon: "fa-solid fa-bullseye", title: "Misión", desc: "Transformar la educación en el marco de los temas digitales en el Ecuador, brindando carreras, cursos y talleres 100% prácticos y de alto valor en conocimiento para nuestros estudiantes" },
            { icon: "fa-regular fa-eye", title: "Visión", desc: "Academia Graduate tiene como visión convertirse en un medio de educación certificado, brindando estrategias de alto valor y creando modelos de educación, únicas de nuestra marca." },
          ],
          aboutButtonText: "Más sobre nosotros",
          aboutButtonUrl: "/contacto",
          studentsValue: "+200",
          studentsLabel: "Estudiantes",
        }, sortOrder: 4 },

        { type: "cta", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          ctaHeadline: "¡Da el siguiente paso en tu crecimiento profesional!",
          ctaButtonText: "Inscríbete aquí",
          ctaButtonUrl: "/contacto",
          ctaBackground: IMG.classroom,
          ctaImage: IMG.heroCutout,
        }, sortOrder: 5 },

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
              url: "/contacto"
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
        }, sortOrder: 6 },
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
            { label: "Cursos", url: "/cursos", active: true },
            { label: "Contacto", url: "/contacto" },
          ],
          ctaText: "Inscríbete aquí",
          ctaUrl: "/contacto",
        }, sortOrder: 0 },

        { type: "hero", content: {
          variant: "graduate",
          heroStyle: "pagina",
          pageTitle: "Cursos",
          breadcrumbText: "Inicio",
          breadcrumbUrl: "/",
          pageBackground: IMG.classroom,
        }, sortOrder: 1 },

        { type: "features", content: {
          variant: "graduate",
          sectionStyle: "catalogo",
          coursesEyebrow: "Nuestros cursos",
          coursesTitle: "Formación de calidad para un futuro exitoso",
          coursesButtonText: "¿Tienes alguna consulta?",
          coursesButtonUrl: "/contacto",
          tabCourses: "Cursos",
          tabTrainings: "Capacitaciones",
          trainingsEmptyText: "Pronto publicaremos nuestras capacitaciones. Escríbenos y te contamos.",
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
              buttonUrl: "/contacto"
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
              buttonUrl: "/contacto"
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
              buttonUrl: "/contacto"
            }
          ]
        }, sortOrder: 2 },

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
        }, sortOrder: 3 },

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
              url: "/contacto"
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
        }, sortOrder: 4 },
      ]
    },
    {
      name: "Blog", slug: "blog", path: "/blog", isDefault: false, sortOrder: 3,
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
            { label: "Blog", url: "/blog", active: true },
            { label: "Contacto", url: "/contacto" },
          ],
          ctaText: "Inscríbete aquí",
          ctaUrl: "/contacto",
        }, sortOrder: 0 },

        { type: "hero", content: {
          variant: "graduate",
          heroStyle: "pagina",
          pageTitle: "Blog",
          breadcrumbText: "Inicio",
          breadcrumbUrl: "/",
          pageBackground: IMG.classroom,
        }, sortOrder: 1 },

        { type: "gallery", content: {
          variant: "graduate",
          sectionStyle: "blog",
          blogEyebrow: "Nuestro Blog",
          blogTitle: "Noticias, consejos y tendencias en educación y capacitación",
          blogButtonText: "¿Tienes alguna consulta?",
          blogButtonUrl: "/contacto",
          // Se sustituyen por los artículos del blog en cuanto haya alguno publicado.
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
        }, sortOrder: 2 },

        { type: "cta", content: {
          variant: "graduate",
          sectionStyle: "certificaciones",
          ctaTone: "claro",
          ctaHeadline: "¡Da el siguiente paso en tu crecimiento profesional!",
          ctaButtonText: "Inscríbete aquí",
          ctaButtonUrl: "/contacto",
          ctaBackground: IMG.classroom,
          ctaImage: IMG.heroCutout,
        }, sortOrder: 3 },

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
              url: "/contacto"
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
        }, sortOrder: 4 },
      ]
    },
    {
      name: "Contacto", slug: "contacto", path: "/contacto", isDefault: false, sortOrder: 4,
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
            { label: "Blog", url: "/blog" },
            { label: "Contacto", url: "/contacto", active: true },
          ],
          ctaText: "Inscríbete aquí",
          ctaUrl: "/contacto",
        }, sortOrder: 0 },

        { type: "hero", content: {
          variant: "graduate",
          heroStyle: "pagina",
          pageTitle: "Contacto",
          breadcrumbText: "Inicio",
          breadcrumbUrl: "/",
          pageBackground: IMG.classroom,
        }, sortOrder: 1 },

        { type: "contact", content: {
          variant: "graduate",
          contactEyebrow: "Contáctanos",
          contactHeadline: "Estamos listos para ayudarte",
          contactText: "Escríbenos y resolveremos tus dudas sobre cursos, horarios e inscripciones.",
          phone: "+593 96 731 8085",
          phoneTel: "+593967318085",
          whatsappNumber: "593967318085",
          whatsappButtonText: "Escríbenos por WhatsApp",
          email: "info@graduate.ec",
          locationTitle: "Sto. Domingo de los Tsáchilas",
          locationSub: "Av. Río Leila",
          formTitle: "Envíanos un mensaje",
          formButtonText: "Enviar mensaje",
          courseOptions: [
            { label: "Curso completo de marketing digital" },
            { label: "Curso de especialización en ADS" },
            { label: "Curso de creación y diseño de páginas web" },
            { label: "Capacitaciones para empresas" },
            { label: "Otra consulta" },
          ],
          mapQuery: "Av. Río Leila, Santo Domingo de los Tsáchilas, Ecuador",
        }, sortOrder: 2 },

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
              url: "/contacto"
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
        }, sortOrder: 3 },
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

module.exports = { tpl };

if (require.main === module) main().catch(async (e) => {
  console.error(e);
  await p.$disconnect();
  process.exit(1);
});