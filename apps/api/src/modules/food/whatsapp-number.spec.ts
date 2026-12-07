import { whatsappNumber } from "./food-settings";

describe("whatsappNumber", () => {
  it("pasa números locales de Ecuador a formato internacional", () => {
    expect(whatsappNumber("0991234567")).toBe("593991234567");
    expect(whatsappNumber("099 123 4567")).toBe("593991234567");
    expect(whatsappNumber("991234567")).toBe("593991234567");
  });

  it("respeta números que ya traen código de país", () => {
    expect(whatsappNumber("593991234567")).toBe("593991234567");
    expect(whatsappNumber("+593 99 123 4567")).toBe("593991234567");
    expect(whatsappNumber("00573001234567")).toBe("573001234567");
    expect(whatsappNumber("+51 987 654 321")).toBe("51987654321");
  });

  it("usa el país de la zona horaria del restaurante", () => {
    expect(whatsappNumber("3001234567", "America/Bogota")).toBe("573001234567");
    expect(whatsappNumber("987654321", "America/Lima")).toBe("51987654321");
  });

  it("descarta números demasiado cortos", () => {
    expect(whatsappNumber("123")).toBe("");
    expect(whatsappNumber("")).toBe("");
  });
});
