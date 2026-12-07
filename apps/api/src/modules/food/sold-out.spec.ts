import { nextLocalMidnight, normalizeProductExtras } from "./food-settings";

describe("agotado por hoy", () => {
  it("la medianoche se calcula en la hora del restaurante", () => {
    // 22:30 en Quito (UTC-5) = 03:30 UTC del día siguiente.
    const now = new Date("2026-12-07T03:30:00Z");
    expect(nextLocalMidnight("America/Guayaquil", now).toISOString()).toBe("2026-12-07T05:00:00.000Z");
    // 10:00 en Madrid (UTC+1).
    expect(nextLocalMidnight("Europe/Madrid", new Date("2026-12-06T09:00:00Z")).toISOString()).toBe("2026-12-06T23:00:00.000Z");
  });

  it("vuelve a estar disponible pasada la medianoche", () => {
    const extras = { soldOut: true, soldOutUntil: "2026-12-07T05:00:00.000Z" };
    expect(normalizeProductExtras(extras, new Date("2026-12-07T04:59:00Z")).soldOut).toBe(true);
    expect(normalizeProductExtras(extras, new Date("2026-12-07T05:01:00Z")).soldOut).toBe(false);
  });

  it("los agotados guardados antes (sin fecha) siguen agotados", () => {
    expect(normalizeProductExtras({ soldOut: true }).soldOut).toBe(true);
  });
});
