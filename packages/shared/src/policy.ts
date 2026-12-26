/**
 * Commercial terms. These are drafts written for the build, not decisions the business has made.
 * Confirm every line before taking real orders: the site prints them word for word.
 */
export const policy = {
  storeName: 'NOVA',
  currency: 'USD',
  /** Added to the total. Zero means the shop shows prices without calculating sales tax or VAT. */
  taxRate: 0,
  shipsTo: ['US', 'CA', 'GB', 'DE', 'FR', 'NL', 'AE', 'TR'],
  delivery: [
    { id: 'standard', name: 'Standard', detail: '3 to 5 working days', price: 900, freeFrom: 10000 },
    { id: 'express', name: 'Express', detail: 'Next working day, ordered before 2 pm', price: 1900, freeFrom: null },
  ],
  returnsDays: 14,
  warrantyMonths: 12,
  /** Accessories bought with a device. Applies to this many accessories per device. */
  bundle: { percent: 15, perDevice: 3, categories: ['chargers', 'cases'], with: ['phones', 'tablets', 'watches'] },
  maxPerLine: 5,
} as const;
export type DeliveryId = (typeof policy.delivery)[number]['id'];
