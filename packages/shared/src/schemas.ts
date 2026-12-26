import { z } from 'zod';
import { parseSku } from './catalog.ts';
import { policy } from './policy.ts';

const text = (max: number, msg: string) => z.string().trim().min(1, msg).max(max);
export const email = z.string().trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));
export const password = z.string().min(10, 'Use at least 10 characters').max(200);

export const address = z.object({
  name: text(100, 'Enter the recipient’s full name'),
  line1: text(200, 'Enter the street address'),
  line2: z.string().trim().max(200).default(''),
  city: text(100, 'Enter the city'),
  region: z.string().trim().max(100).default(''),
  postcode: text(20, 'Enter the postcode'),
  country: z.enum(policy.shipsTo, 'Choose a country'),
  phone: z.string().trim().regex(/^[+\d][\d\s()-]{6,20}$/, 'Enter a phone number for the courier'),
});
export type Address = z.infer<typeof address>;

export const line = z.object({
  sku: z.string().max(120).refine((s) => parseSku(s) !== null, 'This item is no longer sold'),
  qty: z.number().int().min(1).max(policy.maxPerLine),
});
export const lines = z.array(line).max(30).refine((l) => new Set(l.map((x) => x.sku)).size === l.length, 'Each item may appear once');
export const deliveryId = z.enum(policy.delivery.map((d) => d.id) as ['standard', 'express']);
export const promoCode = z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,24}$/, 'That code doesn’t look right');

export const quoteRequest = z.object({ lines, delivery: deliveryId.default('standard'), promo: promoCode.nullish() });
export const orderRequest = z.object({
  lines: lines.min(1, 'Your bag is empty'), delivery: deliveryId, promo: promoCode.nullish(),
  email, address, payment: z.enum(['card', 'on_delivery']),
  /** The total the customer saw. The order is refused if it no longer matches. */
  expectedTotal: z.number().int().nonnegative(),
});
export const credentials = z.object({ email, password: z.string().min(1, 'Enter your password').max(200) });
export const registration = z.object({ email, password, name: text(100, 'Enter your name') });
export const review = z.object({ rating: z.number().int().min(1).max(5), title: text(100, 'Add a title'), body: text(2000, 'Write a few words') });

export const ORDER_STATUSES = ['awaiting_payment', 'confirmed', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
/** Which moves staff may make. Anything else is rejected by the API. */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ['cancelled'], confirmed: ['shipped', 'cancelled'], shipped: ['delivered'], delivered: [], cancelled: [],
};
