import { withSiteBrand } from "./sites.service";

describe("withSiteBrand", () => {
  it("pone el nombre del negocio en el logo y el pie", () => {
    expect(withSiteBrand("header", { logoText: "URBAN NOIR", x: 1 }, "Urban Noir", "Moda Andina")).toEqual({ logoText: "Moda Andina", x: 1 });
    expect(withSiteBrand("footer", { copyright: "© 2026 URBAN NOIR. Todo." }, "Urban Noir", "Moda Andina")).toEqual({
      companyName: "Moda Andina",
      copyright: "© 2026 Moda Andina. Todo.",
    });
  });

  it("no toca textos propios ni otros bloques", () => {
    expect(withSiteBrand("header", { logoText: "Mi marca" }, "Urban Noir", "Moda Andina")).toEqual({ logoText: "Mi marca" });
    const hero = { title: "URBAN NOIR" };
    expect(withSiteBrand("hero", hero, "Urban Noir", "Moda Andina")).toBe(hero);
  });
});
