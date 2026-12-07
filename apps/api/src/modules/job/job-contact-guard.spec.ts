import { BadRequestException } from "@nestjs/common";
import { assertNoContactData, findContactData } from "./job-contact-guard";

describe("Klibix Job: bloqueo de datos de contacto antes del contrato", () => {
  it("detecta correos, enlaces, teléfonos y redes sociales", () => {
    expect(findContactData("escríbeme a juan@example.com")).toBe("correo");
    expect(findContactData("mira https://mi-portafolio.com")).toBe("enlace");
    expect(findContactData("mi whatsapp es 0991234567")).toBe("teléfono");
    expect(findContactData("sígueme @juan_diseño")).toBe("red social");
    expect(findContactData("te paso mi correo electrónico")).toBe("contacto");
  });

  it("deja pasar mensajes normales y precios", () => {
    expect(findContactData("Puedo entregar en 10 días por USD 1.000.000")).toBeNull();
    expect(findContactData("Revisemos el alcance del proyecto mañana")).toBeNull();
    expect(findContactData("El primer hito vence el 2026-12-20")).toBeNull();
  });

  it("lanza un error claro cuando hay datos de contacto", () => {
    expect(() => assertNoContactData("mi celular 099 123 4567")).toThrow(BadRequestException);
  });
});
