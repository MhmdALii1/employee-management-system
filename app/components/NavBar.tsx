import { Link } from "react-router";

// The row of links at the top of every page.
export function NavBar({ links }: { links: [to: string, label: string][] }) {
  return (
    <div className="nav-container">
      {links.map(([to, label]) => (
        <Link key={to} to={to} className="links">
          {label}
        </Link>
      ))}
    </div>
  );
}
