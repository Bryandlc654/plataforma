import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import * as fs from "fs";
import * as path from "path";
import { v4 as uuid } from "uuid";
import * as sharp from "sharp";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { PrismaService } from "../../prisma/prisma.service";
import { createR2Client, r2Bucket, sanitizeEnvValue } from "../../common/storage/r2";
import { detectUploadKind } from "../media/upload-type";

export const JOB_FILE_MAX_BYTES = 10 * 1024 * 1024;
const PURPOSES = new Set(["identity", "credential", "project", "message", "delivery"]);

/**
 * Archivos privados de Klibix Job (documentos de identidad y certificados).
 *
 * - Se guardan en R2 bajo `private/job/...` (o en R2_PRIVATE_BUCKET_NAME si existe), y en local
 *   en ./private-uploads, que NO se sirve como estático.
 * - La URL nunca sale del API: se descargan por GET /job/files/:id, solo el dueño o el equipo de Klibix.
 * - Las fotos se vuelven a codificar (se quitan los metadatos EXIF, como la ubicación).
 * - Solo imágenes y PDF; SVG no (puede llevar scripts).
 */
@Injectable()
export class JobFilesService {
  private readonly logger = new Logger(JobFilesService.name);
  private readonly localOnly = String(process.env.JOB_FILES_STORAGE || "").toLowerCase() === "local";
  private readonly s3: S3Client | null = this.localOnly ? null : createR2Client();
  private readonly bucket = this.localOnly ? "" : sanitizeEnvValue("R2_PRIVATE_BUCKET_NAME") || r2Bucket();
  private readonly localDir = path.join(process.cwd(), "private-uploads");

  constructor(private prisma: PrismaService) {}

  private get remote() {
    return !!this.s3 && !!this.bucket;
  }

  async save(ownerId: string, purpose: string, file: Express.Multer.File | undefined) {
    if (!file) throw new BadRequestException("Elige un archivo");
    if (!PURPOSES.has(purpose)) throw new BadRequestException("Tipo de archivo no válido");
    const input = file.buffer ?? (file.path ? fs.readFileSync(file.path) : null);
    if (file.path) fs.promises.unlink(file.path).catch(() => {});
    if (!input?.length) throw new BadRequestException("El archivo está vacío");
    if (input.length > JOB_FILE_MAX_BYTES) throw new BadRequestException("El archivo pesa más de 10 MB");

    const kind = await detectUploadKind(input);
    if (kind !== "raster" && kind !== "pdf") {
      throw new BadRequestException("Sube una foto (JPG, PNG, WebP) o un PDF");
    }
    if (process.env.NODE_ENV === "production" && !this.remote) {
      throw new ServiceUnavailableException("El almacenamiento de documentos no está configurado.");
    }

    let body = input;
    let mimeType = "application/pdf";
    let ext = ".pdf";
    if (kind === "raster") {
      // rotate() aplica la orientación EXIF antes de descartarla; sin withMetadata() no queda EXIF.
      body = await sharp(input, { limitInputPixels: 60_000_000 })
        .rotate()
        .resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();
      mimeType = "image/jpeg";
      ext = ".jpg";
    }

    const key = `private/job/${ownerId}/${uuid()}${ext}`;
    if (this.remote) {
      await this.s3!.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: mimeType }));
    } else {
      const target = path.join(this.localDir, key);
      await fs.promises.mkdir(path.dirname(target), { recursive: true });
      await fs.promises.writeFile(target, body);
    }

    const row = await this.prisma.jobFile.create({
      data: {
        ownerId,
        purpose,
        storageKey: key,
        mimeType,
        size: body.length,
        originalName: (file.originalname || "").slice(0, 150) || null,
      },
    });
    return { id: row.id, mimeType: row.mimeType, size: row.size, name: row.originalName };
  }

  /** Comprueba que los archivos existen, son del usuario y del propósito indicado. */
  async assertOwned(ownerId: string, purpose: string, ids: Array<string | null | undefined>) {
    const wanted = ids.filter((x): x is string => !!x);
    if (!wanted.length) return;
    const found = await this.prisma.jobFile.count({ where: { id: { in: wanted }, ownerId, purpose } });
    if (found !== new Set(wanted).size) throw new BadRequestException("Uno de los archivos no es válido. Vuelve a subirlo.");
  }

  async read(fileId: string, requester: { id: string; isAdmin: boolean }) {
    const row = await this.prisma.jobFile.findUnique({ where: { id: String(fileId || "").slice(0, 40) } });
    if (!row) throw new NotFoundException("Archivo no encontrado");
    if (row.ownerId !== requester.id && !requester.isAdmin) {
      const profile = await this.prisma.jobProfile.findUnique({ where: { userId: requester.id }, select: { id: true } });
      if (row.purpose === "project") {
        // Los adjuntos de un proyecto los puede ver cualquier persona con cuenta en Klibix Job
        // mientras el proyecto está abierto; el cliente dueño los sigue viendo siempre.
        const attachment = await this.prisma.jobProjectAttachment.findUnique({
          where: { fileId: row.id },
          select: { project: { select: { clientId: true, status: true } } },
        });
        if (!attachment) throw new ForbiddenException("No puedes ver este archivo");
        const isProjectOwner = !!profile && attachment.project.clientId === profile.id;
        if (!isProjectOwner && attachment.project.status !== "open") {
          throw new ForbiddenException("No puedes ver este archivo");
        }
      } else if (row.purpose === "message") {
        // Solo los dos participantes de la conversación pueden abrir el adjunto.
        const attachment = await this.prisma.jobMessageAttachment.findUnique({
          where: { fileId: row.id },
          select: { message: { select: { conversation: { select: { clientId: true, freelancerId: true } } } } },
        });
        const conversation = attachment?.message?.conversation;
        const allowed = !!profile && !!conversation && (conversation.clientId === profile.id || conversation.freelancerId === profile.id);
        if (!allowed) throw new ForbiddenException("No puedes ver este archivo");
      } else if (row.purpose === "delivery") {
        // Solo el cliente y el freelancer del contrato ven los archivos de una entrega.
        const attachment = await this.prisma.jobDeliveryAttachment.findUnique({
          where: { fileId: row.id },
          select: { delivery: { select: { contract: { select: { clientId: true, freelancerId: true } } } } },
        });
        const contract = attachment?.delivery?.contract;
        const allowed = !!profile && !!contract && (contract.clientId === profile.id || contract.freelancerId === profile.id);
        if (!allowed) throw new ForbiddenException("No puedes ver este archivo");
      } else {
        throw new ForbiddenException("No puedes ver este archivo");
      }
    }

    let body: Buffer;
    if (this.remote) {
      const out: any = await this.s3!.send(new GetObjectCommand({ Bucket: this.bucket, Key: row.storageKey }));
      body = Buffer.from(await out.Body.transformToByteArray());
    } else {
      const target = path.join(this.localDir, row.storageKey);
      if (!target.startsWith(this.localDir)) throw new NotFoundException("Archivo no encontrado");
      body = await fs.promises.readFile(target).catch(() => {
        throw new NotFoundException("Archivo no encontrado");
      });
    }
    return { body, mimeType: row.mimeType, name: row.originalName || `documento${row.mimeType === "application/pdf" ? ".pdf" : ".jpg"}` };
  }

  async remove(fileIds: Array<string | null | undefined>) {
    const ids = fileIds.filter((x): x is string => !!x);
    if (!ids.length) return;
    const rows = await this.prisma.jobFile.findMany({ where: { id: { in: ids } } });
    for (const row of rows) {
      try {
        if (this.remote) await this.s3!.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: row.storageKey }));
        else await fs.promises.unlink(path.join(this.localDir, row.storageKey)).catch(() => {});
      } catch (err: any) {
        this.logger.warn(`No se pudo borrar el archivo ${row.id}: ${err?.message || err}`);
      }
    }
    await this.prisma.jobFile.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } });
  }
}
