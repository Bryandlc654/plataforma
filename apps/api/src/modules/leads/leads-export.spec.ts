import { LeadsService } from "./leads.service";

/**
 * Regresión: el CSV debe separar la cabecera de las filas con un salto de línea.
 * Antes se escapaba la interpolación y se exportaba el texto literal `${rows.join("\n")}`.
 */
describe("LeadsService.exportCsv", () => {
  it("separa la cabecera y las filas y no deja la plantilla sin interpolar", async () => {
    const prisma: any = {
      lead: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: "lead-1",
            name: "Ana",
            email: "ana@example.com",
            phone: "0991234567",
            status: "new",
            source: "manual",
            createdAt: new Date("2026-01-02T03:04:05.000Z"),
            data: { notes: "hola" },
          },
        ]),
      },
    };
    const service = new LeadsService(prisma, {} as any);

    const csv = await service.exportCsv("tenant-1");

    expect(csv.startsWith("\uFEFFNombre,Email,Teléfono,Estado,Origen,Fecha,Datos")).toBe(true);
    expect(csv).toContain('\n"Ana","ana@example.com","0991234567",new,manual,');
    expect(csv).not.toContain("${rows.join");
  });

  it('devuelve "Sin datos" cuando el negocio no tiene leads', async () => {
    const prisma: any = { lead: { findMany: jest.fn().mockResolvedValue([]) } };
    const service = new LeadsService(prisma, {} as any);

    await expect(service.exportCsv("tenant-1")).resolves.toBe("Sin datos");
  });
});
