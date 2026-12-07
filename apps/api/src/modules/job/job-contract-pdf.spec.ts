import { buildContractPdf } from "./job-contract-pdf";

describe("Klibix Job: PDF del contrato", () => {
  it("genera un PDF válido con acentos y varias páginas si hace falta", () => {
    const pdf = buildContractPdf({
      clientName: "Ana Pérez",
      freelancerName: "Juan Diseño",
      contract: {
        title: "Diseño de landing page",
        scope: "Diseño y desarrollo de una landing responsive. ".repeat(80),
        terms: "Dos rondas de cambios.",
        totalAmount: 500,
        currency: "USD",
        status: "sent",
        version: 2,
        createdAt: new Date("2026-12-01"),
        clientAcceptedAt: new Date("2026-12-02"),
        clientAcceptedVersion: 2,
        freelancerAcceptedAt: null,
        freelancerAcceptedVersion: null,
      },
      milestones: [
        { title: "Diseño", amount: 250, dueDate: "2026-12-10", status: "pending" },
        { title: "Desarrollo", amount: 250, dueDate: null, status: "pending" },
      ],
      generatedAt: new Date("2026-12-07"),
    });

    expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
    expect(pdf.subarray(-6).toString("latin1")).toContain("%%EOF");
    expect(pdf.toString("latin1")).toContain("/Encoding /WinAnsiEncoding");
    // El alcance largo obliga a más de una página.
    expect(pdf.toString("latin1")).toContain("/Count 2");
  });
});
