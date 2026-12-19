interface BlogItem {
  title: string;
  url: string;
  excerpt: string;
  coverImage: string;
}

/**
 * Pone los artículos publicados en la sección del blog de una página diseñada en el editor.
 * Sin artículos se dejan las tarjetas que tenga la sección.
 */
export function withArticles(block: any, items: BlogItem[]): any {
  if (block?.type !== "gallery" || block.content?.sectionStyle !== "blog" || !items.length) return block;
  const posts = items.map((a) => ({ title: a.title, desc: a.excerpt, image: a.coverImage, linkText: "Ver artículo", url: a.url }));
  return { ...block, content: { ...block.content, posts } };
}
