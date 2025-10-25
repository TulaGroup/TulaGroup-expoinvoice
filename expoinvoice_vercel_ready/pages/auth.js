import { signIn, signOut, useSession } from "next-auth/react";
import { useState } from "react";

export default function AuthPage() {
  const { data: session } = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  if (session) {
    return (
      <div>
        <div className="nav">
          <a href="/">Home</a><a href="/portal">Client Portal</a><a href="/admin">Admin</a>
          <button className="btn" onClick={() => signOut()}>Logout</button>
        </div>
        <div className="container">
          <h2>Logged in as {session.user.email}</h2>
          <p><a href="/portal">Go to Client Portal</a> or <a href="/admin">Admin</a></p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <h2>Login</h2>
      <div className="grid" style={{maxWidth: 420}}>
        <label className="label">Email</label>
        <input className="input" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" />
        <label className="label">Password</label>
        <input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" />
        <button className="btn" onClick={() => signIn('credentials', { email, password, callbackUrl: '/portal' })}>Sign in</button>
        <p className="badge">Seed first: admin@expoinvoice.nl / password123 and client@expoinvoice.nl / password123</p>
      </div>
    </div>
  );
}
