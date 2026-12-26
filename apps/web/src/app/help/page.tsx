import type { Metadata } from 'next';
import { money, policy } from '@nova/shared';
import { hasApi } from '@/lib/api';
export const metadata: Metadata = { title: 'Delivery, returns and help' };
const region = new Intl.DisplayNames('en', { type: 'region' });
const where = new Intl.ListFormat('en').format(policy.shipsTo.map((c) => region.of(c)!));
export default function Help() {
  return <div className="wrap"><div className="pagehead"><h1 className="t2">Delivery, returns and help</h1></div><div className="prose">
    <h2 id="ordering" style={{ marginTop: 0 }}>Ordering and payment</h2>
    {hasApi ? <><p>Card payments are taken on Stripe’s own page, so your card number never reaches us. If payment on delivery is offered, you’ll see it at checkout.</p><p>An order is only confirmed once the payment has gone through. If you leave the payment page, nothing is charged and your bag is kept.</p></> : <p>This copy of the site is for browsing. It isn’t connected to a till, so it can’t take payments, place orders or open accounts, and prices and offers are provisional. Your bag, wishlist and comparisons are saved on this device only.</p>}
    <h2 id="delivery">Delivery</h2><ul>{policy.delivery.map((d) => <li key={d.id}>{d.name}: {d.detail}, {money(d.price)}{d.freeFrom ? `, or free from ${money(d.freeFrom)}` : ''}.</li>)}</ul><p>We deliver to {where}. Import duty or tax may be added when a parcel crosses a border.</p>
    <h2 id="returns">Returns</h2><p>You have {policy.returnsDays} days from delivery to change your mind. Send it back complete and we’ll refund what you paid for it. Your rights under local consumer law still apply.</p>
    <h2 id="warranty">Warranty</h2><p>Every device has a {policy.warrantyMonths} month warranty against faults. It doesn’t cover drops, liquid damage beyond the stated rating, or normal battery wear.</p>
    <h2 id="bundle">Bundle saving</h2><p>Chargers and cases are {policy.bundle.percent}% off when they’re bought with a phone, tablet or watch, up to {policy.bundle.perDevice} for each device. The saving is taken off in your bag, with no code needed.</p>
    <h2 id="privacy">Privacy</h2><p>There are no advertising or tracking scripts on this site. Your bag, wishlist, comparison and recently viewed list are kept in your browser.{hasApi && ' If you make an account or place an order, we store your name, email, address and orders so we can deliver and support them. Passwords are stored only in hashed form.'}</p>
    <h2 id="pictures">About the pictures</h2><p>The product pictures and 3D models are our own renders, built to each maker’s published measurements. They aren’t photographs, and small details or colours can differ from the real thing. Screens show our own wallpapers.</p>
    <h2 id="names">Names and logos</h2><p>Product names and logos belong to their makers and are used only to identify the products. NOVA is independent and isn’t endorsed by them.</p>
  </div></div>;
}
