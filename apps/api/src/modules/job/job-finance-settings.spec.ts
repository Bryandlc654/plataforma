import { commissionFor, jobCommissionPercent, jobAutoApproveDays, roundMoney } from "./job-finance-settings";

describe("Klibix Job: comisión y plazos", () => {
  const original = process.env.JOB_COMMISSION_PERCENT;
  const originalDays = process.env.JOB_AUTO_APPROVE_DAYS;

  afterEach(() => {
    if (original === undefined) delete process.env.JOB_COMMISSION_PERCENT;
    else process.env.JOB_COMMISSION_PERCENT = original;
    if (originalDays === undefined) delete process.env.JOB_AUTO_APPROVE_DAYS;
    else process.env.JOB_AUTO_APPROVE_DAYS = originalDays;
  });

  it("calcula la comisión y el neto del freelancer", () => {
    process.env.JOB_COMMISSION_PERCENT = "10";
    expect(commissionFor(100)).toEqual({ fee: 10, net: 90 });
    expect(commissionFor(99.99)).toEqual({ fee: 10, net: 89.99 });
  });

  it("limita la comisión entre 0 y 50", () => {
    process.env.JOB_COMMISSION_PERCENT = "-5";
    expect(jobCommissionPercent()).toBe(0);
    process.env.JOB_COMMISSION_PERCENT = "80";
    expect(jobCommissionPercent()).toBe(50);
  });

  it("usa un plazo de aprobación automática válido", () => {
    process.env.JOB_AUTO_APPROVE_DAYS = "0";
    expect(jobAutoApproveDays()).toBe(1);
    process.env.JOB_AUTO_APPROVE_DAYS = "90";
    expect(jobAutoApproveDays()).toBe(60);
  });

  it("redondea a dos decimales", () => {
    expect(roundMoney(10.005)).toBe(10.01);
    expect(roundMoney(10.004)).toBe(10);
  });
});
