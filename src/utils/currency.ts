/**
 * Loomify currency utilities.
 * All commerce values are stored and displayed in Bangladeshi Taka (BDT).
 */

export const CURRENCY_CODE = "BDT";
export const CURRENCY_SYMBOL = "৳";
export const USD_TO_BDT_RATE = 120;

export function formatBDT(value: number | string, options: { decimals?: boolean } = {}): string {
  const amount = Number(value) || 0;
  const hasFraction = Math.abs(amount % 1) > 0.001;
  const decimals = options.decimals ?? hasFraction;

  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: CURRENCY_CODE,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  }).format(amount);
}

/** Plain-text format for jsPDF, whose built-in font may not contain the Taka glyph. */
export function formatBDTForPdf(value: number | string): string {
  const amount = Number(value) || 0;
  return `BDT ${amount.toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
