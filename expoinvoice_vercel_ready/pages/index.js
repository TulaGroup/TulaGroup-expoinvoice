export default function Home() {
  return (
    <div>
      <div className="nav">
        <a href="/">Home</a>
        <a href="/portal">Client Portal</a>
        <a href="/admin">Admin</a>
        <a href="/auth">Login</a>
      </div>
      <div className="container">
        <h1>ExpoInvoice.nl</h1>
        <p>One platform for invoices, receipts, mileage, and payments — fully automated.</p>
        <div className="grid grid-2">
          <div className="card"><h3>Automatic Invoice Retrieval</h3><p>Fetch invoices from portals and email. UBL/PDF ready.</p></div>
          <div className="card"><h3>Receipts</h3><p>Upload receipts to Vercel Blob Storage.</p></div>
          <div className="card"><h3>Create & Send Invoices</h3><p>Email + optional Mollie payment links.</p></div>
          <div className="card"><h3>Mileage Tracking</h3><p>Start/Stop journeys with browser location.</p></div>
        </div>
        <a className="btn" href="/auth">Get started</a>
      </div>
    </div>
  );
}
