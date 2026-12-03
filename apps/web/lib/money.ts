export function formatMoney(value: string | number): string {
  const amount = typeof value === 'string' ? parseFloat(value) : value;
  return `₹${(Number.isFinite(amount) ? amount : 0).toFixed(2)}`;
}
