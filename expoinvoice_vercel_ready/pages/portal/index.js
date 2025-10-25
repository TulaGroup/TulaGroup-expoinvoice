import { useSession } from "next-auth/react";
import useSWR from "swr";
import { useState } from "react";
const fetcher = (url) => fetch(url).then(r=>r.json());

export default function Portal() {
  const { data: session } = useSession();
  const { data: invoices, mutate: mutateInvoices } = useSWR('/api/invoices', fetcher);
  const { data: receipts } = useSWR('/api/receipts', fetcher);
  const { data: trips, mutate: mutateTrips } = useSWR('/api/trips', fetcher);
  const [cust, setCust] = useState('Customer Name');
  const [email, setEmail] = useState('customer@example.com');
  const [amount, setAmount] = useState(99.95);
  if (!session) return <div className="container"><p>Please <a href="/auth">login</a>.</p></div>;

  async function createInvoice() {
    await fetch('/api/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer: cust, email, items: [{ description: 'Service', qty: 1, price: amount }]})
    });
    await mutateInvoices();
  }
  async function startTrip() {
    if (!navigator.geolocation) return alert('Geolocation not supported');
    navigator.geolocation.getCurrentPosition(async (pos) => {
      sessionStorage.setItem('tripStart', JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude }));
      alert('Trip started');
    });
  }
  async function stopTrip() {
    if (!navigator.geolocation) return alert('Geolocation not supported');
    const start = JSON.parse(sessionStorage.getItem('tripStart') || 'null');
    if (!start) return alert('No start position');
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const payload = { startLat: start.lat, startLng: start.lng, endLat: pos.coords.latitude, endLng: pos.coords.longitude };
      await fetch('/api/trips', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      await mutateTrips(); alert('Trip saved');
    });
  }

  return (
    <div>
      <div className="nav">
        <a href="/">Home</a><a href="/portal">Client Portal</a><a href="/admin">Admin</a><a href="/auth">Account</a>
      </div>
      <div className="container">
        <h2>Client Portal</h2>
        <div className="grid grid-2">
          <div className="card">
            <h3>Create & Send Invoice</h3>
            <label className="label">Customer</label>
            <input className="input" value={cust} onChange={e=>setCust(e.target.value)} />
            <label className="label">Email</label>
            <input className="input" value={email} onChange={e=>setEmail(e.target.value)} />
            <label className="label">Amount</label>
            <input className="input" type="number" value={amount} onChange={e=>setAmount(parseFloat(e.target.value)||0)} />
            <button className="btn" onClick={createInvoice}>Create invoice</button>
            <p className="badge">If SMTP and Mollie are set, emails & payment links are sent automatically.</p>
          </div>
          <div className="card">
            <h3>Upload Receipt</h3>
            <form method="post" action="/api/receipts" encType="multipart/form-data">
              <input type="file" name="file" className="input" required />
              <button className="btn" style={{marginTop:8}}>Upload</button>
            </form>
            <p className="badge">Files go to Vercel Blob.</p>
          </div>
          <div className="card">
            <h3>Mileage Tracker</h3>
            <button className="btn" onClick={startTrip}>Start</button>
            <button className="btn" style={{marginLeft:8}} onClick={stopTrip}>Stop & Save</button>
            <p className="badge">Uses browser location + distance.</p>
          </div>
          <div className="card">
            <h3>My Invoices</h3>
            <table><thead><tr><th>#</th><th>Customer</th><th>Total</th><th>Status</th><th>Pay</th></tr></thead>
              <tbody>{invoices?.map(inv=>(
                <tr key={inv.id}><td>{inv.number}</td><td>{inv.customer}</td><td>€ {inv.total.toFixed(2)}</td><td>{inv.status}</td>
                <td>{inv.mollieUrl ? <a href={inv.mollieUrl} target="_blank">Link</a> : '-'}</td></tr>
              ))}</tbody></table>
          </div>
          <div className="card">
            <h3>My Receipts</h3>
            <ul>{receipts?.map(r=>(<li key={r.id}><a href={r.blobUrl} target="_blank">{r.filename}</a></li>))}</ul>
          </div>
          <div className="card">
            <h3>My Trips</h3>
            <table><thead><tr><th>Date</th><th>Km</th></tr></thead>
              <tbody>{trips?.map(t=>(<tr key={t.id}><td>{new Date(t.date).toLocaleString()}</td><td>{t.distanceKm.toFixed(2)}</td></tr>))}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
