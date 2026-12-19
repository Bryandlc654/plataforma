import { withArticles } from "./blog-page";

const item = { title: "A", url: "https://x.ec/blog/a", excerpt: "e", coverImage: "https://x.ec/a.jpg" };
const gallery = (sectionStyle: string) => ({ type: "gallery", content: { sectionStyle, posts: [{ title: "muestra" }] } });

describe("withArticles", () => {
  it("sustituye las tarjetas por los artículos publicados", () => {
    expect(withArticles(gallery("blog"), [item]).content.posts).toEqual([
      { title: "A", desc: "e", image: "https://x.ec/a.jpg", linkText: "Ver artículo", url: "https://x.ec/blog/a" },
    ]);
  });
  it("sin artículos conserva las tarjetas de la sección", () => {
    expect(withArticles(gallery("blog"), []).content.posts).toEqual([{ title: "muestra" }]);
  });
  it("no toca otras secciones", () => {
    const home = gallery("certificaciones");
    expect(withArticles(home, [item])).toBe(home);
  });
});
