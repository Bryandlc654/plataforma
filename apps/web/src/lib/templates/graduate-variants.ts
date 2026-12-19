// ARCHIVO GENERADO desde packages/shared/src/templates — no editar aquí.
// Ejecuta `npm run sync:templates -w apps/web` tras cambiar la fuente.

/* eslint-disable */

// Shared head: Inter font + Font Awesome + custom CSS that the template relies on.
// Injected once via the header block so it also works in the editor build.
const GRADUATE_FONTS =
  '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />' +
  '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" />';

const GRADUATE_STYLE = `<style>
  html { scroll-behavior: smooth; }
  .graduate-perspective { perspective: 1000px; }
  .graduate-3d { transform-style: preserve-3d; }
  .graduate-carousel-card { -webkit-backface-visibility: hidden; backface-visibility: hidden; will-change: transform, opacity; }
  .graduate-menu-open .graduate-mobile-nav { display: flex; }
  .graduate-tab { background: #fff; color: #fa7202; }
  .graduate-tab.graduate-tab-on { background: #fa7202; color: #fff; }
  .graduate-poppins { font-family: 'Poppins', 'Inter', sans-serif; }
  .graduate-marquee { animation: graduate-marquee 40s linear infinite; }
  @keyframes graduate-marquee { to { transform: translateX(-50%); } }
  @media (prefers-reduced-motion: reduce) { .graduate-marquee { animation: none; } }
</style>`;

const gradDotGrid =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+CjxwYXRoIGQ9Ik0wIDBoNDB2NDBIMHoiIGZpbGw9Im5vbmUiLz4KPGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0iI2ZmZiIgb3BhY2l0eT0iMC4xIi8+Cjwvc3ZnPg==";

const gradLineGrid =
  "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCI+CjxwYXRoIGQ9Ik0wIDBoNDB2NDBIMHoiIGZpbGw9Im5vbmUiLz4KPHBhdGggZD0iTTAgMTBoNDBNMTAgMHY0MCIgc3Ryb2tlPSJyZ2FzYSgyMjksMjQxLDIwMCwwLjA1KSIgc3Ryb2tlLXdpZHRoPSIxIi8+Cjwvc3ZnPg==";

// Piezas comunes del diseño "certificaciones" (se activa por bloque con sectionStyle).
const CERT_PILL = "inline-block border border-[#fa7202] rounded-full px-5 py-1.5 text-xs font-semibold text-black bg-white";
const CERT_TITLE = "mt-3 text-2xl md:text-[34px] font-semibold leading-tight md:leading-[1.05] text-black";
const CERT_BTN = "inline-flex items-center justify-center min-w-[190px] h-[47px] px-6 rounded-2xl text-sm font-medium transition-colors";
const CERT_BTN_ORANGE = CERT_BTN + " bg-[#fa7202] hover:bg-[#e86602] text-white";
const CERT_BTN_WHITE = CERT_BTN + " bg-white hover:bg-gray-100";

export function getGraduateHtml(type: string, c: any, apiBaseUrl?: string, site?: any): string | null {
  if (c.variant !== "graduate") return null;

  // Editable head/personalisation. We only emit fonts + style on the header
  // block so they appear once for the editor and published page.
  const head = type === "header" ? GRADUATE_FONTS + GRADUATE_STYLE : "";

  const C = {
    // Brand / header
    brandInitial: c.brandInitial || "G",
    brand: c.brand || c.companyName || "Graduate.",
    brandUrl: c.brandUrl || c.logoUrl || "#",
    logoImage: c.logo || c.logoUrl || c.logoImage || site?.logoUrl || "",
    topbarEnabled: c.topbarEnabled !== false,
    topbarPhone: c.topbarPhone || "+593 99 123 4567",
    topbarEmail: c.topbarEmail || "hola@graduate.ec",
    topbarSocials: c.topbarSocials || [
      { icon: "fa-brands fa-facebook-f", url: "#" },
      { icon: "fa-brands fa-instagram", url: "#" },
      { icon: "fa-brands fa-whatsapp", url: "#" },
      { icon: "fa-brands fa-tiktok", url: "#" },
    ],
    // "barra" = cabecera con barra de contacto y botón naranja; vacío = cabecera original.
    headerStyle: c.headerStyle || "",
    links: c.links || [],
    ctaText: c.ctaText || "Hablemos",
    ctaUrl: c.ctaUrl || "#contacto",

    // Hero
    heroBg:
      c.backgroundImage ||
      "https://images.unsplash.com/photo-1542744173-8e7e53415bb0?q=80&w=2070&auto=format&fit=crop",
    tag: c.tag || "Agencia & Academia Digital",
    titleLine1: c.titleLine1 || "Revoluciona el",
    titleHighlight: c.titleHighlight || "Crecimiento",
    titleLine2: c.titleLine2 || "de tu negocio.",
    subtitle:
      c.subtitle ||
      "Construimos ecosistemas digitales que venden. Si no estás aprovechando la publicidad digital y las redes sociales, tu competencia sí lo está haciendo.",
    primaryButtonText: c.primaryButtonText || "Escalar mi negocio",
    primaryButtonUrl: c.primaryButtonUrl || "#servicios",
    secondaryButtonText: c.secondaryButtonText || "Asesoría Gratuita",
    secondaryButtonUrl: c.secondaryButtonUrl || "#contacto",
    heroCards: c.cards || [
      {
        badge: "Emprendedor",
        color: "#fa7202",
        image:
          "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=600&auto=format&fit=crop",
        title: "Agencia Digital",
        alt: "Graduado Emprendedor",
      },
      {
        badge: "Ventas Online",
        color: "#21b1fe",
        image:
          "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?q=80&w=600&auto=format&fit=crop",
        title: "E-commerce Manager",
        alt: "Graduada E-commerce",
      },
      {
        badge: "Caso de Éxito",
        color: "#7dd958",
        image:
          "https://images.unsplash.com/photo-1552581234-26160f608093?q=80&w=600&auto=format&fit=crop",
        title: "Agencia Creativa",
        alt: "Equipo Creativo",
      },
    ],
    badgeIcon: c.badgeIcon || "fa-solid fa-graduation-cap",
    badgeLabel: c.badgeLabel || "Comunidad",
    badgeValue: c.badgeValue || "+500 Alumnos",
    heroStyle: c.heroStyle || c.sub || "carousel",
    heroCutoutImage: c.heroCutoutImage || "",
    studentsValue: c.studentsValue || "+200",
    studentsLabel: c.studentsLabel || "Estudiantes",
    studentAvatars: c.studentAvatars || [
      { image: "https://i.pravatar.cc/150?img=11", alt: "Estudiante" },
      { image: "https://i.pravatar.cc/150?img=32", alt: "Estudiante" },
      { image: "https://i.pravatar.cc/150?img=59", alt: "Estudiante" },
      { image: "https://i.pravatar.cc/150?img=47", alt: "Estudiante" },
    ],
    countryImage: c.countryImage || "https://flagcdn.com/w320/ec.png",
    countryValue: c.countryValue || "100%",
    countryLabel: c.countryLabel || "Ecuatorianos",
    marqueeText: c.marqueeText || "Marketing, Ads, Diseño, Tecnología, Contenido",
    scrollUrl: c.scrollUrl || "#academia",
    heroImage: c.heroImage || "https://images.unsplash.com/photo-1523240795612-9a054b0db644?q=80&w=900&auto=format&fit=crop",

    // About / Nosotros
    eyebrow: c.eyebrow || "Nuestra Esencia",
    aboutTitleLine1: c.aboutTitleLine1 || "Transformamos",
    aboutTitleHighlight1: c.aboutTitleHighlight1 || "seguidores en",
    aboutTitleHighlight2: c.aboutTitleHighlight2 || "clientes reales.",
    aboutDesc:
      c.description ||
      'En <strong>Academia Graduate</strong> no somos una agencia tradicional. Somos tu equipo de crecimiento estratégico. Olvídate de los "likes" vacíos; nos enfocamos en el <strong>ROI (Retorno de Inversión)</strong> y en enseñar metodologías 100% prácticas.',
    aboutFeatures: c.features || [
      {
        icon: "fa-solid fa-bullseye",
        color: "#7dd958",
        title: "Estrategia Local",
        desc: "Conocemos el mercado ecuatoriano y cómo conectar con tu audiencia.",
      },
      {
        icon: "fa-solid fa-handshake",
        color: "#21b1fe",
        title: "Acompañamiento",
        desc: "No te dejamos solo. Te educamos mientras crecemos juntos.",
      },
    ],
    mainImage:
      c.mainImage ||
      "https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    mainImageAlt: c.mainImageAlt || "Equipo",
    secondaryImage:
      c.secondaryImage ||
      "https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&auto=format&fit=crop&w=600&q=80",
    secondaryImageAlt: c.secondaryImageAlt || "Trabajo en equipo",
    aboutBadgeValue: c.badgeValue || "+5",
    aboutBadgeLabel: c.badgeLabel || "Años de<br/>Experiencia",

    // Services / bento grid
    servicesEyebrow: c.servicesEyebrow || c.eyebrow || "Lo que hacemos por ti",
    servicesEyebrowIcon: c.servicesEyebrowIcon || c.eyebrowIcon || "fa-solid fa-fire",
    servicesTitleLine1: c.servicesTitleLine1 || "Soluciones Integrales",
    servicesTitleLine2: c.servicesTitleLine2 || "de",
    servicesHighlight: c.servicesHighlight || "Marketing",
    servicesSubtitle:
      c.servicesSubtitle ||
      c.subtitle ||
      "No ofrecemos paquetes genéricos. Diseñamos ecosistemas digitales a medida para escalar las ventas de tu negocio.",
    servicesId: c.servicesId || "servicios",
    servicesCards: c.cards || [
      {
        colSpan: "lg:col-span-2",
        dark: false,
        icon: "fa-solid fa-bullhorn",
        iconBg: "from-[#2d2e81] to-blue-600",
        iconShadow: "shadow-blue-500/30",
        title: "Tráfico y Captación (Ads)",
        titleSize: "text-3xl",
        desc: "Campañas de alta conversión en Meta (Facebook/Instagram) y Google Ads. Llevamos a tu cliente ideal directamente a tu WhatsApp o página web.",
        blob: "from-blue-100",
        checks: [
          "Segmentación avanzada",
          "Optimización de presupuesto",
          "Retargeting estratégico",
          "Reportes de rendimiento",
        ],
      },
      {
        icon: "fa-solid fa-pen-nib",
        iconBg: "from-[#fa7202] to-[#ffb347]",
        iconShadow: "shadow-orange-500/30",
        title: "Contenido que Vende",
        titleSize: "text-2xl",
        desc: "Estrategias orgánicas, guiones para Reels/TikToks y diseño de posts que construyen autoridad y educan a tu cliente.",
        blob: "from-orange-100",
        linkColor: "text-[#fa7202]",
        linkText: "Saber más",
        linkUrl: "#contacto",
      },
      {
        icon: "fa-solid fa-laptop-code",
        iconBg: "from-[#21b1fe] to-sky-400",
        iconShadow: "shadow-sky-500/30",
        title: "Digitalización Web",
        titleSize: "text-2xl",
        desc: "Diseño de landing pages, embudos de venta y tiendas virtuales optimizadas específicamente para maximizar conversiones.",
        blob: "from-sky-100",
        linkColor: "text-[#21b1fe]",
        linkText: "Saber más",
        linkUrl: "#contacto",
      },
      {
        colSpan: "lg:col-span-2",
        dark: true,
        badge: "Para Equipos y Empresas",
        icon: "fa-solid fa-users-gear",
        title: "Capacitación In-House",
        desc: "No solo te damos el pescado, te enseñamos a pescar. Entrenamos a tu equipo comercial o de marketing con tácticas modernas de cierre de ventas, atención por WhatsApp y gestión digital.",
        buttonText: "Agendar Entrenamiento",
        buttonUrl: "#contacto",
      },
    ],

    // Features / Academia
    academiaEyebrow: c.academiaEyebrow || "Nuestra Academia",
    academiaEyebrowIcon: c.academiaEyebrowIcon || "fa-solid fa-graduation-cap",
    academiaTitleLine1: c.academiaTitleLine1 || "Aprende con los",
    academiaHighlight: c.academiaHighlight || "mejores.",
    academiaRightText:
      c.academiaRightText ||
      "Capacítate tú mismo para dominar el ecosistema digital de tu negocio. Metodología 100% práctica y aplicable.",
    academiaLinkText: c.academiaLinkText || "Explorar todos los programas",
    academiaLinkUrl: c.academiaLinkUrl || "#contacto",
    courses: c.courses || c.items || [
      {
        number: "01",
        numberColor: "group-hover:text-[#2d2e81]",
        title: "Master en Meta Ads",
        titleColor: "group-hover:text-[#21b1fe]",
        desc: "Domina campañas rentables en Facebook e Instagram. Segmentación y Pixel.",
        badges: [
          { text: "Online / Presencial" },
          { icon: "fa-regular fa-clock", text: "12 Horas" },
        ],
        circleColor: "group-hover:bg-[#2d2e81] group-hover:border-[#2d2e81]",
      },
      {
        number: "02",
        numberColor: "group-hover:text-[#7dd958]",
        title: "Cierre por WhatsApp",
        titleColor: "group-hover:text-[#7dd958]",
        desc: "Convierte chats en ventas. WhatsApp Business, automatizaciones y scripts persuasivos.",
        badges: [
          { text: "Online" },
          { icon: "fa-regular fa-clock", text: "8 Horas" },
        ],
        circleColor: "group-hover:bg-[#7dd958] group-hover:border-[#7dd958]",
      },
      {
        number: "03",
        numberColor: "group-hover:text-pink-500",
        title: "Contenido Viral & TikTok",
        titleColor: "group-hover:text-pink-500",
        desc: "Fórmula para videos cortos que enganchen y generen visualizaciones orgánicas.",
        badges: [
          { text: "Próximamente", highlight: true },
          { icon: "fa-regular fa-clock", text: "10 Horas" },
        ],
        circleColor: "group-hover:bg-pink-500 group-hover:border-pink-500",
      },
    ],

    // Testimonials
    testiEyebrow: c.testiEyebrow || "Casos de Éxito",
    testiTitleLine1: c.testiTitleLine1 || "Resultados que hablan por",
    testiHighlight: c.testiHighlight || "sí solos.",
    testiSubtitle:
      c.testiSubtitle ||
      "Únete a las decenas de emprendedores y empresas en Ecuador que ya escalaron sus ventas con nosotros.",
    testimonials: c.testimonials || c.items || [
      {
        large: true,
        gradient: "from-[#2d2e81] to-[#0a0b2e]",
        starColor: "text-[#fa7202]",
        quote:
          '"Antes sentía que gastaba dinero en redes sociales sin ver retorno. Desde que aplicaron su estrategia y tomé su taller de ventas, nuestra facturación en la tienda física creció un 40% en apenas dos meses."',
        name: "María Fernanda L.",
        role: "Dueña de Boutique (Quito)",
        roleColor: "text-blue-200",
        avatar: "https://i.pravatar.cc/150?img=32",
        online: true,
      },
      {
        starColor: "text-[#21b1fe]",
        borderHover: "hover:border-[#21b1fe]/30",
        quote:
          '"El curso de Meta Ads fue un antes y un después. Por fin entiendo cómo funciona el Pixel y mis campañas ahora sí son rentables."',
        name: "Carlos M.",
        role: "Emprendedor E-commerce",
        avatar: "https://i.pravatar.cc/150?img=11",
      },
      {
        starColor: "text-[#fa7202]",
        borderHover: "hover:border-[#fa7202]/30",
        quote:
          '"La paciencia y el conocimiento del equipo Graduate es increíble. Nuestra clínica dental duplicó sus pacientes en 3 meses."',
        name: "Dra. Andrea V.",
        role: "Centro Odontológico",
        avatar: "https://i.pravatar.cc/150?img=47",
      },
    ],
    brands: c.brands || [
      { classes: "text-xl md:text-2xl font-black font-serif", title: "BRAND", accent: "ONE", color: "#2d2e81" },
      { classes: "text-xl md:text-2xl font-black tracking-tighter", title: "STUDIO", accent: ".", color: "#fa7202" },
      { classes: "text-xl md:text-2xl font-bold italic text-gray-600", title: "NaturaEcuador", accent: "", color: "#2d2e81" },
      { classes: "text-xl md:text-2xl font-black font-mono", title: "Tech", accent: "Corp", color: "#7dd958" },
    ],

    // CTA banner
    ctaBadge: c.ctaBadge || "Disponibilidad Inmediata",
    ctaTitleLine1: c.ctaTitleLine1 || "¿Listo para dar el",
    ctaHighlight: c.ctaHighlight || "siguiente paso?",
    ctaSubtitle:
      c.ctaSubtitle ||
      "Digitaliza y promociona tu negocio hoy mismo. No dejes que tu competencia se quede con los clientes que te buscan.",
    cardTitle: c.cardTitle || "Hablemos ahora",
    cardSubtitle:
      c.cardSubtitle ||
      "Te asesoramos sin compromiso sobre la mejor estrategia para ti.",
    whatsappButtonText: c.whatsappButtonText || "Iniciar chat",
    whatsappNumber: c.whatsappNumber || "593000000000",

    // Footer
    footerBrandInitial: c.brandInitial || "G",
    footerBrand: c.brand || "Graduate.",
    footerBrandUrl: c.brandUrl || "#",
    footerDesc:
      c.brandDesc ||
      "Agencia y academia de marketing digital. Transformamos la manera en que los negocios crecen y se comunican en Ecuador.",
    socials: c.socials || [
      { icon: "fa-brands fa-facebook-f", url: "#", hover: "hover:bg-[#2d2e81] hover:border-[#2d2e81]" },
      { icon: "fa-brands fa-instagram", url: "#", hover: "hover:bg-gradient-to-tr hover:from-orange-500 hover:to-pink-500 hover:border-transparent" },
      { icon: "fa-brands fa-whatsapp text-lg", url: "#", hover: "hover:bg-[#7dd958] hover:border-[#7dd958]" },
      { icon: "fa-brands fa-tiktok", url: "#", hover: "hover:bg-black hover:border-black" },
    ],
    navTitle: c.navTitle || "Navegación",
    navLinks: c.navLinks || [
      { label: "Inicio", url: "#inicio" },
      { label: "Nuestra Esencia", url: "#nosotros" },
      { label: "Servicios", url: "#servicios" },
      { label: "Academia", url: "#academia" },
    ],
    contactTitle: c.contactTitle || "Contacto",
    locationTitle: c.locationTitle || "Quito, Ecuador",
    locationSub: c.locationSub || "Servicio remoto a nivel nacional.",
    phone: c.phone || "+593 99 999 9999",
    phoneTel: c.phoneTel || "+593000000000",
    email: c.email || "hola@graduate.com.ec",
    copyright: c.copyright || "© 2026 Academia Graduate. Todos los derechos reservados.",
    legalLinks: c.legalLinks || [
      { label: "Términos de Servicio", url: "#" },
      { label: "Privacidad", url: "#" },
    ],
    giantText: c.giantText || "GRADUATE",

    // Stats band
    stats: c.stats || c.items || [
      { value: "+5", label: "Años de Experiencia", color: "text-[#fa7202]", icon: "fa-solid fa-medal" },
      { value: "+500", label: "Marcas Impulsadas", color: "text-[#21b1fe]", icon: "fa-solid fa-rocket" },
      { value: "40%", label: "Crecimiento Promedio", color: "text-[#7dd958]", icon: "fa-solid fa-arrow-trend-up" },
      { value: "24/7", label: "Acompañamiento", color: "text-[#fa7202]", icon: "fa-solid fa-headset" },
    ],

    // Timeline / Historia
    timelineEyebrow: c.timelineEyebrow || "Nuestra Historia",
    timelineEyebrowIcon: c.timelineEyebrowIcon || "fa-solid fa-route",
    timelineTitleLine1: c.timelineTitleLine1 || "El camino que nos ha",
    timelineHighlight: c.timelineHighlight || "traído aquí.",
    timeline: c.timeline || c.items || [
      { year: "2019", icon: "fa-solid fa-lightbulb", color: "text-[#fa7202]", borderColor: "border-[#fa7202]", title: "El inicio", desc: "Nacemos como un pequeño estudio de redes sociales para negocios locales de Quito." },
      { year: "2021", icon: "fa-solid fa-users", color: "text-[#21b1fe]", borderColor: "border-[#21b1fe]", title: "Primer gran equipo", desc: "Sumamos estrategas, creativos y community managers. Superamos los 100 clientes activos." },
      { year: "2023", icon: "fa-solid fa-graduation-cap", color: "text-[#7dd958]", borderColor: "border-[#7dd958]", title: "Nace la Academia", desc: "Lanzamos los primeros cursos de Meta Ads y marketing digital con metodología 100% práctica." },
      { year: "2026", icon: "fa-solid fa-rocket", color: "text-[#2d2e81]", borderColor: "border-[#2d2e81]", title: "Hoy, hacia el futuro", desc: "Una comunidad de +500 marcas y miles de alumnos creciendo junto a nosotros." },
    ],

    // Team
    teamEyebrow: c.teamEyebrow || "Conócenos",
    teamTitleLine1: c.teamTitleLine1 || "El talento detrás de",
    teamTitleHighlight: c.teamTitleHighlight || "Graduate.",
    members: c.members || c.items || [
      { name: "Alejandro Flores", role: "Fundador & CEO", image: "https://i.pravatar.cc/150?img=68", roleColor: "text-[#fa7202]", socials: [{ icon: "fa-brands fa-linkedin-in", url: "#" }, { icon: "fa-brands fa-instagram", url: "#" }] },
      { name: "Valentina Paz", role: "Directora Creativa", image: "https://i.pravatar.cc/150?img=47", roleColor: "text-[#21b1fe]", socials: [{ icon: "fa-brands fa-linkedin-in", url: "#" }, { icon: "fa-brands fa-x-twitter", url: "#" }] },
      { name: "Mateo Andrade", role: "Estratega Meta Ads", image: "https://i.pravatar.cc/150?img=59", roleColor: "text-[#7dd958]", socials: [{ icon: "fa-brands fa-linkedin-in", url: "#" }, { icon: "fa-brands fa-tiktok", url: "#" }] },
      { name: "Camila Ruiz", role: "Head de Academia", image: "https://i.pravatar.cc/150?img=45", roleColor: "text-[#2d2e81]", socials: [{ icon: "fa-brands fa-linkedin-in", url: "#" }, { icon: "fa-brands fa-instagram", url: "#" }] },
    ],

    // Clients / Logos
    clientsTitle: c.clientsTitle || "Formación de calidad",
    clients: c.clients || [],
  };

  switch (type) {
    case "header": {
      const navLinks = C.links.length ? C.links : [
        { label: "Inicio", url: "#inicio" },
        { label: "Nosotros", url: "#nosotros" },
        { label: "Servicios", url: "#servicios" },
        { label: "Academia", url: "#academia" },
      ];
      if (C.headerStyle === "barra") {
        return `${head}
<header class="graduate-poppins absolute top-0 left-0 w-full z-50">
  ${C.topbarEnabled ? `
  <div class="w-full bg-[#2d2e81] text-white">
    <div class="max-w-7xl mx-auto px-6 py-2 flex items-center justify-between gap-4">
      <div class="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
        ${C.topbarPhone ? `<a href="tel:${C.topbarPhone.replace(/\s/g, "")}" class="flex items-center gap-2 hover:opacity-80 transition-opacity"><i class="fa-solid fa-phone"></i>${C.topbarPhone}</a>` : ""}
        ${C.topbarEmail ? `<a href="mailto:${C.topbarEmail}" class="flex items-center gap-2 hover:opacity-80 transition-opacity"><i class="fa-regular fa-envelope"></i>${C.topbarEmail}</a>` : ""}
      </div>
      <div class="flex items-center gap-3 shrink-0">
        ${C.topbarSocials.map((s: any) => `<a href="${s.url || "#"}" class="w-5 h-5 rounded-full bg-white text-[#2d2e81] hover:bg-[#fa7202] hover:text-white flex items-center justify-center text-[11px] transition-colors" aria-label="${s.icon || "social"}"><i class="${s.icon || "fa-brands fa-facebook-f"}"></i></a>`).join("")}
      </div>
    </div>
  </div>` : ""}
  <div class="graduate-pill w-full bg-white">
    <div class="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center gap-6">
      <a href="${C.brandUrl}" class="flex items-center gap-2 shrink-0">
        ${C.logoImage ? `<img src="${C.logoImage}" alt="${C.brand}" class="h-14 w-auto object-contain"/>` : `<div class="w-9 h-9 bg-[#fa7202] rounded-lg flex items-center justify-center text-white font-bold">${C.brandInitial}</div>
        <span class="text-xl font-bold text-black tracking-tight">${C.brand}</span>`}
      </a>
      <div class="flex items-center gap-6 xl:gap-11">
        <nav class="hidden lg:flex items-center gap-6 xl:gap-9 text-sm text-gray-500">
          ${navLinks.map((l: any) => `<a href="${l.url}" class="${l.active ? "text-[#2d2e81] font-medium " : ""}hover:text-[#fa7202] transition-colors">${l.label}</a>`).join("")}
        </nav>
        <a href="${C.ctaUrl}" class="hidden sm:inline-flex items-center justify-center bg-[#fa7202] hover:bg-[#e86602] text-white font-medium text-sm h-[46px] px-9 rounded-2xl transition-colors">${C.ctaText}</a>
        <button class="lg:hidden text-gray-900 text-xl" aria-label="Menú" type="button" onclick="this.closest('.graduate-pill').classList.toggle('graduate-menu-open')"><i class="fa-solid fa-bars"></i></button>
      </div>
    </div>
    <nav class="graduate-mobile-nav hidden lg:hidden flex-col gap-1 px-6 pb-5 bg-white border-t border-gray-100">
      ${navLinks.map((l: any) => `<a href="${l.url}" class="px-4 py-2.5 rounded-xl hover:bg-gray-100 text-gray-800 font-medium text-sm">${l.label}</a>`).join("")}
      <a href="${C.ctaUrl}" class="sm:hidden mt-2 px-4 py-3 rounded-2xl bg-[#fa7202] text-white text-center font-medium text-sm">${C.ctaText}</a>
    </nav>
  </div>
</header>`;
      }
return `${head}
<header class="absolute top-0 left-0 w-full z-50">
  ${C.topbarEnabled ? `
  <div class="w-full bg-[#2d2e81] text-white/90">
    <div class="max-w-7xl mx-auto px-6 py-2 flex flex-col sm:flex-row items-center justify-between gap-2">
      <div class="flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-[13px] font-semibold">
        ${C.topbarPhone ? `<a href="tel:${C.topbarPhone.replace(/\s/g, "")}" class="flex items-center gap-2 hover:text-[#7dd958] transition-colors"><i class="fa-solid fa-phone-volume text-[#7dd958]"></i>${C.topbarPhone}</a>` : ""}
        ${C.topbarEmail ? `<a href="mailto:${C.topbarEmail}" class="flex items-center gap-2 hover:text-[#7dd958] transition-colors"><i class="fa-solid fa-envelope text-[#fa7202]"></i>${C.topbarEmail}</a>` : ""}
      </div>
      <div class="flex items-center gap-2">
        ${C.topbarSocials.map((s: any) => `<a href="${s.url || "#"}" class="w-7 h-7 rounded-md bg-white/10 hover:bg-[#fa7202] flex items-center justify-center text-xs hover:text-white transition-colors" aria-label="${s.icon || "social"}"><i class="${s.icon || "fa-brands fa-facebook-f"}"></i></a>`).join("")}
      </div>
    </div>
  </div>` : ""}
  <div class="graduate-pill w-full bg-white/85 backdrop-blur-xl border-b border-gray-200/70 shadow-sm">
    <div class="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
      <a href="${C.brandUrl}" class="flex items-center gap-2 group">
        ${C.logoImage ? `<img src="${C.logoImage}" alt="${C.brand}" class="h-11 md:h-14 w-auto object-contain group-hover:scale-105 transition-transform"/>` : `<div class="w-8 h-8 bg-gradient-to-br from-[#fa7202] to-pink-500 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg group-hover:scale-105 transition-transform">${C.brandInitial}</div>
        <span class="text-xl font-black text-gray-900 tracking-tight">${C.brand}</span>`}
      </a>
      <nav class="hidden md:flex space-x-1 font-medium text-gray-600 text-sm">
        ${navLinks.map((l: any) => `<a href="${l.url}" class="px-4 py-2 rounded-full hover:text-[#fa7202] hover:bg-[#fa7202]/5 transition-colors">${l.label}</a>`).join("")}
      </nav>
      <div class="hidden sm:block">
        <a href="${C.ctaUrl}" class="bg-[#2d2e81] text-white font-bold text-sm py-2.5 px-6 rounded-full hover:bg-[#23246b] transition-colors shadow-lg shadow-[#2d2e81]/20">${C.ctaText}</a>
      </div>
      <button class="md:hidden text-gray-900 text-xl" aria-label="Menú" type="button" onclick="this.closest('.graduate-pill').classList.toggle('graduate-menu-open')"><i class="fa-solid fa-bars"></i></button>
    </div>
    <nav class="graduate-mobile-nav hidden md:hidden flex-col gap-1 px-6 pb-5 bg-white/95 backdrop-blur-xl border-t border-gray-100">
      ${navLinks.map((l: any) => `<a href="${l.url}" class="px-4 py-2.5 rounded-xl hover:bg-gray-100 text-gray-800 font-medium text-sm">${l.label}</a>`).join("")}
    </nav>
  </div>
</header>`;
    }

    case "hero": {
      if (C.heroStyle === "light") {
        return `
<section id="inicio" class="relative bg-[#f4f7ff] overflow-hidden">
  <div class="absolute top-20 right-0 w-96 h-96 bg-[#21b1fe]/15 rounded-full blur-[120px] pointer-events-none"></div>
  <div class="absolute bottom-0 left-0 w-72 h-72 bg-[#fa7202]/10 rounded-full blur-[120px] pointer-events-none"></div>
  <div class="absolute top-0 left-1/3 w-64 h-64 bg-[#7dd958]/10 rounded-full blur-[100px] pointer-events-none"></div>
  <div class="max-w-7xl mx-auto px-6 py-28 lg:py-36 grid lg:grid-cols-2 gap-16 items-center relative z-10">
    <div class="space-y-8 max-w-xl">
      <div class="inline-flex items-center gap-2 bg-[#2d2e81]/5 border border-[#2d2e81]/10 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase text-[#2d2e81] backdrop-blur-sm">
        <span class="w-1.5 h-1.5 rounded-full bg-[#7dd958] animate-pulse"></span>
        ${C.tag}
      </div>
      <h1 class="font-black tracking-tighter text-gray-900">
        <span class="block text-3xl md:text-4xl xl:text-5xl leading-[1.15] tracking-tight text-gray-700">${C.titleLine1}</span>
        <span class="block text-5xl md:text-6xl xl:text-7xl leading-[1.02] text-gray-900"><span class="text-[#fa7202]">${C.titleHighlight}</span> ${C.titleLine2}</span>
      </h1>
      <p class="text-lg md:text-xl text-gray-500 font-medium leading-relaxed">${C.subtitle}</p>
      <div class="flex flex-col sm:flex-row gap-4">
        <a href="${C.primaryButtonUrl}" class="relative group flex items-center justify-center gap-3 bg-[#2d2e81] text-white font-extrabold text-lg py-4 px-8 rounded-full overflow-hidden shadow-[0_20px_40px_rgba(45,46,129,0.35)] hover:shadow-[0_20px_50px_rgba(45,46,129,0.45)] transition-all hover:scale-105">
          <span class="relative z-10">${C.primaryButtonText}</span>
          <i class="fa-solid fa-arrow-right relative z-10 group-hover:translate-x-1 transition-transform"></i>
        </a>
        <a href="${C.secondaryButtonUrl}" class="flex items-center justify-center gap-3 bg-white border border-gray-200 hover:border-[#fa7202]/40 hover:text-[#fa7202] text-gray-700 font-bold text-lg py-4 px-8 rounded-full shadow-sm transition-all">
          <i class="fa-regular fa-circle-play"></i>
          ${C.secondaryButtonText}
        </a>
      </div>
      <div class="flex flex-wrap gap-6 pt-2">
        <div class="flex items-center gap-2 text-sm font-semibold text-gray-500">
          <div class="w-8 h-8 rounded-lg bg-[#7dd958]/10 border border-[#7dd958]/20 flex items-center justify-center text-[#58a83a]"><i class="fa-solid fa-certificate text-sm"></i></div>
          Certificado avalado
        </div>
        <div class="flex items-center gap-2 text-sm font-semibold text-gray-500">
          <div class="w-8 h-8 rounded-lg bg-[#21b1fe]/10 border border-[#21b1fe]/20 flex items-center justify-center text-[#21b1fe]"><i class="fa-solid fa-users text-sm"></i></div>
          +500 graduados
        </div>
        <div class="flex items-center gap-2 text-sm font-semibold text-gray-500">
          <div class="w-8 h-8 rounded-lg bg-[#fa7202]/10 border border-[#fa7202]/20 flex items-center justify-center text-[#fa7202]"><i class="fa-solid fa-bolt text-sm"></i></div>
          100% práctico
        </div>
      </div>
    </div>
    <div class="relative">
      <div class="absolute -inset-4 bg-gradient-to-tr from-[#2d2e81]/10 via-[#21b1fe]/10 to-[#7dd958]/10 rounded-[2.5rem] blur-2xl pointer-events-none"></div>
      <img src="${C.heroImage}" alt="Certificaciones Graduate" class="relative z-10 w-full h-auto"/>
      <div class="absolute -bottom-6 left-6 z-20 bg-white rounded-2xl shadow-xl border border-gray-100 px-5 py-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#7dd958] to-[#68bd49] text-white flex items-center justify-center shadow-lg"><i class="${C.badgeIcon}"></i></div>
        <div>
          <p class="font-black text-gray-900 text-lg leading-none">${C.badgeValue}</p>
          <p class="text-[11px] font-bold uppercase tracking-widest text-gray-400 mt-1">${C.badgeLabel}</p>
        </div>
      </div>
      <div class="absolute top-8 -right-4 z-20 bg-white rounded-2xl shadow-xl border border-gray-100 px-4 py-3 flex items-center gap-2">
        <div class="w-8 h-8 rounded-lg bg-[#21b1fe]/10 border border-[#21b1fe]/20 flex items-center justify-center text-[#21b1fe]"><i class="fa-solid fa-shield-halved text-sm"></i></div>
        <p class="font-bold text-gray-800 text-sm">Programas<br/><span class="text-gray-400 font-medium">actualizados</span></p>
      </div>
    </div>
  </div>
</section>`;
      }
      if (C.heroStyle === "certificaciones") {
        const words = String(C.marqueeText).split(",").map((w) => w.trim()).filter(Boolean);
        // La pista se repite para que el desplazamiento (-50%) no tenga cortes.
        const track = [...words, ...words, ...words, ...words].map((w) => `<span class="mr-10 lg:mr-12">${w}</span>`).join("");
        return `
<section id="inicio" class="graduate-poppins relative z-10 bg-[#f6f6ff]">
  <div class="relative overflow-hidden">
    <div class="absolute bottom-16 lg:bottom-5 left-0 w-full pointer-events-none select-none" aria-hidden="true">
      <div class="graduate-marquee flex w-max whitespace-nowrap font-bold leading-tight text-6xl lg:text-[84px] text-[#2d2e81] opacity-40">${track}</div>
    </div>
    <div class="relative max-w-7xl mx-auto px-6 pt-40 lg:pt-[124px] grid lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[minmax(0,1fr)_522px] gap-12 lg:gap-6">
      <div class="lg:pt-[106px] lg:pb-40">
        <span class="inline-block border border-[#fa7202] rounded-full px-5 py-1.5 text-xs font-semibold text-black">${C.tag}</span>
        <h1 class="mt-3 font-bold">
          <span class="block text-3xl sm:text-4xl xl:text-[44px] leading-tight text-black">${C.titleLine1}</span>
          <span class="block text-5xl sm:text-7xl lg:text-6xl xl:text-[84px] leading-[1.08] xl:leading-[1.07] font-extrabold tracking-tight text-[#fa7202]">${C.titleHighlight}<br/>${C.titleLine2}</span>
        </h1>
        <div class="mt-7 flex items-center gap-6">
          <div class="flex -space-x-3">
            ${(C.studentAvatars || []).map((s: any) => `<img src="${s.image}" alt="${s.alt || "Estudiante"}" class="w-14 h-14 rounded-full border-2 border-white object-cover"/>`).join("")}
          </div>
          <div class="text-black">
            <p class="text-3xl xl:text-4xl font-bold leading-none">${C.studentsValue}</p>
            <p class="text-base font-medium leading-tight">${C.studentsLabel}</p>
          </div>
        </div>
        <div class="mt-8 flex flex-wrap gap-3">
          <a href="${C.primaryButtonUrl}" class="inline-flex items-center justify-center min-w-[178px] h-[46px] px-6 rounded-2xl bg-[#fa7202] hover:bg-[#e86602] border border-[#fa7202] text-white text-sm font-medium transition-colors">${C.primaryButtonText}</a>
          <a href="${C.secondaryButtonUrl}" class="inline-flex items-center justify-center min-w-[178px] h-[46px] px-6 rounded-2xl bg-white border border-[#fa7202] text-[#fa7202] hover:bg-[#fa7202] hover:text-white text-sm font-medium transition-colors">${C.secondaryButtonText}</a>
        </div>
      </div>
      <div class="relative w-full max-w-[522px] mx-auto h-[510px] sm:h-[700px] lg:h-[642px] lg:mt-[46px] lg:self-end">
        <div class="absolute left-0 sm:-left-4 lg:-left-[100px] xl:-left-[120px] top-0 lg:top-[102px] w-[270px] xl:w-[340px] h-[104px] xl:h-[142px] rounded-2xl border border-[#fa7202] ${C.heroCutoutImage ? "bg-white/40" : "bg-white/80 z-10"}"></div>
        <div class="absolute inset-x-0 bottom-0 lg:bottom-11 mx-auto w-full max-w-[400px] sm:max-w-[522px] aspect-square rounded-full overflow-hidden">
          <div class="absolute inset-0 bg-[#2d2e81] opacity-40"></div>
          ${C.heroCutoutImage ? "" : `<img src="${C.heroImage}" alt="${C.titleLine1} ${C.titleHighlight} ${C.titleLine2}" class="relative w-full h-full object-cover"/>`}
        </div>
        <div class="absolute left-0 sm:-left-4 lg:-left-[100px] xl:-left-[120px] top-0 lg:top-[102px] h-[104px] xl:h-[142px] ${C.heroCutoutImage ? "" : "z-10"} flex items-center gap-4 xl:gap-7 pl-5 xl:pl-7">
          <div class="w-16 h-16 xl:w-[102px] xl:h-[102px] shrink-0 rounded-full bg-[#fa7202] text-white flex items-center justify-center text-2xl xl:text-4xl"><i class="${C.badgeIcon}"></i></div>
          <div class="text-black">
            <p class="text-3xl xl:text-[40px] font-bold leading-none">${C.badgeValue}</p>
            <p class="mt-2 text-base xl:text-xl font-medium leading-tight">${C.badgeLabel}</p>
          </div>
        </div>
        ${C.heroCutoutImage ? `<img src="${C.heroCutoutImage}" alt="${C.titleLine1} ${C.titleHighlight} ${C.titleLine2}" class="absolute -left-[6.7%] bottom-0 w-[113.4%] max-w-none h-[calc(100%-90px)] lg:h-full object-contain object-bottom"/>` : ""}
        <div class="absolute right-0 min-[1440px]:-right-[78px] bottom-7 w-[140px] xl:w-[209px] py-4 xl:py-6 rounded-2xl border border-[#fa7202] bg-white/60 backdrop-blur-[2px] flex flex-col items-center text-center text-black">
          <img src="${C.countryImage}" alt="${C.countryLabel}" class="w-16 h-16 xl:w-[108px] xl:h-[108px] rounded-full object-cover"/>
          <p class="mt-3 xl:mt-4 text-2xl xl:text-[40px] font-bold leading-none">${C.countryValue}</p>
          <p class="mt-1 xl:mt-2 text-sm xl:text-xl font-medium leading-tight">${C.countryLabel}</p>
        </div>
      </div>
    </div>
  </div>
  <a href="${C.scrollUrl}" aria-label="Ver más" class="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 w-24 h-24 lg:w-[146px] lg:h-[146px] rounded-full bg-white/50 flex items-center justify-center group">
    <span class="w-[76px] h-[76px] lg:w-[116px] lg:h-[116px] rounded-full bg-white text-[#fa7202] flex items-center justify-center text-2xl lg:text-4xl"><i class="fa-solid fa-arrow-down group-hover:translate-y-1 transition-transform"></i></span>
  </a>
</section>`;
      }
      // Portada de páginas interiores: título con migas de pan y, debajo, foto a todo el ancho con dos tarjetas.
      if (C.heroStyle === "pagina") {
        return `
<section id="inicio" class="graduate-poppins bg-white">
  <div class="relative isolate overflow-hidden bg-[#2d2e81] pt-[109px]">
    <img src="${c.pageBackground || "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=2000&auto=format&fit=crop"}" alt="" class="absolute inset-0 -z-10 w-full h-full object-cover grayscale"/>
    <div class="absolute inset-0 -z-10 bg-[#2d2e81] opacity-[0.87]"></div>
    <div class="max-w-7xl mx-auto px-6 min-h-[300px] lg:min-h-[429px] py-14 flex flex-col items-center justify-center text-center">
      <h1 class="text-[40px] sm:text-6xl lg:text-[80px] font-extrabold leading-none text-white">${c.pageTitle || "Sobre Nosotros"}</h1>
      <nav aria-label="Ruta de navegación" class="mt-7 lg:mt-8 min-h-[56px] lg:min-h-[73px] px-8 sm:px-[75px] lg:min-w-[379px] rounded-[20px] bg-black/40 flex items-center justify-center gap-1.5 text-base lg:text-xl font-semibold text-white">
        <a href="${c.breadcrumbUrl || "/"}" class="text-[#fa7202] hover:underline">${c.breadcrumbText || "Inicio"}</a><span aria-hidden="true">/</span><span>${c.pageTitle || "Sobre Nosotros"}</span>
      </nav>
    </div>
  </div>
  ${c.bandImage ? `<div class="relative h-[420px] lg:h-[495px] overflow-hidden">
    <img src="${c.bandImage}" alt="${c.bandImageAlt || "Estudiantes"}" class="absolute inset-0 w-full h-full object-cover object-[50%_40%]"/>
    <div class="absolute left-4 lg:left-[50px] top-4 lg:top-8 h-[88px] lg:h-[142px] px-4 lg:px-[29px] rounded-[20px] border border-[#fa7202] bg-white/60 backdrop-blur-[3px] flex items-center gap-4 lg:gap-[30px] text-black">
      <div class="w-14 h-14 lg:w-[103px] lg:h-[103px] shrink-0 rounded-full bg-[#fa7202] text-white flex items-center justify-center text-2xl lg:text-4xl"><i class="${C.badgeIcon}"></i></div>
      <div>
        <p class="text-2xl lg:text-[40px] font-bold leading-none">${C.badgeValue}</p>
        <p class="mt-1 lg:mt-2 text-sm lg:text-xl font-medium leading-tight">${C.badgeLabel}</p>
      </div>
    </div>
    <div class="absolute right-4 lg:right-[20.4%] bottom-4 lg:bottom-[63px] w-[132px] lg:w-[209px] py-3 lg:py-[22px] rounded-[20px] border border-[#fa7202] bg-white/60 backdrop-blur-[3px] flex flex-col items-center text-center text-black">
      <img src="${C.countryImage}" alt="${C.countryLabel}" class="w-14 h-14 lg:w-[108px] lg:h-[108px] rounded-full object-cover"/>
      <p class="mt-2 lg:mt-4 text-2xl lg:text-[40px] font-bold leading-none">${C.countryValue}</p>
      <p class="mt-1 lg:mt-2 text-sm lg:text-xl font-medium leading-tight">${C.countryLabel}</p>
    </div>
  </div>` : ""}
</section>`;
      }
      if (C.heroStyle === "intro") {
        return `
<section id="inicio" class="relative text-white overflow-hidden pt-40 pb-28 flex items-center bg-cover bg-center bg-no-repeat" style="background-image: url('${C.heroBg}');">
  <div class="absolute inset-0 bg-black/85"></div>
  <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30"></div>
  <div class="max-w-4xl mx-auto px-6 relative z-10 text-center">
    <div class="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase text-[#21b1fe] backdrop-blur-sm">
      <span class="w-1.5 h-1.5 rounded-full bg-[#7dd958] animate-pulse"></span>
      ${C.tag}
    </div>
    <h1 class="text-5xl md:text-6xl lg:text-7xl font-black leading-[1.05] tracking-tighter mt-8">
      ${C.titleLine1}<br/>
      <span class="text-[#fa7202]">${C.titleHighlight}</span><br/>
      ${C.titleLine2}
    </h1>
    <p class="text-lg md:text-xl text-gray-400 font-medium leading-relaxed max-w-2xl mx-auto mt-8">${C.subtitle}</p>
    <div class="flex flex-col sm:flex-row gap-4 justify-center mt-10">
      <a href="${C.primaryButtonUrl}" class="relative group flex items-center justify-center gap-3 bg-white text-gray-900 font-extrabold text-lg py-4 px-8 rounded-full overflow-hidden shadow-[0_0_40px_rgba(255,255,255,0.3)] transition-all hover:scale-105">
        <span class="relative z-10">${C.primaryButtonText}</span>
        <i class="fa-solid fa-arrow-right relative z-10 group-hover:translate-x-1 transition-transform"></i>
      </a>
      <a href="${C.secondaryButtonUrl}" class="flex items-center justify-center gap-3 bg-white/5 border border-white/20 hover:bg-white/10 hover:border-white/40 text-white font-bold text-lg py-4 px-8 rounded-full backdrop-blur-sm transition-all">
        <i class="fa-regular fa-circle-play"></i>
        ${C.secondaryButtonText}
      </a>
    </div>
    <div class="mt-12 inline-flex items-center gap-3 bg-white/10 backdrop-blur-md py-3 px-6 rounded-full border border-white/10">
      <div class="w-9 h-9 rounded-full bg-gradient-to-tr from-[#7dd958] to-[#68bd49] text-white flex items-center justify-center text-sm shadow-lg"><i class="${C.badgeIcon}"></i></div>
      <p class="font-extrabold text-white text-lg leading-none">${C.badgeValue}</p>
      <p class="text-xs text-blue-200 uppercase tracking-widest font-bold">${C.badgeLabel}</p>
    </div>
  </div>
</section>`;
      }
      const cardPos = [
        "transform:translate3d(0,0,0) scale(1.1);z-index:30;opacity:1",
        "transform:translate3d(40px,-20px,-50px) scale(0.9) rotate(8deg);z-index:20;opacity:0.6",
        "transform:translate3d(-40px,-20px,-50px) scale(0.9) rotate(-8deg);z-index:10;opacity:0.6",
      ];
      return `
<section id="inicio" class="relative text-white overflow-hidden pt-32 pb-20 lg:min-h-screen flex items-center bg-cover bg-center bg-no-repeat" style="background-image: url('${C.heroBg}');">
  <div class="absolute inset-0 bg-black/80"></div>
  <div class="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
  <div class="max-w-7xl mx-auto px-6 relative z-10 grid lg:grid-cols-2 gap-16 lg:gap-8 items-center">
    <div class="space-y-10 max-w-2xl pt-10 lg:pt-0">
      <div class="inline-flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase text-[#7dd958] backdrop-blur-sm">
        <span class="w-1.5 h-1.5 rounded-full bg-[#7dd958] animate-pulse"></span>
        ${C.tag}
      </div>
      <h1 class="text-5xl md:text-6xl lg:text-[4.5rem] font-black leading-[1.05] tracking-tighter">
        ${C.titleLine1}<br/>
        <span class="text-[#fa7202]">${C.titleHighlight}</span><br/>
        ${C.titleLine2}
      </h1>
      <p class="text-lg md:text-xl text-gray-400 font-medium leading-relaxed max-w-lg">${C.subtitle}</p>
      <div class="flex flex-col sm:flex-row gap-4">
        <a href="${C.primaryButtonUrl}" class="relative group flex items-center justify-center gap-3 bg-white text-gray-900 font-extrabold text-lg py-4 px-8 rounded-full overflow-hidden shadow-[0_0_40px_rgba(255,255,255,0.3)] transition-all hover:scale-105">
          <span class="relative z-10">${C.primaryButtonText}</span>
          <i class="fa-solid fa-arrow-right relative z-10 group-hover:translate-x-1 transition-transform"></i>
        </a>
        <a href="${C.secondaryButtonUrl}" class="flex items-center justify-center gap-3 bg-white/5 border border-white/20 hover:bg-white/10 hover:border-white/40 text-white font-bold text-lg py-4 px-8 rounded-full backdrop-blur-sm transition-all">
          <i class="fa-regular fa-circle-play"></i>
          ${C.secondaryButtonText}
        </a>
      </div>
    </div>
    <div class="relative hidden lg:flex justify-center items-center h-[500px] w-full graduate-perspective graduate-3d group">
      <div class="absolute inset-0 bg-gradient-to-tr from-[#fa7202]/20 to-[#21b1fe]/20 rounded-full blur-[100px]"></div>
      <div id="graduate-carousel" class="relative w-full h-full flex justify-center items-center cursor-pointer graduate-3d">
        ${(C.heroCards || []).map((card: any, i: number) => `
        <div class="carousel-card absolute w-[300px] aspect-[4/5] bg-gray-200 rounded-2xl border-[8px] border-white shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden transition-all duration-1000 ease-in-out" style="${cardPos[i % 3]}">
          <img src="${card.image || ""}" class="w-full h-full object-cover" alt="${card.alt || card.title || ""}"/>
          <div class="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-5 pt-12">
            <span class="px-3 py-1 text-white text-[10px] uppercase tracking-wider font-extrabold rounded-full mb-2 inline-block" style="background:${card.color || "#fa7202"}">${card.badge || ""}</span>
            <p class="text-white font-bold text-xl leading-tight">${card.title || ""}</p>
          </div>
        </div>`).join("")}
      </div>
      <div class="absolute top-10 right-0 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-xl z-40 animate-[bounce_4s_infinite] pointer-events-none">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-[#7dd958] to-[#68bd49] text-white flex items-center justify-center text-xl shadow-lg"><i class="${C.badgeIcon}"></i></div>
          <div>
            <p class="text-xs text-blue-200 uppercase tracking-widest font-bold">${C.badgeLabel}</p>
            <p class="font-extrabold text-white text-lg">${C.badgeValue}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
<script>
  (function(){
    function initGraduateCarousel(){
      var cards=document.querySelectorAll('#graduate-carousel .carousel-card');
      var container=document.getElementById('graduate-carousel');
      if(!cards.length||cards.length<2)return;
      var states=[
        { transform:'translate3d(0, 0, 0) scale(1.1) rotate(0deg)', zIndex:30, opacity:1 },
        { transform:'translate3d(40px, -20px, -50px) scale(0.9) rotate(8deg)', zIndex:20, opacity:0.6 },
        { transform:'translate3d(-40px, -20px, -50px) scale(0.9) rotate(-8deg)', zIndex:10, opacity:0.6 }
      ];
      var currentIndex=0;
      function rotateCarousel(){
        cards.forEach(function(card,index){
          var state=states[(index+currentIndex)%3];
          card.style.transform=state.transform;
          card.style.zIndex=state.zIndex;
          card.style.opacity=state.opacity;
        });
        currentIndex=(currentIndex+2)%3;
      }
      rotateCarousel();
      var intervalId=setInterval(rotateCarousel,3500);
      container.addEventListener('mouseenter',function(){clearInterval(intervalId)});
      container.addEventListener('mouseleave',function(){intervalId=setInterval(rotateCarousel,3500)});
      container.addEventListener('click',function(){clearInterval(intervalId);rotateCarousel();intervalId=setInterval(rotateCarousel,3500)});
    }
    if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',initGraduateCarousel)}else{initGraduateCarousel()}
  })();
</script>`;
    }

    case "clients": {
      if (c.sectionStyle === "certificaciones") {
        // Dos mitades iguales (el desplazamiento es -50%), cada una con al menos 8 logos para cubrir el ancho.
        const track = (c.clients || []).map((l: any) => `<img src="${l.image || ""}" alt="${l.alt || "Logo"}" class="h-14 md:h-[74px] w-auto max-w-none object-contain mr-14 md:mr-24"/>`).join("");
        const half = track.repeat(Math.ceil(8 / Math.max(1, (c.clients || []).length)));
        return `
<section class="graduate-poppins bg-[#2d2e81] relative overflow-hidden">
  <div class="max-w-7xl mx-auto px-6 pt-20 lg:pt-14 pb-14">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div>
        <span class="inline-block border border-white rounded-full px-5 py-1.5 text-xs font-medium text-white">${c.clientsEyebrow || "Formación de calidad"}</span>
        <h2 class="mt-3 text-2xl md:text-[34px] font-semibold leading-tight md:leading-[1.05] text-white max-w-md">${c.clientsHeadline || "Con respaldo oficial y alianzas estratégicas"}</h2>
      </div>
      <a href="${c.clientsButtonUrl || "/nosotros"}" class="${CERT_BTN_WHITE} text-[#2d2e81] self-start md:self-auto shrink-0">${c.clientsButtonText || "Más sobre nosotros"}</a>
    </div>
    ${track ? `<div class="mt-8 xl:-mx-[52px] rounded-[32px] bg-white overflow-hidden py-8">
      <div class="graduate-marquee flex items-center w-max">${half}${half}</div>
    </div>` : ""}
  </div>
</section>`;
      }
      const logos = C.clients || [];
      if (!logos.length) return null;
      return `
<section class="bg-[#2d2e81] relative overflow-hidden">
  <div class="absolute top-0 right-0 w-80 h-80 bg-white/5 rounded-full blur-[100px] pointer-events-none"></div>
  <div class="absolute bottom-0 left-0 w-64 h-64 bg-[#fa7202]/10 rounded-full blur-[100px] pointer-events-none"></div>
  <div class="max-w-7xl mx-auto px-6 py-20 text-center">
    <h2 class="text-white text-3xl md:text-4xl font-black tracking-tight mb-12">${C.clientsTitle}</h2>
    <div class="rounded-3xl border-2 border-white/60 py-12 px-6 md:px-12 bg-transparent grid grid-cols-2 md:grid-cols-4 gap-10 items-center justify-items-center">
      ${logos.map((l: any) => `<img src="${l.image}" alt="${l.alt || "Logo"}" class="h-12 md:h-16 w-auto object-contain rounded-xl bg-white px-3 py-2 opacity-90 hover:opacity-100 transition-opacity"/>`).join("")}
    </div>
  </div>
</section>`;
    }

    case "stats": {
      const stats = C.stats || [];
      return `
<section class="py-20 bg-[#0a0b2e] relative overflow-hidden">
  <div class="absolute top-0 right-0 w-96 h-96 bg-[#2d2e81]/25 rounded-full blur-[120px] pointer-events-none"></div>
  <div class="absolute bottom-0 left-0 w-72 h-72 bg-[#fa7202]/10 rounded-full blur-[120px] pointer-events-none"></div>
  <div class="max-w-7xl mx-auto px-6 relative z-10">
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
      ${stats.map((s: any) => `
      <div class="text-center group">
        ${s.icon ? `<div class="w-12 h-12 mx-auto mb-4 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-center text-lg ${s.color || "text-[#fa7202]"} group-hover:border-white/25 transition-colors"><i class="${s.icon}"></i></div>` : ""}
        <div class="text-4xl md:text-5xl font-black ${s.color || "text-[#fa7202]"}">${s.value || ""}</div>
        <div class="mt-2 text-gray-400 font-semibold uppercase tracking-wider text-sm">${s.label || ""}</div>
      </div>`).join("")}
    </div>
  </div>
</section>`;
    }

    case "timeline": {
      const items = C.timeline || [];
      return `
<section id="historia" class="py-24 bg-white relative overflow-hidden">
  <div class="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-[#21b1fe]/10 rounded-full blur-[120px] pointer-events-none"></div>
  <div class="max-w-7xl mx-auto px-6 relative z-10">
    <div class="text-center max-w-2xl mx-auto mb-16">
      <div class="inline-flex items-center gap-2 px-4 py-1.5 bg-[#21b1fe]/10 text-[#21b1fe] rounded-full font-bold uppercase tracking-widest text-sm mb-4"><i class="${C.timelineEyebrowIcon}"></i> ${C.timelineEyebrow}</div>
      <h2 class="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">${C.timelineTitleLine1}<br/><span class="text-[#fa7202]">${C.timelineHighlight}</span></h2>
    </div>
    <div class="relative">
      <div class="absolute left-5 md:left-1/2 top-0 bottom-0 w-0.5 -translate-x-1/2 bg-gradient-to-b from-[#2d2e81]/20 via-[#fa7202]/40 to-[#7dd958]/30"></div>
      <div class="space-y-8">
        ${items.map((it: any, i: number) => `
        <div class="relative md:grid md:grid-cols-2 md:gap-16 items-center">
          <div class="absolute left-5 md:left-1/2 top-6 -translate-x-1/2 w-10 h-10 rounded-2xl bg-[#0a0b2e] border-2 ${it.borderColor || "border-[#fa7202]"} shadow-xl flex items-center justify-center z-10">
            <i class="${it.icon || "fa-solid fa-bolt"} ${it.color || "text-[#fa7202]"} text-sm"></i>
          </div>
          <div class="pl-16 md:pl-0 ${i % 2 ? "md:col-start-2 md:pl-16" : "md:col-start-1 md:pr-16 md:text-right"}">
            <div class="bg-gray-50 border border-gray-100 rounded-3xl p-7 hover:shadow-xl transition-all group">
              <span class="inline-block text-sm font-black uppercase tracking-widest ${it.color || "text-[#2d2e81]"} mb-2">${it.year || ""}</span>
              <h4 class="text-xl font-bold text-gray-900 mb-2">${it.title || ""}</h4>
              <p class="text-sm text-gray-500 leading-relaxed">${it.desc || ""}</p>
            </div>
          </div>
        </div>`).join("")}
      </div>
    </div>
  </div>
</section>`;
    }

    case "team": {
      const members = C.members || [];
      return `
<section id="equipo" class="py-24 bg-[#f8fafc] relative overflow-hidden">
  <div class="max-w-7xl mx-auto px-6 relative z-10">
    <div class="text-center max-w-2xl mx-auto mb-16">
      <div class="inline-flex items-center gap-2 px-4 py-1.5 bg-[#fa7202]/10 text-[#fa7202] rounded-full font-bold uppercase tracking-widest text-sm mb-4"><i class="fa-solid fa-users"></i> ${C.teamEyebrow}</div>
      <h2 class="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">${C.teamTitleLine1}<br/><span class="text-[#21b1fe]">${C.teamTitleHighlight}</span></h2>
    </div>
    <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
      ${members.map((m: any) => `
      <div class="bg-white rounded-3xl p-6 text-center border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all group">
        <div class="relative w-24 h-24 mx-auto mb-5 rounded-2xl overflow-hidden border-4 border-white shadow-lg group-hover:scale-105 transition-transform">
          <img src="${m.image || ""}" alt="${m.name || ""}" class="w-full h-full object-cover"/>
          <div class="absolute inset-0 bg-gradient-to-t from-[#0a0b2e]/40 to-transparent"></div>
        </div>
        <h4 class="font-bold text-gray-900">${m.name || ""}</h4>
        <p class="text-sm font-bold mt-1 ${m.roleColor || "text-[#2d2e81]"}">${m.role || ""}</p>
        <div class="flex justify-center gap-2 mt-4">
          ${(m.socials || [{ icon: "fa-brands fa-twitter", url: "#" }, { icon: "fa-brands fa-linkedin-in", url: "#" }]).map((s: any) => `
          <a href="${s.url || "#"}" class="w-9 h-9 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-500 hover:bg-[#2d2e81] hover:border-[#2d2e81] hover:text-white transition-all text-xs"><i class="${s.icon || "fa-brands fa-linkedin-in"}"></i></a>`).join("")}
        </div>
      </div>`).join("")}
    </div>
  </div>
</section>`;
    }

    case "about": {
      if (c.sectionStyle === "valores") {
        return `
<section id="valores" class="graduate-poppins bg-white">
  <div class="max-w-7xl mx-auto px-6 pt-16 lg:pt-[110px] pb-16 lg:pb-[93px]">
    <div class="grid lg:grid-cols-[minmax(0,1fr)_655px] gap-6 lg:gap-10 items-end">
      <div>
        <span class="${CERT_PILL}">${c.aboutEyebrow || "Sobre Nosotros"}</span>
        <h2 class="${CERT_TITLE} max-w-[400px]">${c.aboutHeadline || "Formación de calidad con respaldo oficial"}</h2>
      </div>
      <p class="text-base text-gray-500 leading-snug lg:leading-5">${c.aboutText || "Somos una academia reconocida por el Ministerio del Trabajo y respaldada por instituciones de prestigio. Nuestros programas están diseñados para brindarte conocimientos actualizados y certificaciones con validez nacional e internacional. ¡Haz crecer tu futuro con nosotros!"}</p>
    </div>
    <h2 class="mt-16 lg:mt-[84px] text-2xl md:text-[34px] font-semibold leading-tight text-black text-center">${c.valuesTitle || "Nuestros Valores, Nuestra Esencia"}</h2>
    <div class="mt-8 lg:mt-[50px] grid md:grid-cols-3 gap-5 lg:gap-[41px]">
      ${(c.values || [
        { icon: "fa-solid fa-shield-halved", title: "Honestidad" },
        { icon: "fa-regular fa-lightbulb", title: "Innovación" },
        { icon: "fa-solid fa-award", title: "Excelencia" },
      ]).map((v: any) => `
      <div class="min-h-[110px] lg:min-h-[157px] px-4 rounded-[32px] border border-[#a8dcfa] bg-[#d6effe] text-[#5d6b7a] flex items-center justify-center gap-4 lg:gap-6">
        <i class="${v.icon || "fa-solid fa-check"} text-3xl lg:text-[44px]"></i>
        <h3 class="text-2xl lg:text-[33px] font-semibold leading-tight">${v.title || ""}</h3>
      </div>`).join("")}
    </div>
  </div>
</section>`;
      }
      if (c.sectionStyle === "certificaciones") {
        return `
<section id="nosotros" class="graduate-poppins bg-white">
  <div class="max-w-7xl mx-auto px-6 py-16 lg:py-20 grid lg:grid-cols-[582px_minmax(0,1fr)] gap-14 xl:gap-[114px] items-start">
    <div class="grid grid-cols-2 gap-4 max-w-[582px] w-full mx-auto items-start">
      <img src="${C.mainImage}" alt="${C.mainImageAlt}" class="w-full h-[300px] sm:h-[435px] object-cover rounded-[22px]"/>
      <div class="space-y-5">
        <div class="grid grid-cols-2 gap-4">
          ${(c.aboutStats || [{ value: "+5", label: "Años de Experiencia" }, { value: "+4", label: "Cursos y Capacitaciones" }]).map((st: any, i: number) => `
          <div class="h-[110px] sm:h-[140px] rounded-[20px] ${i % 2 ? "bg-[#fa7202]" : "bg-[#2d2e81]"} text-white flex flex-col items-center justify-center text-center px-1">
            <p class="text-3xl sm:text-5xl font-bold leading-none">${st.value || ""}</p>
            <p class="mt-1.5 text-[10px] sm:text-xs font-medium leading-tight">${st.label || ""}</p>
          </div>`).join("")}
        </div>
        <img src="${C.secondaryImage}" alt="${C.secondaryImageAlt}" class="w-full h-[240px] sm:h-[375px] object-cover rounded-[22px]"/>
      </div>
    </div>
    <div>
      <span class="${CERT_PILL}">${c.aboutEyebrow || "Reconocidos a nivel nacional"}</span>
      <h2 class="${CERT_TITLE}">${c.aboutHeadline || "Impulsando tu futuro con formación certificada"}</h2>
      <p class="mt-5 text-base text-gray-500 leading-snug max-w-[430px]">${c.aboutText || "Somos una academia respaldada por el Ministerio del Trabajo y en alianza con empresas privadas reguladas por el Ministerio de Educación."}</p>
      <div class="mt-8 space-y-10">
        ${(c.aboutItems || [
          { icon: "fa-solid fa-award", title: "Certificaciones", desc: "Avaladas por el Ministerio del Trabajo y Educación" },
          { icon: "fa-regular fa-building", title: "Convenios", desc: "Con empresas líderes para potenciar tu empleabilidad" },
        ]).map((f: any) => `
        <div class="flex items-start gap-6">
          <div class="w-[73px] h-[73px] shrink-0 rounded-full bg-[#2d2e81] text-white flex items-center justify-center text-2xl"><i class="${f.icon || "fa-solid fa-check"}"></i></div>
          <div>
            <h3 class="text-xl font-semibold text-black">${f.title || ""}</h3>
            <p class="${String(f.desc || "").length > 90 ? "mt-1 max-w-[430px]" : "mt-2 max-w-[330px]"} text-base text-gray-500 leading-snug">${f.desc || ""}</p>
          </div>
        </div>`).join("")}
      </div>
      <div class="mt-9 pt-7 border-t border-gray-200 flex flex-wrap items-center gap-6">
        <a href="${c.aboutButtonUrl || "/nosotros"}" class="${CERT_BTN_ORANGE}">${c.aboutButtonText || "Más sobre nosotros"}</a>
        <div class="flex items-center gap-4">
          <div class="flex -space-x-2.5">
            ${(C.studentAvatars || []).map((a: any) => `<img src="${a.image}" alt="${a.alt || "Estudiante"}" class="w-11 h-11 rounded-full border-2 border-white object-cover"/>`).join("")}
          </div>
          <div class="text-black">
            <p class="text-2xl font-bold leading-none">${C.studentsValue}</p>
            <p class="text-xs font-medium">${C.studentsLabel}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`;
      }
      const feats = (C.aboutFeatures && C.aboutFeatures.length) ? C.aboutFeatures : [];
      return `
<section id="nosotros" class="py-24 bg-white relative overflow-hidden">
  <div class="absolute top-1/2 left-0 w-72 h-72 bg-[#21b1fe]/10 rounded-full blur-[100px] -translate-y-1/2"></div>
  <div class="absolute bottom-0 right-0 w-96 h-96 bg-[#fa7202]/5 rounded-full blur-[120px]"></div>
  <div class="max-w-7xl mx-auto px-6 relative z-10">
    <div class="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center">
      <div class="space-y-8 order-2 lg:order-1">
        <div class="inline-flex items-center gap-2">
          <span class="w-12 h-1 bg-[#fa7202] rounded-full"></span>
          <span class="text-[#2d2e81] font-bold tracking-widest uppercase text-sm">${C.eyebrow}</span>
        </div>
        <h2 class="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">
          ${C.aboutTitleLine1}<br/>
          <span class="text-[#21b1fe]">${C.aboutTitleHighlight1}</span><br/>
          <span class="text-[#fa7202]">${C.aboutTitleHighlight2}</span>
        </h2>
        <p class="text-lg text-gray-600 leading-relaxed">${C.aboutDesc}</p>
        <div class="grid sm:grid-cols-2 gap-6 pt-6">
          ${(feats || []).map((f: any) => `
          <div class="bg-gray-50 p-6 rounded-2xl border border-gray-100 hover:shadow-lg transition-all" style="${f.color ? `border-color:${f.color}33;` : ""}">
            <div class="w-12 h-12 bg-white rounded-xl shadow-sm flex items-center justify-center text-xl mb-4" style="${f.color ? `color:${f.color};` : "color:#7dd958;"}"><i class="${f.icon || "fa-solid fa-check"}"></i></div>
            <h4 class="font-bold text-gray-900 mb-2">${f.title || ""}</h4>
            <p class="text-sm text-gray-500">${f.desc || ""}</p>
          </div>`).join("")}
        </div>
      </div>
      <div class="relative order-1 lg:order-2 h-[500px] sm:h-[600px] w-full flex items-center justify-center lg:justify-end">
        <div class="absolute right-0 top-10 w-[80%] h-[80%] rounded-[2rem] overflow-hidden shadow-2xl z-10 border-8 border-white transform rotate-2 hover:rotate-0 transition-transform duration-500">
          <div class="absolute inset-0 bg-gradient-to-t from-[#2d2e81]/60 to-transparent z-10"></div>
          <img src="${C.mainImage}" alt="${C.mainImageAlt}" class="w-full h-full object-cover"/>
        </div>
        <div class="absolute left-0 bottom-10 w-[55%] h-[55%] rounded-full overflow-hidden shadow-[0_20px_50px_rgba(45,46,129,0.3)] z-20 border-8 border-white transform -translate-y-4 hover:scale-105 transition-transform duration-500">
          <img src="${C.secondaryImage}" alt="${C.secondaryImageAlt}" class="w-full h-full object-cover"/>
        </div>
        <div class="absolute -left-4 top-1/4 z-30 bg-white px-6 py-4 rounded-2xl shadow-xl border border-gray-100 animate-[bounce_3s_infinite]">
          <div class="flex items-center gap-4">
            <div class="text-4xl font-black text-[#fa7202]">${C.aboutBadgeValue}</div>
            <div class="leading-tight text-sm font-bold text-gray-700">${C.aboutBadgeLabel}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>`;
    }

    case "services": {
      if (c.sectionStyle === "certificaciones") {
        return `
<section id="capacitaciones" class="graduate-poppins bg-white">
  <div class="relative px-6">
    <div class="absolute inset-x-0 top-0 h-1/2 bg-[#f6f6ff]"></div>
    <div class="relative max-w-[715px] mx-auto rounded-[32px] border border-[#a8dcfa] bg-[#d6effe] px-6 md:px-10 py-8 flex flex-col md:flex-row items-center gap-5 text-center md:text-left">
      <i class="${c.promoIcon || "fa-solid fa-user-graduate"} text-5xl text-[#5d6b7a]"></i>
      <div class="flex-1 text-[#5d6b7a]">
        <p class="text-sm font-medium">${c.promoEyebrow || "Potencia tu talento"}</p>
        <h2 class="text-xl font-semibold leading-tight">${c.promoTitle || "Con nuestras capacitaciones certificadas"}</h2>
      </div>
      <a href="${c.promoButtonUrl || "/cursos"}" class="${CERT_BTN_ORANGE} shrink-0">${c.promoButtonText || "Ver capacitaciones"}</a>
    </div>
  </div>
  <div class="max-w-7xl mx-auto px-6 pt-16 lg:pt-[90px] pb-16 lg:pb-20 grid lg:grid-cols-2 gap-7">
    ${(c.offers || [
      { eyebrow: "Oferta", title: "Inscríbete con un amigo y obtén un descuento en tu matrícula", value: "25%", valueLabel: "de descuento", buttonText: "Inscríbete aquí", buttonUrl: "#contacto", image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=1200&auto=format&fit=crop" },
      { eyebrow: "Oferta", title: "Descuentos especiales para grupos empresariales ¡Capacita a tu equipo ahora!", value: "35%", valueLabel: "de descuento", buttonText: "Inscríbete aquí", buttonUrl: "#contacto", image: "https://images.unsplash.com/photo-1580582932707-520aed937b7b?q=80&w=1200&auto=format&fit=crop" },
    ]).map((o: any, i: number) => `
    <div class="relative rounded-[32px] overflow-hidden isolate min-h-[264px] flex items-center ${i % 2 ? "bg-[#2d2e81]" : "bg-[#fa7202]"}">
      ${o.image ? `<img src="${o.image}" alt="" class="absolute inset-0 w-full h-full object-cover grayscale"/>` : ""}
      <div class="absolute inset-0 ${i % 2 ? "bg-[#2d2e81]" : "bg-[#fa7202]"} ${o.image ? "mix-blend-multiply" : ""}"></div>
      <div class="relative w-full p-8 md:px-14 flex flex-col sm:flex-row sm:items-center justify-between gap-6 text-white">
        <div class="max-w-[300px]">
          <p class="text-xs font-medium">${o.eyebrow || ""}</p>
          <h3 class="text-xl font-semibold leading-tight">${o.title || ""}</h3>
          <a href="${o.buttonUrl || "#contacto"}" class="mt-5 ${i % 2 ? CERT_BTN_ORANGE : CERT_BTN_WHITE + " text-[#fa7202]"}">${o.buttonText || "Inscríbete aquí"}</a>
        </div>
        <div class="shrink-0">
          <p class="text-6xl xl:text-[80px] font-extrabold leading-none">${o.value || ""}</p>
          <p class="mt-1 text-sm font-medium">${o.valueLabel || ""}</p>
        </div>
      </div>
    </div>`).join("")}
  </div>
</section>`;
      }
      return `
<section id="${C.servicesId}" class="py-24 bg-[#f8fafc] relative">
  <div class="max-w-7xl mx-auto px-6">
    <div class="flex flex-col md:flex-row justify-between items-end mb-16 gap-6">
      <div class="max-w-2xl">
        <span class="text-[#fa7202] font-bold tracking-widest uppercase text-sm mb-4 inline-flex items-center gap-2"><i class="${C.servicesEyebrowIcon}"></i> ${C.servicesEyebrow}</span>
        <h2 class="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">${C.servicesTitleLine1}<br/>${C.servicesTitleLine2} <span class="text-[#21b1fe]">${C.servicesHighlight}</span></h2>
      </div>
      <p class="text-gray-500 max-w-md md:text-right pb-2">${C.servicesSubtitle}</p>
    </div>
    <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
      ${(C.servicesCards || []).map((card: any) => {
        if (card.dark) {
          return `
      <div class="${card.colSpan || ""} bg-gradient-to-br from-gray-900 to-[#0a0b2e] rounded-[2rem] p-8 md:p-10 shadow-xl hover:shadow-2xl transition-all duration-300 group relative overflow-hidden text-white flex flex-col justify-center">
        <div class="absolute right-0 top-0 w-full h-full bg-[url('data:image/svg+xml;base64,${gradDotGrid}')]"></div>
        <div class="absolute right-10 bottom-10 opacity-10 group-hover:opacity-20 transition-opacity duration-500 transform group-hover:scale-110">
          <i class="${card.icon || "fa-solid fa-users-gear"} text-9xl"></i>
        </div>
        <div class="relative z-10 flex flex-col md:flex-row gap-8 items-center justify-between">
          <div class="max-w-lg">
            <div class="inline-block px-3 py-1 bg-[#7dd958]/20 text-[#7dd958] rounded-full text-xs font-bold uppercase tracking-wider mb-4 border border-[#7dd958]/30">${card.badge || ""}</div>
            <h3 class="text-3xl font-bold mb-3">${card.title || ""}</h3>
            <p class="text-gray-400 leading-relaxed text-sm">${card.desc || ""}</p>
          </div>
          <a href="${card.buttonUrl || "#"}" class="flex-shrink-0 bg-white text-gray-900 font-bold py-4 px-8 rounded-full hover:bg-gray-100 transition-transform transform hover:scale-105 shadow-lg">${card.buttonText || "Agendar"}</a>
        </div>
      </div>`;
        }
        const cardChecks = typeof card.checks === "string"
          ? card.checks.split(",").map((s: string) => s.trim()).filter(Boolean)
          : (card.checks || []);
        if (cardChecks.length) {
          return `
      <div class="${card.colSpan || ""} bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 group relative overflow-hidden">
        <div class="absolute -right-20 -top-20 w-64 h-64 bg-gradient-to-br ${card.blob || "from-blue-100"} to-transparent rounded-full opacity-50 group-hover:scale-150 transition-transform duration-700"></div>
        <div class="relative z-10 flex flex-col h-full justify-between">
          <div>
            <div class="w-16 h-16 bg-gradient-to-br ${card.iconBg || "from-[#2d2e81] to-blue-600"} text-white rounded-2xl flex items-center justify-center text-2xl mb-8 shadow-lg ${card.iconShadow || "shadow-blue-500/30"}"><i class="${card.icon || "fa-solid fa-bullhorn"}"></i></div>
            <h3 class="${card.titleSize || "text-3xl"} font-bold mb-4 text-gray-900">${card.title || ""}</h3>
            <p class="text-gray-600 leading-relaxed max-w-lg mb-8">${card.desc || ""}</p>
          </div>
          <ul class="grid sm:grid-cols-2 gap-3 text-sm text-gray-700 font-medium">
            ${cardChecks.map((ch: string) => `<li class="flex items-center gap-2"><i class="fa-solid fa-circle-check text-[#7dd958]"></i> ${ch}</li>`).join("")}
          </ul>
        </div>
      </div>`;
        }
        return `
      <div class="bg-white rounded-[2rem] p-8 md:p-10 shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-300 group relative overflow-hidden flex flex-col">
        <div class="absolute -right-20 -top-20 w-64 h-64 bg-gradient-to-br ${card.blob || "from-orange-100"} to-transparent rounded-full opacity-50 group-hover:scale-150 transition-transform duration-700"></div>
        <div class="relative z-10 flex-grow">
          <div class="w-14 h-14 bg-gradient-to-br ${card.iconBg || "from-[#fa7202] to-[#ffb347]"} text-white rounded-2xl flex items-center justify-center text-xl mb-6 shadow-lg ${card.iconShadow || "shadow-orange-500/30"}"><i class="${card.icon || "fa-solid fa-pen-nib"}"></i></div>
          <h3 class="${card.titleSize || "text-2xl"} font-bold mb-3 text-gray-900">${card.title || ""}</h3>
          <p class="text-gray-600 leading-relaxed text-sm mb-6">${card.desc || ""}</p>
        </div>
        <div class="relative z-10 mt-auto pt-4">
          <a href="${card.linkUrl || "#contacto"}" class="${card.linkColor || "text-[#fa7202]"} font-bold text-sm inline-flex items-center gap-2 group-hover:gap-3 transition-all">${card.linkText || "Saber más"} <i class="fa-solid fa-arrow-right text-xs"></i></a>
        </div>
      </div>`;
      }).join("")}
    </div>
  </div>
</section>`;
    }

    case "features": {
      // "catalogo" = la misma sección con pestañas; cada curso va en la segunda si su categoría es la de esa pestaña.
      if (c.sectionStyle === "certificaciones" || c.sectionStyle === "catalogo") {
        const catalog = c.sectionStyle === "catalogo";
        const tabs = [c.tabCourses || "Cursos", c.tabTrainings || "Capacitaciones"];
        const same = (v: any) => String(v || "").trim().toLowerCase() === String(tabs[1]).trim().toLowerCase();
        const hasTrainings = (c.courses || []).some((item: any) => same(item.category));
        const pick = "var r=this.closest('section'),i=this.dataset.tab,n=0;r.querySelectorAll('[data-tab]').forEach(function(b){var on=b===this;b.setAttribute('aria-pressed',on);b.classList.toggle('graduate-tab-on',on)},this);r.querySelectorAll('[data-group]').forEach(function(e){var on=e.dataset.group===i;e.style.display=on?'':'none'})";
        return `
<section id="academia" class="graduate-poppins bg-[#f6f6ff]">
  <div class="max-w-7xl mx-auto px-6 pt-20 lg:pt-[104px] pb-14">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
      <div>
        <span class="${CERT_PILL}">${c.coursesEyebrow || "Nuestros cursos"}</span>
        <h2 class="${CERT_TITLE} max-w-md">${c.coursesTitle || "Cursos Certificados con Aval Oficial"}</h2>
      </div>
      <a href="${c.coursesButtonUrl || "/cursos"}" class="${CERT_BTN_ORANGE} self-start md:self-auto shrink-0">${c.coursesButtonText || "Ver cursos"}</a>
    </div>
    ${catalog ? `<div class="mt-12 lg:mt-[74px] flex flex-wrap gap-4">
      ${tabs.map((t: string, i: number) => `<button type="button" data-tab="${i}" aria-pressed="${i ? "false" : "true"}" onclick="${pick}" class="graduate-tab ${i ? "" : "graduate-tab-on"} h-14 px-8 rounded-2xl border border-[#fa7202] text-base font-medium transition-colors">${t}</button>`).join("")}
    </div>` : ""}
    <div class="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-8 xl:gap-[58px]">
      ${(c.courses || []).map((course: any) => `
      <div ${catalog ? `data-group="${same(course.category) ? 1 : 0}" ${same(course.category) ? 'style="display:none"' : ""}` : ""} class="bg-white rounded-[18px] p-2.5 pb-5 flex flex-col">
        <div class="relative h-[272px] rounded-[18px] overflow-hidden bg-[#d9d9d9]">
          ${course.image ? `<img src="${course.image}" alt="${course.title || "Curso"}" class="w-full h-full object-cover"/>` : ""}
          ${course.duration ? `<span class="absolute top-4 left-5 inline-flex items-center gap-2 h-12 px-5 rounded-full bg-[#fa7202] text-white text-base font-medium"><i class="fa-regular fa-clock"></i>${course.duration}</span>` : ""}
        </div>
        <div class="px-5 pt-5 flex flex-col flex-1">
          <h3 class="text-xl font-semibold leading-tight text-black flex-1">${course.title || ""}</h3>
          <ul class="mt-5 pt-5 border-t border-gray-100 space-y-3 text-base text-gray-500">
            ${course.pricePresencial ? `<li class="flex items-center justify-between gap-3"><span class="flex items-center gap-2.5"><i class="fa-regular fa-user w-4 text-center text-[#fa7202]"></i>${course.labelPresencial || "Presencial"}</span><span>${course.pricePresencial}</span></li>` : ""}
            ${course.priceOnline ? `<li class="flex items-center justify-between gap-3"><span class="flex items-center gap-2.5"><i class="fa-solid fa-video w-4 text-center text-[#fa7202]"></i>${course.labelOnline || "Online"}</span><span>${course.priceOnline}</span></li>` : ""}
            ${course.note ? `<li class="flex items-center gap-2.5"><i class="fa-solid fa-award w-4 text-center text-[#fa7202]"></i>${course.note}</li>` : ""}
          </ul>
        </div>
        <a href="${course.buttonUrl || "#contacto"}" class="mt-5 mx-1 h-[51px] rounded-full bg-[#fa7202] hover:bg-[#e86602] text-white text-lg font-medium flex items-center justify-center transition-colors">${course.buttonText || "Inscríbete aquí"}</a>
      </div>`).join("")}
      ${catalog && !hasTrainings ? `<p data-group="1" style="display:none" class="md:col-span-2 lg:col-span-3 bg-white rounded-[18px] px-8 py-14 text-center text-base text-gray-500">${c.trainingsEmptyText || "Pronto publicaremos nuestras capacitaciones. Escríbenos y te contamos."}</p>` : ""}
    </div>
  </div>
</section>`;
      }
      const courses = (C.courses && C.courses.length ? C.courses : C.courses) || [];
      return `
<section id="academia" class="py-24 bg-white relative overflow-hidden">
  <div class="absolute top-0 right-0 w-96 h-96 bg-[#fa7202]/5 rounded-full blur-[120px] pointer-events-none"></div>
  <div class="max-w-7xl mx-auto px-6 relative z-10">
    <div class="text-center max-w-3xl mx-auto mb-16">
      <div class="inline-flex items-center gap-2 bg-[#fa7202]/10 text-[#fa7202] px-4 py-1.5 rounded-full text-xs font-bold tracking-widest uppercase mb-6"><i class="${C.academiaEyebrowIcon}"></i> ${C.academiaEyebrow}</div>
      <h2 class="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight">${C.academiaTitleLine1}<br/><span class="text-[#fa7202]">${C.academiaHighlight}</span></h2>
      <p class="mt-5 text-gray-500 text-lg">${C.academiaRightText}</p>
    </div>
    <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
      ${(courses || []).map((course: any) => `
      <div class="group bg-white border border-gray-200 rounded-3xl overflow-hidden shadow-sm hover:shadow-2xl hover:-translate-y-1 transition-all flex flex-col">
        <div class="relative overflow-hidden h-52">
          <img src="${course.image || "https://placehold.co/600x400/f97316/white?text=Curso"}" alt="${course.title || "Curso"}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"/>
          ${course.badge ? `<span class="absolute top-4 left-4 px-3 py-1 bg-[#fa7202] rounded-full text-xs text-white font-bold shadow-lg">${course.badge}</span>` : ""}
        </div>
        <div class="p-6 flex flex-col flex-1">
          <h3 class="text-xl font-bold text-gray-900 mb-2">${course.title || ""}</h3>
          <p class="text-gray-500 text-sm leading-relaxed mb-5 flex-1">${course.desc || ""}</p>
          <div class="flex items-center justify-between">
            ${course.duration ? `<span class="text-sm font-semibold text-gray-400 flex items-center gap-1.5"><i class="fa-regular fa-clock"></i>${course.duration}</span>` : `<span></span>`}
            <a href="${course.buttonUrl || C.academiaLinkUrl}" class="inline-flex items-center gap-2 bg-[#fa7202] text-white text-sm font-bold py-2.5 px-5 rounded-full hover:bg-[#e86602] transition-colors shadow-lg shadow-[#fa7202]/25">${course.buttonText || "Inscríbete"}<i class="fa-solid fa-arrow-right"></i></a>
          </div>
        </div>
      </div>`).join("")}
    </div>
    <div class="text-center mt-12">
      <a href="${C.academiaLinkUrl}" class="inline-flex items-center gap-2 text-[#fa7202] font-bold hover:underline">${C.academiaLinkText}<i class="fa-solid fa-arrow-right"></i></a>
    </div>
  </div>
</section>`;
    }

    case "testimonials": {
      if (c.sectionStyle === "certificaciones") {
        const quotes = c.testimonials || [];
        const isFile = /\.(mp4|webm)(\?|$)/i.test(c.videoUrl || "");
        const go = "var r=this.closest('.graduate-testi'),t=r.querySelector('.graduate-track'),i=+this.dataset.i;t.scrollTo({left:t.clientWidth*i,behavior:'smooth'})";
        const sync = "var i=Math.round(this.scrollLeft/this.clientWidth);this.closest('.graduate-testi').querySelectorAll('[data-i]').forEach(function(d,n){d.style.opacity=n===i?1:.25})";
        return `
<section class="graduate-poppins bg-white relative">
  <div class="absolute inset-x-0 bottom-0 top-[40%] lg:top-[290px] bg-[#2d2e81]"></div>
  <div class="relative max-w-[1188px] mx-auto px-6 pt-10">
    <div class="grid ${c.videoImage || c.videoUrl ? "lg:grid-cols-[minmax(0,1fr)_458px]" : ""} gap-5">
      <div class="graduate-testi bg-white rounded-[32px] shadow-[0_10px_30px_rgba(0,0,0,0.12)] px-6 py-8 md:px-[82px] md:py-8 min-h-[468px] flex flex-col min-w-0">
        <div><span class="${CERT_PILL}">${c.testiPill || "Testimonios"}</span></div>
        <h2 class="${CERT_TITLE} max-w-[420px]">${c.testiHeadline || "Historias de Éxito: Nuestra Mejor Garantía"}</h2>
        <div class="graduate-track mt-7 flex-1 flex overflow-x-auto snap-x snap-mandatory" style="scrollbar-width:none" onscroll="${sync}">
          ${quotes.map((t: any) => `
          <div class="w-full shrink-0 snap-start flex flex-col justify-between gap-7">
            <p class="text-base text-gray-500 leading-[1.45]">${t.quote || ""}</p>
            <div class="flex items-center gap-4">
              ${t.avatar ? `<img src="${t.avatar}" alt="${t.name || ""}" class="w-[68px] h-[68px] rounded-full object-cover"/>` : `<div class="w-[68px] h-[68px] rounded-full bg-[#d9d9d9]"></div>`}
              <div>
                <p class="text-xl font-semibold text-black">${t.name || ""}</p>
                <p class="text-base text-[#2d2e81]">${t.role || ""}</p>
              </div>
            </div>
          </div>`).join("")}
        </div>
        ${quotes.length > 1 ? `<div class="mt-6 flex justify-center gap-2">${quotes.map((_t: any, i: number) => `<button type="button" data-i="${i}" aria-label="Testimonio ${i + 1}" class="w-2.5 h-2.5 rounded-full bg-[#fa7202]" style="opacity:${i ? ".25" : "1"}" onclick="${go}"></button>`).join("")}</div>` : ""}
      </div>
      ${c.videoImage || c.videoUrl ? `<div class="relative rounded-[32px] overflow-hidden min-h-[468px] bg-[#d9d9d9]">
        ${isFile ? `<video src="${c.videoUrl}" poster="${c.videoImage || ""}" controls playsinline preload="none" class="absolute inset-0 w-full h-full object-cover"></video>` : `
        ${c.videoImage ? `<img src="${c.videoImage}" alt="${c.testiPill || "Testimonios"}" class="absolute inset-0 w-full h-full object-cover"/>` : ""}
        ${c.videoUrl ? `<a href="${c.videoUrl}" target="_blank" rel="noopener" aria-label="Ver video" class="absolute inset-0 flex items-center justify-center group"><span class="w-[120px] h-[120px] rounded-full bg-white text-[#fa7202] text-5xl flex items-center justify-center group-hover:scale-105 transition-transform"><i class="fa-regular fa-circle-play"></i></span></a>` : ""}`}
      </div>` : ""}
    </div>
  </div>
  <div class="relative max-w-7xl mx-auto px-6 pt-16 lg:pt-[92px] pb-16 lg:pb-[96px] grid grid-cols-2 lg:grid-cols-4 gap-y-12 text-white text-center">
    ${(c.resultStats || [
      { value: "+200", label: "Estudiantes" },
      { value: "+50", label: "Empresas capacitadas" },
      { value: "+5", label: "Años de Experiencia" },
      { value: "100%", label: "De satisfacción" },
    ]).map((r: any, i: number) => `
    <div class="px-2 ${i ? "lg:border-l border-white" : ""}">
      <p class="text-5xl xl:text-[78px] font-bold leading-none">${r.value || ""}</p>
      <p class="mt-3 mx-auto max-w-[130px] text-base font-medium leading-tight">${r.label || ""}</p>
    </div>`).join("")}
  </div>
</section>`;
      }
      const items = (C.testimonials && C.testimonials.length ? C.testimonials : C.testimonials) || [];
      return `
<section class="py-24 bg-white relative overflow-hidden">
  <div class="absolute top-0 right-0 w-1/3 h-full bg-gray-50 -skew-x-12 transform origin-top border-l border-gray-100 z-0"></div>
  <div class="max-w-7xl mx-auto px-6 relative z-10">
    <div class="text-center max-w-2xl mx-auto mb-16">
      <div class="inline-flex items-center justify-center gap-2 px-4 py-1.5 bg-[#7dd958]/10 text-[#7dd958] rounded-full font-bold uppercase tracking-widest text-sm mb-4"><i class="fa-solid fa-star"></i> ${C.testiEyebrow}</div>
      <h2 class="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6">${C.testiTitleLine1} <span class="text-[#7dd958]">${C.testiHighlight}</span></h2>
      <p class="text-gray-500 text-lg">${C.testiSubtitle}</p>
    </div>
    <div class="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto">
      ${(items || []).map((t: any, i: number) => {
        const stars = `<div class="flex items-center gap-1 ${t.starColor || "text-[#fa7202]"} ${t.large ? "mb-6 text-lg" : "mb-4 text-sm"}"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></div>`;
        if (t.large) {
          return `
      <div class="md:col-span-2 bg-gradient-to-br ${t.gradient || "from-[#2d2e81] to-[#0a0b2e]"} rounded-3xl p-8 md:p-10 shadow-xl text-white relative overflow-hidden group hover:-translate-y-1 transition-transform">
        <div class="absolute right-0 top-0 opacity-10 text-9xl leading-none transform translate-x-4 -translate-y-4 font-serif">&quot;</div>
        <div class="relative z-10 h-full flex flex-col justify-between">
          ${stars}
          <p class="text-xl md:text-2xl font-medium leading-relaxed mb-8">${t.quote || ""}</p>
          <div class="flex items-center gap-4">
            <div class="relative">
              <img src="${t.avatar || ""}" alt="${t.name || ""}" class="w-14 h-14 rounded-full border-2 border-white/20 object-cover"/>
              ${t.online ? `<div class="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-2 border-[#0a0b2e] rounded-full"></div>` : ""}
            </div>
            <div>
              <h4 class="font-bold text-lg">${t.name || ""}</h4>
              <p class="text-sm ${t.roleColor || "text-blue-200"}">${t.role || ""}</p>
            </div>
          </div>
        </div>
      </div>`;
        }
        return `
      <div class="bg-white border border-gray-200 rounded-3xl p-8 shadow-sm hover:shadow-xl ${t.borderHover || ""} transition-all group">
        ${stars}
        <p class="text-gray-600 mb-8 italic">${t.quote || ""}</p>
        <div class="flex items-center gap-3">
          <img src="${t.avatar || ""}" alt="${t.name || ""}" class="w-10 h-10 rounded-full bg-gray-100 object-cover"/>
          <div>
            <h4 class="font-bold text-gray-900 text-sm">${t.name || ""}</h4>
            <p class="text-xs text-gray-500">${t.role || ""}</p>
          </div>
        </div>
      </div>`;
      }).join("")}
      <div class="md:col-span-3 bg-gray-50 rounded-3xl p-8 border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-6 mt-2">
        <div>
          <h4 class="font-bold text-gray-900 mb-1" data-ed="clientsHeading">${c.clientsHeading || "Marcas que confían en nosotros"}</h4>
          <p class="text-sm text-gray-500" data-ed="clientsSubheading">${c.clientsSubheading || "Agencia avalada por cientos de casos reales."}</p>
        </div>
        <div class="flex flex-wrap items-center gap-6 md:gap-10 opacity-60 grayscale hover:grayscale-0 transition-all duration-500">
          ${(C.brands || []).map((b: any) => `<div class="${b.classes || "text-xl md:text-2xl font-black"}">${b.title || ""}<span style="color:${b.color || "#2d2e81"}">${b.accent || ""}</span></div>`).join("")}
        </div>
      </div>
    </div>
  </div>
</section>`;
    }

    case "gallery": {
      // "blog" = página del blog: fondo claro y botón de consulta. Al publicar, las tarjetas son los artículos del sitio.
      const index = c.sectionStyle === "blog";
      return `
<section id="blog" class="graduate-poppins ${index ? "bg-[#f6f6ff]" : "bg-white"}">
  <div class="max-w-7xl mx-auto px-6 pt-16 ${index ? "lg:pt-[76px]" : "lg:pt-[120px]"} pb-16">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
    <div>
    <span class="${CERT_PILL}">${c.blogEyebrow || "Nuestro Blog"}</span>
    <h2 class="${CERT_TITLE} ${index ? "max-w-[560px]" : "max-w-[380px]"}">${c.blogTitle || "Descubre, Aprende y Crece"}</h2>
    </div>
    ${c.blogButtonText ? `<a href="${c.blogButtonUrl || "#contacto"}" class="${CERT_BTN_ORANGE} self-start md:self-auto shrink-0">${c.blogButtonText}</a>` : ""}
    </div>
    <div class="mt-9 grid md:grid-cols-2 lg:grid-cols-3 gap-10 xl:gap-[60px]">
      ${(c.posts || [
        { title: "Certificaciones Avaladas: Tu Pasaporte al Éxito", desc: "Descubre cómo nuestras certificaciones reconocidas por el Ministerio del Trabajo y la SENESCYT pueden impulsar tu carrera y abrir nuevas oportunidades.", image: "https://images.unsplash.com/photo-1571260899304-425eee4c7efc?q=80&w=800&auto=format&fit=crop", linkText: "Ver artículo", url: "/blog" },
        { title: "Capacita a Tu Equipo y Potencia Resultados", desc: "Conoce los beneficios de nuestras capacitaciones para grupos empresariales y cómo mejorar el rendimiento de tu equipo con formación de calidad.", image: "https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=800&auto=format&fit=crop", linkText: "Ver artículo", url: "/blog" },
        { title: "Cursos Actualizados para el Mundo Laboral", desc: "Explora nuestros cursos diseñados por profesionales del sector y mantente a la vanguardia con conocimientos clave para el mercado actual.", image: "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?q=80&w=800&auto=format&fit=crop", linkText: "Ver artículo", url: "/blog" },
      ]).map((p: any) => `
      <article class="flex flex-col">
        <img src="${p.image || ""}" alt="${p.title || ""}" class="w-full h-[260px] lg:h-[310px] object-cover rounded-[40px] bg-[#d9d9d9]"/>
        <h3 class="mt-9 text-xl font-semibold leading-tight text-black">${p.title || ""}</h3>
        <p class="mt-5 text-base text-gray-500 leading-snug flex-1">${p.desc || ""}</p>
        <a href="${p.url || "/blog"}" class="mt-6 inline-flex items-center gap-3 text-base font-medium text-[#2d2e81] group">${p.linkText || "Ver artículo"}<span class="w-[34px] h-[34px] rounded-full bg-[#2d2e81] text-white text-sm flex items-center justify-center"><i class="fa-solid fa-arrow-right -rotate-45"></i></span></a>
      </article>`).join("")}
    </div>
  </div>
</section>`;
    }

    case "cta":
      if (c.sectionStyle === "certificaciones") {
        return `
<section class="graduate-poppins ${c.ctaTone === "claro" ? "bg-[#f6f6ff]" : "bg-white"} relative pt-20">
  <div class="absolute inset-x-0 bottom-0 h-[117px] bg-[#2d2e81]"></div>
  <div class="relative px-6">
    <div class="relative max-w-[966px] mx-auto min-h-[234px]">
      <div class="absolute inset-0 rounded-[40px] overflow-hidden isolate bg-[#fa7202]">
        ${c.ctaBackground ? `<img src="${c.ctaBackground}" alt="" class="absolute inset-0 w-full h-full object-cover grayscale"/><div class="absolute inset-0 bg-[#fa7202] mix-blend-multiply"></div>` : ""}
      </div>
      ${c.ctaImage ? `<img src="${c.ctaImage}" alt="" class="hidden md:block absolute left-6 bottom-0 h-[313px] w-auto max-w-[300px] object-contain object-bottom"/>` : ""}
      <div class="relative min-h-[234px] flex flex-col justify-center items-start px-8 py-10 ${c.ctaImage ? "md:pl-[356px]" : "md:items-center md:text-center"}">
        <h2 class="text-2xl md:text-[32px] font-semibold leading-tight text-white max-w-[460px]">${c.ctaHeadline || "¡Da el siguiente paso en tu crecimiento profesional!"}</h2>
        <a href="${c.ctaButtonUrl || "#contacto"}" class="mt-5 ${CERT_BTN_WHITE} text-[#fa7202]">${c.ctaButtonText || "Inscríbete aquí"}</a>
      </div>
    </div>
  </div>
</section>`;
      }
      return `
<section class="py-24 bg-white relative overflow-hidden">
  <div class="max-w-7xl mx-auto px-6 relative z-10">
    <div class="bg-[#0a0b2e] rounded-[3rem] p-10 md:p-20 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-12 shadow-2xl">
      <div class="absolute -top-32 -left-32 w-96 h-96 bg-[#21b1fe]/30 rounded-full blur-[100px]"></div>
      <div class="absolute -bottom-32 -right-32 w-96 h-96 bg-[#7dd958]/30 rounded-full blur-[100px]"></div>
      <div class="absolute inset-0 opacity-20 bg-[url('data:image/svg+xml;base64,${gradLineGrid}')]"></div>
      <div class="relative z-10 md:w-1/2">
        <div class="inline-flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs font-bold uppercase tracking-widest text-[#7dd958] mb-6">
          <span class="w-2 h-2 rounded-full bg-[#7dd958] animate-pulse"></span>
          ${C.ctaBadge}
        </div>
        <h2 class="text-4xl md:text-5xl font-extrabold text-white mb-6 leading-tight">${C.ctaTitleLine1}<br/><span class="text-[#21b1fe]">${C.ctaHighlight}</span></h2>
        <p class="text-lg text-gray-400 mb-8 max-w-md">${C.ctaSubtitle}</p>
      </div>
      <div class="relative z-10 md:w-1/2 flex flex-col items-center md:items-end">
        <div class="bg-white/5 backdrop-blur-xl border border-white/10 p-8 rounded-3xl w-full max-w-sm text-center shadow-xl">
          <div class="w-20 h-20 bg-gradient-to-br from-green-400 to-green-600 rounded-2xl mx-auto flex items-center justify-center text-white text-4xl mb-6 shadow-[0_10px_30px_rgba(34,197,94,0.3)] transform -translate-y-12"><i class="fa-brands fa-whatsapp"></i></div>
          <h3 class="text-2xl font-bold text-white mb-2 -mt-8">${C.cardTitle}</h3>
          <p class="text-gray-400 text-sm mb-6">${C.cardSubtitle}</p>
          <a href="https://wa.me/${C.whatsappNumber}" target="_blank" rel="noopener" class="block w-full bg-white text-gray-900 font-bold py-4 px-6 rounded-xl hover:bg-gray-100 transition-colors shadow-lg">${C.whatsappButtonText}</a>
        </div>
      </div>
    </div>
  </div>
</section>`;

    // Página de contacto: datos de la academia, formulario (llega a Leads) y mapa.
    case "contact": {
      const action = site?.tenantId ? `${apiBaseUrl || ""}/api/v1/leads/submit/${site.tenantId}` : "#";
      const field = "mt-2 w-full h-[52px] px-5 rounded-2xl border border-gray-300 bg-white text-base text-black placeholder:text-gray-400 focus:border-[#fa7202] focus:ring-1 focus:ring-[#fa7202]";
      const label = "block text-sm font-medium text-black";
      const card = "flex items-center gap-4 rounded-[20px] bg-white p-5";
      const icon = "w-12 h-12 shrink-0 rounded-full bg-[#fa7202] text-white text-lg flex items-center justify-center";
      return `
<section id="formulario" class="graduate-poppins bg-[#f6f6ff]">
  <div class="max-w-7xl mx-auto px-6 py-16 lg:py-[100px]">
    <div class="grid lg:grid-cols-[1fr_1.25fr] gap-12 xl:gap-[60px] items-start">
      <div>
        <span class="${CERT_PILL}">${c.contactEyebrow || "Contáctanos"}</span>
        <h2 class="${CERT_TITLE} max-w-[460px]">${c.contactHeadline || "Estamos listos para ayudarte"}</h2>
        <p class="mt-5 max-w-[460px] text-base leading-snug text-gray-500">${c.contactText || "Escríbenos y resolveremos tus dudas sobre cursos, horarios e inscripciones."}</p>
        <ul class="mt-8 space-y-4">
          ${c.phone ? `<li class="${card}"><span class="${icon}"><i class="fa-solid fa-phone"></i></span><div class="min-w-0"><p class="text-sm text-gray-500">${c.phoneLabel || "Teléfono"}</p><a href="tel:${c.phoneTel || c.phone}" class="text-base font-semibold text-black hover:text-[#fa7202]">${c.phone}</a></div></li>` : ""}
          ${c.whatsappNumber ? `<li class="${card}"><span class="${icon}"><i class="fa-brands fa-whatsapp"></i></span><div class="min-w-0"><p class="text-sm text-gray-500">${c.whatsappLabel || "WhatsApp"}</p><a href="https://wa.me/${c.whatsappNumber}" target="_blank" rel="noopener" class="text-base font-semibold text-black hover:text-[#fa7202]">${c.whatsappButtonText || "Escríbenos por WhatsApp"}</a></div></li>` : ""}
          ${c.email ? `<li class="${card}"><span class="${icon}"><i class="fa-regular fa-envelope"></i></span><div class="min-w-0"><p class="text-sm text-gray-500">${c.emailLabel || "Correo"}</p><a href="mailto:${c.email}" class="text-base font-semibold text-black break-words hover:text-[#fa7202]">${c.email}</a></div></li>` : ""}
          ${c.locationTitle ? `<li class="${card}"><span class="${icon}"><i class="fa-solid fa-location-dot"></i></span><div class="min-w-0"><p class="text-sm text-gray-500">${c.locationLabel || "Dirección"}</p><p class="text-base font-semibold leading-tight text-black">${c.locationTitle}${c.locationSub ? `<br/>${c.locationSub}` : ""}</p></div></li>` : ""}
        </ul>
      </div>
      <form method="POST" action="${action}" data-pub-form class="rounded-[30px] bg-white p-6 sm:p-10">
        <input type="hidden" name="siteId" value="${site?.id || ""}"/>
        <h3 class="text-xl md:text-2xl font-semibold text-black">${c.formTitle || "Envíanos un mensaje"}</h3>
        <div class="mt-7 grid sm:grid-cols-2 gap-5">
          <div class="sm:col-span-2"><label for="contacto-nombre" class="${label}">${c.nameLabel || "Nombre completo"} *</label><input id="contacto-nombre" name="name" type="text" required maxlength="120" autocomplete="name" class="${field}"/></div>
          <div><label for="contacto-correo" class="${label}">${c.formEmailLabel || "Correo electrónico"} *</label><input id="contacto-correo" name="email" type="email" required maxlength="160" autocomplete="email" class="${field}"/></div>
          <div><label for="contacto-telefono" class="${label}">${c.formPhoneLabel || "Teléfono"} *</label><input id="contacto-telefono" name="phone" type="tel" required maxlength="30" autocomplete="tel" class="${field}"/></div>
          ${(c.courseOptions || []).length ? `<div class="sm:col-span-2"><label for="contacto-curso" class="${label}">${c.courseLabel || "Curso de interés"}</label><select id="contacto-curso" name="curso" class="${field}"><option value="">${c.coursePlaceholder || "Selecciona una opción"}</option>${(c.courseOptions || []).map((o: any) => `<option>${o.label || ""}</option>`).join("")}</select></div>` : ""}
          <div class="sm:col-span-2"><label for="contacto-mensaje" class="${label}">${c.messageLabel || "Mensaje"} *</label><textarea id="contacto-mensaje" name="message" required maxlength="2000" rows="5" class="${field.replace("h-[52px]", "py-3.5")}"></textarea></div>
        </div>
        <div data-pub-form-status role="status" style="display:none;margin-top:20px;padding:12px 16px;border-radius:16px;text-align:center;font-weight:500"></div>
        <button type="submit" class="mt-7 w-full h-[52px] rounded-2xl bg-[#fa7202] hover:bg-[#e86602] text-white text-base font-medium transition-colors disabled:opacity-60">${c.formButtonText || "Enviar mensaje"}</button>
      </form>
    </div>
    ${c.mapQuery ? `<iframe title="${c.mapTitle || "Mapa de ubicación"}" src="https://www.google.com/maps?q=${encodeURIComponent(c.mapQuery)}&amp;z=15&amp;output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" class="mt-12 lg:mt-16 block w-full h-[320px] lg:h-[420px] rounded-[30px] border-0 bg-[#d9d9d9]"></iframe>` : ""}
  </div>
</section>`;
    }

    case "footer":
      if (c.sectionStyle === "certificaciones") {
        const head2 = "text-xl font-semibold text-white after:block after:mt-1.5 after:w-7 after:h-0.5 after:bg-white";
        return `
<footer id="contacto" class="graduate-poppins bg-[#2d2e81] text-white">
  <div class="max-w-7xl mx-auto px-6 pt-12 pb-10">
    <div class="grid sm:grid-cols-2 lg:grid-cols-[1.75fr_0.9fr_1.1fr_1.5fr] gap-10">
      <div>
        <a href="${c.brandUrl || "/"}" class="inline-block">${c.footerLogo ? `<img src="${c.footerLogo}" alt="${C.footerBrand}" class="h-[76px] w-auto object-contain"/>` : `<span class="text-3xl font-bold">${C.footerBrand}</span>`}</a>
        <p class="mt-6 text-base leading-snug max-w-[300px]">${c.footerText || "Somos una academia respaldada por el Ministerio del Trabajo y en alianza con empresas privadas reguladas por el Ministerio de Educación."}</p>
        <div class="mt-7 flex gap-3">
          ${(C.socials || []).map((n: any) => `<a href="${n.url || "#"}" aria-label="${n.label || n.icon || "social"}" class="w-8 h-8 rounded-full bg-white text-[#2d2e81] hover:bg-[#fa7202] hover:text-white flex items-center justify-center transition-colors"><i class="${n.icon || "fa-brands fa-facebook-f"}"></i></a>`).join("")}
        </div>
      </div>
      <div>
        <h4 class="${head2}">${c.menuTitle || "Menú"}</h4>
        <ul class="mt-7 space-y-5 text-base font-medium">${(C.navLinks || []).map((l: any) => `<li><a href="${l.url || "#"}" class="hover:text-[#fa7202] transition-colors">${l.label}</a></li>`).join("")}</ul>
      </div>
      <div>
        <h4 class="${head2}">${c.companyTitle || "La empresa"}</h4>
        <ul class="mt-7 space-y-5 text-base font-medium">${(C.legalLinks || []).map((l: any) => `<li><a href="${l.url || "#"}" class="hover:text-[#fa7202] transition-colors">${l.label}</a></li>`).join("")}</ul>
      </div>
      <div>
        <h4 class="${head2}">${c.contactHeading || "Contáctanos"}</h4>
        <ul class="mt-7 space-y-5 text-base font-medium">
          <li class="flex items-center gap-3"><i class="fa-solid fa-phone w-5 text-center"></i><a href="tel:${C.phoneTel}" class="hover:text-[#fa7202] transition-colors">${C.phone}</a></li>
          <li class="flex items-start gap-3"><i class="fa-solid fa-location-dot w-5 text-center mt-1"></i><span class="leading-tight">${C.locationTitle}<br/>${C.locationSub}</span></li>
          <li class="flex items-center gap-3"><i class="fa-regular fa-envelope w-5 text-center"></i><a href="mailto:${C.email}" class="hover:text-[#fa7202] transition-colors">${C.email}</a></li>
        </ul>
      </div>
    </div>
    <p class="mt-16 text-center text-sm font-medium">${C.copyright}</p>
  </div>
</footer>`;
      }
      return `
<footer id="contacto" class="bg-[#030312] text-white pt-20 pb-10 relative overflow-hidden">
  <div class="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#fa7202]/50 to-transparent"></div>
  <div class="absolute -top-40 -right-40 w-96 h-96 bg-[#2d2e81]/10 rounded-full blur-[100px] pointer-events-none"></div>
  <div class="max-w-7xl mx-auto px-6 relative z-10">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 lg:gap-8 mb-16">
      <div class="lg:col-span-4 space-y-8">
        <a href="${C.footerBrandUrl}" class="flex items-center gap-3 group inline-flex">
          <div class="w-12 h-12 bg-gradient-to-br from-[#fa7202] to-[#ffb347] rounded-xl flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-orange-500/20 group-hover:scale-105 transition-transform">${C.footerBrandInitial}</div>
          <span class="text-3xl font-black text-white tracking-tight">${C.footerBrand}</span>
        </a>
        <p class="text-gray-400 leading-relaxed text-sm max-w-sm">${C.footerDesc}</p>
        <div class="flex space-x-3">
          ${(C.socials || []).map((s: any) => `
          <a href="${s.url || "#"}" class="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center transition-all ${s.hover || "hover:bg-[#2d2e81] hover:border-[#2d2e81] hover:text-white"}" aria-label="${s.label || s.icon || "social"}"><i class="${s.icon || "fa-brands fa-facebook-f"}"></i></a>`).join("")}
        </div>
      </div>
      <div class="lg:col-span-2 lg:col-start-6">
        <h4 class="text-white font-bold mb-6 text-sm tracking-widest uppercase">${C.navTitle}</h4>
        <ul class="space-y-4 text-gray-400 text-sm font-medium">
          ${(C.navLinks || []).map((l: any) => `<li><a href="${l.url || "#"}" class="hover:text-[#fa7202] transition-colors relative inline-block group">${l.label}<span class="absolute left-0 -bottom-1 w-0 h-0.5 bg-[#fa7202] transition-all group-hover:w-full"></span></a></li>`).join("")}
        </ul>
      </div>
      <div class="lg:col-span-3">
        <h4 class="text-white font-bold mb-6 text-sm tracking-widest uppercase">${C.contactTitle}</h4>
        <ul class="space-y-5 text-gray-400 text-sm">
          <li class="flex items-start gap-4 group cursor-pointer">
            <div class="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 text-[#fa7202] group-hover:bg-[#fa7202] group-hover:text-white transition-colors"><i class="fa-solid fa-location-dot"></i></div>
            <div class="pt-1">
              <p class="text-white font-semibold">${C.locationTitle}</p>
              <p class="text-xs mt-1 opacity-70">${C.locationSub}</p>
            </div>
          </li>
          <li class="flex items-center gap-4 group cursor-pointer">
            <div class="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 text-[#7dd958] group-hover:bg-[#7dd958] group-hover:text-white transition-colors"><i class="fa-solid fa-phone"></i></div>
            <a href="tel:${C.phoneTel}" class="text-white font-medium hover:text-[#7dd958] transition-colors">${C.phone}</a>
          </li>
          <li class="flex items-center gap-4 group cursor-pointer">
            <div class="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 text-[#21b1fe] group-hover:bg-[#21b1fe] group-hover:text-white transition-colors"><i class="fa-solid fa-envelope"></i></div>
            <a href="mailto:${C.email}" class="text-white font-medium hover:text-[#21b1fe] transition-colors">${C.email}</a>
          </li>
        </ul>
      </div>
    </div>
    <div class="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
      <div class="text-gray-500 text-sm">${C.copyright}</div>
      <div class="flex gap-6 text-sm font-medium text-gray-500">
        ${(C.legalLinks || []).map((l: any) => `<a href="${l.url || "#"}" class="hover:text-white transition-colors">${l.label}</a>`).join("")}
        <a href="/dejar-opinion" class="hover:text-white transition-colors" data-ed="reviewLinkText">${c.reviewLinkText || "Dejar una reseña"}</a>
      </div>
    </div>
  </div>
  <div class="w-full overflow-hidden flex justify-center mt-8 pointer-events-none opacity-[0.02] select-none">
    <h1 class="text-[15vw] font-black tracking-tighter leading-none text-white whitespace-nowrap">${C.giantText}</h1>
  </div>
</footer>`;

    default:
      return null;
  }
}