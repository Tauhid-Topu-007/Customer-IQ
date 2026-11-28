import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const NAV = [
  ["/", "Overview"], ["/data", "Data"], ["/customers", "Customers"], ["/segments", "Segments"],
  ["/churn", "Churn risk"], ["/clv", "Future value"], ["/purchase", "Repeat purchase"], ["/models", "Models"], ["/settings", "Settings"],
];

export default function AppLayout() {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-pine-dark text-white md:w-60 md:shrink-0 md:min-h-screen">
        <div className="flex items-center justify-between px-5 py-4 md:block">
          <p className="font-display text-xl font-bold">CustomerIQ</p>
          <p className="text-xs text-white/70 md:mt-1">{user.name}</p>
        </div>
        <nav aria-label="Main" className="flex gap-1 overflow-x-auto px-3 pb-3 md:block md:space-y-1 md:overflow-visible">
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"}
              className={({ isActive }) => `block whitespace-nowrap rounded-md px-3 py-2 text-sm ${isActive ? "bg-white text-pine-dark font-semibold" : "text-white/85 hover:bg-white/10"}`}>
              {label}
            </NavLink>
          ))}
          <button onClick={logout} className="block whitespace-nowrap rounded-md px-3 py-2 text-left text-sm text-white/70 hover:bg-white/10 md:mt-6 md:w-full">Sign out</button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-6 md:px-10 md:py-8"><Outlet /></main>
    </div>
  );
}
