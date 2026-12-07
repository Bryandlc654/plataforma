/**
 * Generador mínimo de PDF para los contratos de Klibix Job.
 * No usa dependencias externas: escribe un PDF 1.4 con las fuentes estándar
 * Helvetica/Helvetica-Bold (WinAnsi, así que conserva los acentos).
 */

export interface ContractPdfInput {
  clientName: string;
  freelancerName: string;
  contract: {
    title: string;
    scope: string;
    terms?: string | null;
    totalAmount: number;
    currency: string;
    status: string;
    version: number;
    createdAt: Date | string;
    clientAcceptedAt?: Date | string | null;
    clientAcceptedVersion?: number | null;
    freelancerAcceptedAt?: Date | string | null;
    freelancerAcceptedVersion?: number | null;
    activatedAt?: Date | string | null;
    cancelledAt?: Date | string | null;
    cancelReason?: string | null;
  };
  milestones: Array<{
    title: string;
    amount: number;
    dueDate?: Date | string | null;
    status: string;
  }>;
  generatedAt?: Date;
}

interface PdfLine {
  text: string;
  bold?: boolean;
  size?: number;
  gapBefore?: number;
}

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN_X = 50;
const TOP_Y = 790;
const BOTTOM_Y = 55;

function pdfText(value: unknown): string {
  return String(value ?? "")
    .replace(/\r/g, "")
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  for (const paragraph of String(text ?? "").split(/\n/)) {
    if (!paragraph.trim()) {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      if (!line) line = word;
      else if ((line + " " + word).length <= max) line += " " + word;
      else {
        out.push(line);
        line = word;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

function fmtDate(value: Date | string | null | undefined): string {
  if (!value) return "Pendiente";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Pendiente";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${d.getFullYear()}`;
}

function fmtMoney(value: number | string, currency: string): string {
  const n = Number(value || 0);
  const fixed = Number.isFinite(n) ? n.toFixed(2) : "0.00";
  const [int, dec] = fixed.split(".");
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${currency || "USD"} ${grouped},${dec}`;
}

export function buildContractPdf(input: ContractPdfInput): Buffer {
  const { contract, clientName, freelancerName, milestones } = input;
  const lines: PdfLine[] = [];

  const heading = (text: string) => lines.push({ text, bold: true, size: 13, gapBefore: 12 });
  const paragraph = (text: string, max = 92) => {
    for (const part of wrap(text, max)) lines.push({ text: part, size: 11 });
  };

  lines.push({ text: "Klibix Job", bold: true, size: 18 });
  lines.push({ text: "Contrato de servicios", size: 11 });
  lines.push({ text: `Versión ${contract.version} · ${contract.status}`, size: 10, gapBefore: 6 });
  lines.push({ text: "" });

  paragraph(`Título: ${contract.title}`);
  paragraph(`Cliente: ${clientName}`);
  paragraph(`Freelancer: ${freelancerName}`);
  paragraph(`Monto total: ${fmtMoney(contract.totalAmount, contract.currency)}`);
  paragraph(`Creado: ${fmtDate(contract.createdAt)}`);

  heading("Alcance");
  paragraph(contract.scope || "Sin alcance detallado.");

  if (contract.terms) {
    heading("Condiciones");
    paragraph(contract.terms);
  }

  heading("Hitos");
  if (milestones.length === 0) {
    paragraph("Sin hitos definidos.");
  } else {
    milestones.forEach((m, i) => {
      paragraph(
        `${i + 1}. ${m.title} - ${fmtMoney(m.amount, contract.currency)} - vence ${fmtDate(m.dueDate)} - ${m.status}`,
      );
    });
  }

  heading("Aceptaciones");
  paragraph(
    `Cliente: ${contract.clientAcceptedAt ? `${fmtDate(contract.clientAcceptedAt)} (versión ${contract.clientAcceptedVersion ?? contract.version})` : "Pendiente"}`,
  );
  paragraph(
    `Freelancer: ${contract.freelancerAcceptedAt ? `${fmtDate(contract.freelancerAcceptedAt)} (versión ${contract.freelancerAcceptedVersion ?? contract.version})` : "Pendiente"}`,
  );
  if (contract.activatedAt) paragraph(`Contrato activo desde: ${fmtDate(contract.activatedAt)}`);
  if (contract.cancelledAt) {
    paragraph(`Cancelado: ${fmtDate(contract.cancelledAt)}`);
    if (contract.cancelReason) paragraph(`Motivo: ${contract.cancelReason}`);
  }

  lines.push({ text: "" });
  lines.push({
    text: `Generado el ${fmtDate(input.generatedAt || new Date())} por Klibix Job.`,
    size: 9,
    gapBefore: 8,
  });

  // Distribuye las líneas en páginas.
  const pages: string[] = [];
  let page: string[] = [];
  let y = TOP_Y;
  const flush = () => {
    if (page.length) pages.push(page.join("\n"));
    page = [];
    y = TOP_Y;
  };

  for (const line of lines) {
    const size = line.size ?? 11;
    y -= line.gapBefore ?? 0;
    if (y - size < BOTTOM_Y) flush();
    if (line.text) {
      page.push(
        `BT\n/F${line.bold ? 2 : 1} ${size} Tf\n${MARGIN_X} ${y.toFixed(1)} Td\n(${pdfText(line.text)}) Tj\nET`,
      );
    }
    y -= size + 4;
  }
  flush();
  if (!pages.length) pages.push("");

  const fontRegular = 3;
  const fontBold = 4;
  const firstPageId = 5;
  const pageIds = pages.map((_, i) => firstPageId + i * 2);
  const contentIds = pages.map((_, i) => firstPageId + i * 2 + 1);
  const maxId = 4 + pages.length * 2;

  const objects: Array<{ id: number; body: string }> = [
    { id: 1, body: "<< /Type /Catalog /Pages 2 0 R >>" },
    { id: 2, body: `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>` },
    { id: fontRegular, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>" },
    { id: fontBold, body: "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>" },
  ];

  pages.forEach((content, i) => {
    objects.push({
      id: pageIds[i],
      body: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${fontRegular} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${contentIds[i]} 0 R >>`,
    });
    objects.push({
      id: contentIds[i],
      body: `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
    });
  });

  objects.sort((a, b) => a.id - b.id);

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  for (const obj of objects) {
    offsets[obj.id] = Buffer.byteLength(pdf, "latin1");
    pdf += `${obj.id} 0 obj\n${obj.body}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${maxId + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= maxId; i++) {
    pdf += `${String(offsets[i] || 0).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}
