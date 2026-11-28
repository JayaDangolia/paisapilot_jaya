export interface WealthProjectionPoint {
  year: number;
  label: string;
  contributed: number;
  futureValue: number;
  growth: number;
}

export interface WealthProjectionResult {
  monthlyContribution: number;
  years: number;
  annualReturnPct: number;
  totalContributed: number;
  futureValue: number;
  potentialGrowth: number;
  series: WealthProjectionPoint[];
}

/**
 * Computes monthly SIP / recurring savings future value:
 * FV = P * [((1 + r)^n - 1) / r]
 * Handles 0% annual return cleanly without division by zero.
 */
export function calculateWealthProjection(
  monthlyContribution: number,
  years: number,
  annualReturnPct: number
): WealthProjectionResult {
  const safeP = Math.max(0, monthlyContribution);
  const safeYears = Math.max(1, Math.min(40, Math.round(years)));
  const safeAnnualRate = Math.max(0, annualReturnPct);
  const r = safeAnnualRate / 100 / 12;

  const series: WealthProjectionPoint[] = [];
  for (let yr = 1; yr <= safeYears; yr++) {
    const n = yr * 12;
    const contributed = Math.round(safeP * n);
    let fv: number;
    if (r === 0) {
      fv = contributed;
    } else {
      fv = Math.round(safeP * ((Math.pow(1 + r, n) - 1) / r));
    }
    series.push({
      year: yr,
      label: `Yr ${yr}`,
      contributed,
      futureValue: fv,
      growth: Math.max(0, fv - contributed),
    });
  }

  const finalPoint = series[series.length - 1] ?? {
    contributed: 0,
    futureValue: 0,
    growth: 0,
  };

  return {
    monthlyContribution: safeP,
    years: safeYears,
    annualReturnPct: safeAnnualRate,
    totalContributed: finalPoint.contributed,
    futureValue: finalPoint.futureValue,
    potentialGrowth: finalPoint.growth,
    series,
  };
}
