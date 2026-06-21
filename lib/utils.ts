/**
 * Formats a number into Indian Rupees (INR) format (e.g. 10,000 or 1,00,000)
 * using the en-IN locale numbering system.
 * 
 * @param amount - The numeric amount to format
 * @param includeDecimals - Whether to output decimal places (default: true)
 */
export function formatINR(amount: number, includeDecimals = true): string {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return '0.00';
  }
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  }).format(amount);
}
