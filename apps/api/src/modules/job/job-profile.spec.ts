import { normalizeJobProfile } from "./job-profile";

const media = {
  title: "Rediseño de app",
  mediaUrl: "https://cdn.klibix.com/job/u1/portafolio/a.jpg",
  mediaType: "image" as const,
};

describe("normalizeJobProfile (landing del freelancer)", () => {
  it("acepta proyectos con imagen o video subidos a la plataforma", () => {
    const data = normalizeJobProfile(
      {
        displayName: "Ana Torres",
        headline: "Diseñadora UX/UI",
        bio: "Diseño productos digitales claros y fáciles de usar.",
        city: "Quito",
        country: "Ecuador",
        portfolio: [
          media,
          {
            title: "Demo del producto",
            mediaUrl: "/uploads/tenant/job-portfolio/demo.mp4",
            mediaType: "video",
            description: "Recorrido por el flujo principal.",
          },
        ],
      },
      "freelancer",
    );

    expect(data.portfolio).toEqual([
      { ...media, description: null },
      {
        title: "Demo del producto",
        mediaUrl: "/uploads/tenant/job-portfolio/demo.mp4",
        mediaType: "video",
        description: "Recorrido por el flujo principal.",
      },
    ]);
  });

  it("rechaza enlaces externos en el portafolio", () => {
    expect(() =>
      normalizeJobProfile(
        {
          displayName: "Ana",
          portfolio: [{ title: "Proyecto", url: "https://example.com", mediaUrl: "", mediaType: "image" }],
        },
        "freelancer",
      ),
    ).toThrow(/enlaces externos/i);
  });

  it("exige imagen o video en cada proyecto", () => {
    expect(() =>
      normalizeJobProfile({ displayName: "Ana", portfolio: [{ title: "Proyecto" }] }, "freelancer"),
    ).toThrow(/Sube una imagen o un video/i);
  });

  it("rechaza correos, teléfonos y enlaces en los textos públicos", () => {
    expect(() => normalizeJobProfile({ displayName: "Ana", bio: "Escríbeme a ana@example.com" }, "freelancer")).toThrow(
      /correos/i,
    );
    expect(() => normalizeJobProfile({ displayName: "Ana", headline: "Llámame al 099 123 4567" }, "freelancer")).toThrow(
      /teléfonos/i,
    );
    expect(() => normalizeJobProfile({ displayName: "Ana", bio: "Mira mi web https://ana.com" }, "freelancer")).toThrow(
      /enlaces/i,
    );
    expect(() => normalizeJobProfile({ displayName: "Ana", bio: "Hablemos por WhatsApp" }, "freelancer")).toThrow(
      /datos de contacto/i,
    );
  });

  it("rechaza datos de contacto en el título o la descripción de un proyecto", () => {
    expect(() =>
      normalizeJobProfile(
        {
          displayName: "Ana",
          portfolio: [{ ...media, title: "Proyecto de ana@example.com" }],
        },
        "freelancer",
      ),
    ).toThrow(/correos/i);
  });
});
