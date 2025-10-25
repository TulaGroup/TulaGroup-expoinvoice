import { useSession } from "next-auth/react";
import useSWR from "swr";
const fetcher = (url) => fetch(url).then(r=>r.json());

export default function Admin() {
  const { data: session } = useSession();
  const { data: users } = useSWR('/api/admin/users', fetcher);
  if (!session) return <div className="container"><p>Please <a href="/auth">login</a>.</p></div>;
  if (session.user.role !== 'ADMIN') return <div className="container"><p>Admins only.</p></div>;
  return (
    <div>
      <div className="nav"><a href="/">Home</a><a href="/portal">Client Portal</a><a href="/admin">Admin</a><a href="/auth">Account</a></div>
      <div className="container">
        <h2>Admin Portal</h2>
        <div className="card">
          <h3>Registered Users</h3>
          <table><thead><tr><th>ID</th><th>Email</th><th>Role</th></tr></thead>
            <tbody>{users?.map(u=>(<tr key={u.id}><td>{u.id}</td><td>{u.email}</td><td>{u.role}</td></tr>))}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
