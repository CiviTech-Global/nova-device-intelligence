const P = {
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>, bag: <><path d="M5 8h14l1 13H4z" /><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5" /></>, heart: <path d="M12 20s-8-4.7-8-10.6A4.4 4.4 0 0 1 12 7a4.4 4.4 0 0 1 8 2.4C20 15.300 12 20 12 20z" />,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c.6-4.200 3.800-6.500 8-6.500s7.400 2.300 8 6.500" /></>, menu: <path d="M3 8h18M3 16h18" />, close: <path d="m5 5 14 14M19 5 5 19" />, down: <path d="m6 9 6 6 6-6" />, right: <path d="M4 12h16m-6-6 6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />, minus: <path d="M5 12h14" />, cube: <><path d="m12 3 8 4.500v9L12 21l-8-4.500v-9z" /><path d="m4 7.500 8 4.500 8-4.500M12 12v9" /></>, truck: <><path d="M2 6h12v11H2zM14 10h4l4 4v3h-8z" /><circle cx="7" cy="18" r="2" fill="var(--bg)" /><circle cx="18" cy="18" r="2" fill="var(--bg)" /></>,
  back: <><path d="M4 9h11a5 5 0 0 1 0 10H8" /><path d="M8 5 4 9l4 4" /></>, shield: <path d="M12 3 4.500 6v6c0 4.500 3 7.500 7.500 9 4.500-1.500 7.500-4.500 7.500-9V6z" />, sliders: <><path d="M3 8h10M19 8h2M3 16h2M11 16h10" /><circle cx="16" cy="8" r="2.500" /><circle cx="8" cy="16" r="2.500" /></>, check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
};
export const Icon = ({ name }: { name: keyof typeof P }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.600" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{P[name]}</svg>;

/** The V and the A are one shape, turned over. */
export const Wordmark = () => (
  <svg viewBox="0 0 164 32" fill="currentColor" aria-hidden="true">
    <path d="M0 32V0h8.500l17 20.500V0H33v32h-8.500L7.500 11.500V32z" /><path fillRule="evenodd" d="M56 0c10.500 0 17.500 6.500 17.500 16S66.500 32 56 32s-17.500-6.500-17.500-16S45.500 0 56 0m0 7c-6 0-9.700 3.600-9.700 9s3.700 9 9.700 9 9.700-3.600 9.700-9-3.700-9-9.700-9" />
    <path d="M75 0h8.700L95 21.500 106.300 0h8.700L98.500 32h-7z" /><path d="M115 32h8.700L135 10.500 146.300 32h8.700L138.500 0h-7z" />
  </svg>
);
export function Stars({ value, label }: { value: number; label?: string }) {
  return <span className="stars" role="img" aria-label={label ?? `${value} out of 5`}>{[1, 2, 3, 4, 5].map((n) => <svg key={n} className={value >= n - .25 ? 'on' : ''} viewBox="0 0 24 24"><path d="m12 2 3 6.700 7.300.7-5.500 4.900 1.600 7.200L12 17.700l-6.400 3.800 1.600-7.200L1.700 9.400 9 8.700z" /></svg>)}</span>;
}
