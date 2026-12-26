import Link from 'next/link';
export default () => <div className="wrap"><div className="empty" style={{ paddingBlock: '10vh 16vh' }}><h1 className="t1">That page isn’t here</h1><p className="lead quiet">The link may be old, or the product may have left the shop.</p><Link className="btn" href="/shop/">See everything we sell</Link></div></div>;
