/** Parámetros de dinero y plazos de Klibix Job (configurables por entorno). */

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export function jobCommissionPercent(): number {
  const n = Number(process.env.JOB_COMMISSION_PERCENT ?? 10);
  return Number.isFinite(n) ? clamp(n, 0, 50) : 10;
}

export function jobAutoApproveDays(): number {
  const n = Number(process.env.JOB_AUTO_APPROVE_DAYS ?? 7);
  return Number.isFinite(n) ? clamp(Math.round(n), 1, 60) : 7;
}

export function jobMinimumWithdrawal(): number {
  const n = Number(process.env.JOB_MIN_WITHDRAWAL ?? 10);
  return Number.isFinite(n) ? clamp(n, 1, 10_000) : 10;
}

export const roundMoney = (n: number) => Math.round((Number(n) || 0) * 100) / 100;

export function commissionFor(amount: number): { fee: number; net: number } {
  const gross = roundMoney(amount);
  const fee = roundMoney((gross * jobCommissionPercent()) / 100);
  return { fee, net: roundMoney(gross - fee) };
}
