import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../prisma/prisma.service";
import * as fs from "fs";
import * as path from "path";
import { v4 as uuid } from "uuid";
import * as sharp from "sharp";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { createR2Client, r2Bucket, r2UrlFor, r2ConfigProblems, describeR2Error } from "../../common/storage/r2";
import { ALLOWED_UPLOADS_MESSAGE, detectUploadKind, rasterizeSvg } from "./upload-type";

const JOB_PORTFOLIO_MAX_BYTES = 50 * 1024 * 1024;

/** Detecta MP4/WebM por firma, sin confiar en el mimetype que manda el navegador. */
function detectVideo(buffer: Buffer): { mimeType: string; ext: string } | null {
  if (buffer.length > 12 && buffer.subarray(4, 8).toString("latin1") === "ftyp") {
    return { mimeType: "video/mp4", ext: ".mp4" };
  }
  if (
    buffer.length >= 4 &&
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return { mimeType: "video/webm", ext: ".webm" };
  }
  return null;
}

@Injectable()
export class MediaService {
  private storagePath: string;
  private s3Client: S3Client | null = null;
  private isR2Enabled = false;
  private requireRemote: boolean;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService
  ) {
    this.storagePath = this.configService.get<string>("storage.path", "./uploads");
    this.requireRemote = process.env.NODE_ENV === "production";
    if (!fs.existsSync(this.storagePath)) {
      fs.mkdirSync(this.storagePath, { recursive: true });
    }

    this.s3Client = createR2Client();
    this.isR2Enabled = Boolean(this.s3Client) && Boolean(r2Bucket());
    // En desarrollo se puede forzar disco local aunque haya credenciales R2 (p. ej. inválidas).
    if (String(process.env.MEDIA_STORAGE || "").toLowerCase() === "local") {
      this.s3Client = null;
      this.isR2Enabled = false;
    }

    const problems = r2ConfigProblems();
    if (problems.length) {
      console.error(
        `[storage] R2 no operativo: ${problems.join(" ")} Las subidas de imagen fallaran hasta corregirlas.`
      );
    }
  }

  async upload(tenantId: string, file: Express.Multer.File, folder?: string) {
    if (!file) throw new BadRequestException("No file provided");

    const ext = path.extname(file.originalname);
    const cleanFolder = this.sanitizeFolder(folder);

    if (this.requireRemote && !this.isR2Enabled) {
      throw new ServiceUnavailableException(
        "El almacenamiento remoto (R2) no está configurado; no se permite guardar en disco local en producción."
      );
    }

    let fileBuffer: Buffer;
    if (file.path) {
      fileBuffer = fs.readFileSync(file.path);
    } else {
      fileBuffer = file.buffer;
    }

    // El tipo se decide por el contenido real, no por el mimetype/extensión del cliente.
    const kind = await detectUploadKind(fileBuffer);
    if (!kind) {
      if (file.path) fs.promises.unlink(file.path).catch(() => {});
      throw new BadRequestException(ALLOWED_UPLOADS_MESSAGE);
    }

    let finalBuffer = fileBuffer;
    let mimeType = "application/pdf";
    let storedExt = ".pdf";
    let width: number | null = null;
    let height: number | null = null;

    if (kind === "svg") {
      // Un SVG puede ejecutar scripts si se abre directamente: se guarda como PNG.
      try {
        const png = await rasterizeSvg(fileBuffer);
        finalBuffer = png.buffer;
        width = png.width;
        height = png.height;
        mimeType = "image/png";
        storedExt = ".png";
      } catch {
        throw new BadRequestException("No se pudo procesar el SVG. Súbelo como PNG o JPG.");
      }
    } else if (kind === "raster") {
      try {
        const image = sharp(fileBuffer);
        const metadata = await image.metadata();
        width = metadata.width || null;
        height = metadata.height || null;
        const resizeTo = metadata.width && metadata.width > 1920 ? 1920 : undefined;
        if (metadata.hasAlpha) {
          finalBuffer = await image.resize(resizeTo).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
          mimeType = "image/png";
          storedExt = ".png";
        } else {
          finalBuffer = await image.resize(resizeTo).jpeg({ quality: 85 }).toBuffer();
          mimeType = "image/jpeg";
          storedExt = ".jpg";
        }
      } catch {
        throw new BadRequestException("No se pudo procesar la imagen.");
      }
    }

    const storedName = `${uuid()}${storedExt}`;
    const fileSize = finalBuffer.length;

    let fileUrl = "";

    if (this.isR2Enabled && this.s3Client) {
      const bucket = r2Bucket();
      if (!bucket) throw new BadRequestException("R2_BUCKET_NAME is not configured");
      const objectKey = cleanFolder ? `${tenantId}/${cleanFolder}/${storedName}` : `${tenantId}/${storedName}`;
      try {
        await this.s3Client.send(new PutObjectCommand({ Bucket: bucket, Key: objectKey, Body: finalBuffer, ContentType: mimeType }));
      } catch (err: any) {
        throw new BadRequestException(`Cloudflare R2 Error: No se pudo subir el archivo. Detalle: ${describeR2Error(err)}`);
      }
      fileUrl = r2UrlFor(objectKey);
    } else {
      const uploadDir = cleanFolder ? path.join(this.storagePath, tenantId, cleanFolder) : path.join(this.storagePath, tenantId);
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, storedName);
      fs.writeFileSync(filePath, finalBuffer);
      fileUrl = cleanFolder ? `/uploads/${tenantId}/${cleanFolder}/${storedName}` : `/uploads/${tenantId}/${storedName}`;
    }

    const media = await this.prisma.$transaction([
      this.prisma.media.create({
        data: {
          tenantId, originalName: file.originalname, storedName, mimeType,
          size: BigInt(fileSize), url: fileUrl, width: width || undefined,
          height: height || undefined, folder: cleanFolder || "/",
        },
      }),
      this.prisma.tenant.update({
        where: { id: tenantId },
        data: { storageUsed: { increment: fileSize } },
      }),
    ]);

    if (file.path) {
      try { fs.unlinkSync(file.path); } catch {}
    }

    return { ...media[0], url: this.toAbsoluteUrl(media[0].url) };
  }

  /**
   * Media pública del portafolio de Klibix Job: solo imágenes o videos (MP4/WebM).
   * No acepta PDF ni otros archivos, y usa la misma cuota/almacenamiento del negocio.
   */
  async uploadJobPortfolio(tenantId: string, file: Express.Multer.File) {
    if (!file) throw new BadRequestException("No file provided");
    if (Number(file.size) > JOB_PORTFOLIO_MAX_BYTES) {
      throw new BadRequestException("El archivo supera el máximo de 50 MB.");
    }
    if (this.requireRemote && !this.isR2Enabled) {
      throw new ServiceUnavailableException(
        "El almacenamiento remoto (R2) no está configurado; no se permite guardar en disco local en producción.",
      );
    }

    const buffer = file.path ? fs.readFileSync(file.path) : file.buffer;
    const imageKind = await detectUploadKind(buffer);
    if (imageKind === "pdf") {
      throw new BadRequestException("El portafolio solo acepta imágenes o videos.");
    }
    if (imageKind) {
      const uploaded = await this.upload(tenantId, file, "job-portfolio");
      return {
        id: uploaded.id,
        url: uploaded.url,
        mimeType: uploaded.mimeType,
        type: "image" as const,
        size: Number(uploaded.size),
      };
    }

    const video = detectVideo(buffer);
    if (!video) {
      if (file.path) fs.promises.unlink(file.path).catch(() => {});
      throw new BadRequestException("Formato no permitido. Sube una imagen (JPG, PNG, WebP, GIF, AVIF) o un video MP4/WebM.");
    }

    const folder = "job-portfolio";
    const storedName = `${uuid()}${video.ext}`;
    const objectKey = `${tenantId}/${folder}/${storedName}`;
    const fileSize = buffer.length;
    let fileUrl = "";

    if (this.isR2Enabled && this.s3Client) {
      const bucket = r2Bucket();
      if (!bucket) throw new BadRequestException("R2_BUCKET_NAME is not configured");
      try {
        await this.s3Client.send(
          new PutObjectCommand({ Bucket: bucket, Key: objectKey, Body: buffer, ContentType: video.mimeType }),
        );
      } catch (err: any) {
        throw new BadRequestException(`Cloudflare R2 Error: No se pudo subir el video. Detalle: ${describeR2Error(err)}`);
      }
      fileUrl = r2UrlFor(objectKey);
    } else {
      const uploadDir = path.join(this.storagePath, tenantId, folder);
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
      fs.writeFileSync(path.join(uploadDir, storedName), buffer);
      fileUrl = `/uploads/${tenantId}/${folder}/${storedName}`;
    }

    const [media] = await this.prisma.$transaction([
      this.prisma.media.create({
        data: {
          tenantId,
          originalName: file.originalname,
          storedName,
          mimeType: video.mimeType,
          size: BigInt(fileSize),
          url: fileUrl,
          folder,
        },
      }),
      this.prisma.tenant.update({
        where: { id: tenantId },
        data: { storageUsed: { increment: fileSize } },
      }),
    ]);

    if (file.path) {
      try { fs.unlinkSync(file.path); } catch {}
    }

    return {
      id: media.id,
      url: this.toAbsoluteUrl(media.url),
      mimeType: media.mimeType,
      type: "video" as const,
      size: Number(media.size),
    };
  }

  private sanitizeFolder(folder?: string): string {
    if (!folder || folder === "/") return "";
    return String(folder)
      .replace(/\\/g, "/")
      .split("/")
      .map((p) => p.trim())
      .filter((p) => p && p !== "." && p !== "..")
      .map((p) => p.replace(/[^a-zA-Z0-9._-]/g, "_"))
      .join("/");
  }

  private toAbsoluteUrl(url: string): string {
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    const base = process.env.PUBLIC_API_URL || process.env.API_URL || "";
    if (!base) return url;
    return `${base}${url}`;
  }

  async uploadTemplateThumbnail(file: Express.Multer.File) {
    if (!file) throw new BadRequestException("No file provided");
    if (this.requireRemote && !this.isR2Enabled) {
      throw new ServiceUnavailableException(
        "El almacenamiento remoto (R2) no está configurado; no se permite guardar en disco local en producción."
      );
    }

    const ext = path.extname(file.originalname);
    let fileBuffer: Buffer;
    if (file.path) {
      fileBuffer = fs.readFileSync(file.path);
    } else {
      fileBuffer = file.buffer;
    }

    let finalBuffer = fileBuffer;
    let mimeType = file.mimetype;
    let storedExt = ext;

    if (file.mimetype.startsWith("image/") && !file.mimetype.includes("svg")) {
      try {
        const image = sharp(fileBuffer);
        const metadata = await image.metadata();
        const resizeTo = metadata.width && metadata.width > 1200 ? 1200 : undefined;
        if (metadata.hasAlpha) {
          finalBuffer = await image.resize(resizeTo).png({ compressionLevel: 8 }).toBuffer();
          mimeType = "image/png";
          storedExt = ".png";
        } else {
          finalBuffer = await image.resize(resizeTo).jpeg({ quality: 82 }).toBuffer();
          mimeType = "image/jpeg";
          storedExt = ".jpg";
        }
      } catch {
        finalBuffer = fileBuffer;
      }
    }

    const storedName = `thumbnail-${uuid()}${storedExt}`;
    const objectKey = `templates/${storedName}`;
    let fileUrl = "";

    if (this.isR2Enabled && this.s3Client) {
      const bucket = r2Bucket();
      if (!bucket) throw new BadRequestException("R2_BUCKET_NAME is not configured");
      try {
        await this.s3Client.send(new PutObjectCommand({ Bucket: bucket, Key: objectKey, Body: finalBuffer, ContentType: mimeType }));
      } catch (err: any) {
        throw new BadRequestException(`Cloudflare R2 Error: No se pudo subir la imagen. Detalle: ${describeR2Error(err)}`);
      }
      fileUrl = r2UrlFor(objectKey);
    } else {
      const uploadDir = path.join(this.storagePath, "templates");
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, storedName);
      fs.writeFileSync(filePath, finalBuffer);
      fileUrl = this.toAbsoluteUrl(`/uploads/templates/${storedName}`);
    }

    if (file.path) {
      try { fs.unlinkSync(file.path); } catch {}
    }

    return { url: fileUrl, mimeType, size: finalBuffer.length };
  }

  async uploadPlatformAsset(file: Express.Multer.File) {
    if (!file) throw new BadRequestException("No file provided");
    if (!file.mimetype.startsWith("image/")) {
      throw new BadRequestException("Solo se permiten imágenes");
    }
    if (this.requireRemote && !this.isR2Enabled) {
      throw new ServiceUnavailableException(
        "El almacenamiento remoto (R2) no está configurado; no se permite guardar en disco local en producción."
      );
    }

    const ext = path.extname(file.originalname);
    let fileBuffer: Buffer;
    if (file.path) {
      fileBuffer = fs.readFileSync(file.path);
    } else {
      fileBuffer = file.buffer;
    }

    let finalBuffer = fileBuffer;
    let mimeType = file.mimetype;
    let storedExt = ext;

    if (!file.mimetype.includes("svg")) {
      try {
        const image = sharp(fileBuffer);
        const metadata = await image.metadata();
        const resizeTo = metadata.width && metadata.width > 1200 ? 1200 : undefined;
        if (metadata.hasAlpha) {
          finalBuffer = await image.resize(resizeTo).png({ compressionLevel: 9 }).toBuffer();
          mimeType = "image/png";
          storedExt = ".png";
        } else {
          finalBuffer = await image.resize(resizeTo).jpeg({ quality: 88 }).toBuffer();
          mimeType = "image/jpeg";
          storedExt = ".jpg";
        }
      } catch {
        finalBuffer = fileBuffer;
      }
    }

    const storedName = `branding-${uuid()}${storedExt}`;
    const objectKey = `platform/branding/${storedName}`;
    let fileUrl = "";

    if (this.isR2Enabled && this.s3Client) {
      const bucket = r2Bucket();
      if (!bucket) throw new BadRequestException("R2_BUCKET_NAME is not configured");
      try {
        await this.s3Client.send(new PutObjectCommand({ Bucket: bucket, Key: objectKey, Body: finalBuffer, ContentType: mimeType }));
      } catch (err: any) {
        throw new BadRequestException(`Cloudflare R2 Error: No se pudo subir la imagen. Detalle: ${describeR2Error(err)}`);
      }
      fileUrl = r2UrlFor(objectKey);
    } else {
      const uploadDir = path.join(this.storagePath, "platform", "branding");
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
      const filePath = path.join(uploadDir, storedName);
      fs.writeFileSync(filePath, finalBuffer);
      fileUrl = this.toAbsoluteUrl(`/uploads/platform/branding/${storedName}`);
    }

    if (file.path) {
      try { fs.unlinkSync(file.path); } catch {}
    }

    return { url: fileUrl, mimeType, size: finalBuffer.length };
  }

  async findAll(tenantId: string, folder?: string, type?: string, page = 1, limit = 30) {
    const where: any = { tenantId };
    if (folder) where.folder = folder;
    if (type) where.mimeType = { startsWith: type };

    const safeLimit = Math.min(Math.max(limit, 1), 100);
    const skip = (page - 1) * safeLimit;

    const [data, total] = await Promise.all([
      this.prisma.media.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: safeLimit,
        select: {
          id: true, originalName: true, mimeType: true, size: true,
          url: true, width: true, height: true, folder: true, alt: true,
          createdAt: true,
        },
      }),
      this.prisma.media.count({ where }),
    ]);

    return {
      data: data.map(m => ({ ...m, url: this.toAbsoluteUrl(m.url) })),
      meta: { total, page, limit: safeLimit, totalPages: Math.ceil(total / safeLimit) },
    };
  }

  async findById(id: string, tenantId?: string) {
    const where: any = { id };
    if (tenantId) where.tenantId = tenantId;
    const media = await this.prisma.media.findFirst({ where });
    if (!media) throw new NotFoundException("Media not found");
    return { ...media, url: this.toAbsoluteUrl(media.url) };
  }

  async update(id: string, tenantId: string, data: { alt?: string; folder?: string; originalName?: string }) {
    await this.findById(id, tenantId);
    return this.prisma.media.update({ where: { id }, data });
  }

  async remove(id: string, tenantId: string) {
    const media = await this.findById(id, tenantId);

    if (this.isR2Enabled && this.s3Client && media.url.startsWith("http")) {
      const bucket = r2Bucket();
      const cleanFolder = media.folder && media.folder !== "/" ? media.folder : "";
      const objectKey = cleanFolder ? `${tenantId}/${cleanFolder}/${media.storedName}` : `${tenantId}/${media.storedName}`;
      try {
        await this.s3Client.send(new DeleteObjectCommand({ Bucket: bucket!, Key: objectKey }));
      } catch (err) {
        console.error("Failed to delete from R2", err);
      }
    } else {
      const filePath = path.join(this.storagePath, tenantId, media.folder && media.folder !== "/" ? media.folder : "", media.storedName);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await this.prisma.$transaction([
      this.prisma.media.delete({ where: { id } }),
      this.prisma.tenant.update({
        where: { id: tenantId },
        data: { storageUsed: { decrement: Number(media.size) } },
      }),
    ]);

    return { deleted: true };
  }
}
