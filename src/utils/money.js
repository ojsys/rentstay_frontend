/** ₦ amounts from the API (strings) for display. */
export const naira = (value) => `₦${Number(value || 0).toLocaleString('en-NG', {
  minimumFractionDigits: 2, maximumFractionDigits: 2,
})}`;

/** '20.00' → '20', '12.50' → '12.5' */
export const percent = (value) => `${Number(value || 0)}%`;
