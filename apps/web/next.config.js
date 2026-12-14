const path = require("path");

/**
 * Orígenes desde los que next/image puede optimizar imágenes.
 * - El bucket público de Cloudflare R2 donde el API guarda la media (R2_PUBLIC_URL del API).
 * - NEXT_PUBLIC_MEDIA_URL: otro origen (p. ej. un CDN propio delante de R2). Se lee al construir.
 * - localhost solo en desarrollo: en producción permitiría que el optimizador pidiera
 *   recursos internos del servidor.
 */
function imageRemotePatterns() {
  const patterns = [
    { protocol: "https", hostname: "placehold.co" },
    { protocol: "https", hostname: "pub-448097f708f142c4b44913cfc7d82c4f.r2.dev" },
  ];
  const mediaUrl = process.env.NEXT_PUBLIC_MEDIA_URL;
  if (mediaUrl) {
    try {
      const { protocol, hostname } = new URL(mediaUrl);
      patterns.push({ protocol: protocol.replace(":", ""), hostname });
    } catch {
      throw new Error(`NEXT_PUBLIC_MEDIA_URL no es una URL válida: ${mediaUrl}`);
    }
  }
  if (process.env.NODE_ENV !== "production") {
    patterns.push({ protocol: "http", hostname: "localhost" }, { protocol: "https", hostname: "localhost" });
  }
  return patterns;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Servidor autocontenido para la imagen Docker de Cloud Run (.next/standalone).
  // La raíz del monorepo permite incluir las dependencias que npm instala en la raíz.
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  images: {
    remotePatterns: imageRemotePatterns(),
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

module.exports = nextConfig;
