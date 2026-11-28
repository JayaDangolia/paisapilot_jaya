export function formatINR(amount: number, options?: { showSign?: boolean }): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded);
  const formatted = abs.toLocaleString('en-IN');
  if (rounded < 0) return `-₹${formatted}`;
  if (options?.showSign && rounded > 0) return `+₹${formatted}`;
  return `₹${formatted}`;
}

export function formatDateShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function formatUnitPrice(
  price: number,
  unitAmount: number,
  unitLabel: string
): string {
  if (!unitAmount || unitAmount <= 0) return `${formatINR(price)}`;
  if (unitLabel === 'g' && unitAmount >= 100) {
    const perKg = (price / unitAmount) * 1000;
    return `₹${Math.round(perKg)}/kg`;
  }
  if (unitLabel === 'ml' && unitAmount >= 100) {
    const perL = (price / unitAmount) * 1000;
    return `₹${Math.round(perL)}/L`;
  }
  const perUnit = price / unitAmount;
  if (perUnit >= 10) return `₹${Math.round(perUnit)}/${unitLabel}`;
  return `₹${perUnit.toFixed(1)}/${unitLabel}`;
}
