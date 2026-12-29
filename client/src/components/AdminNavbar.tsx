import { Link, useNavigate } from "react-router-dom";
import { ExternalLink, Inbox, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function AdminNavbar() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/admin/login", { replace: true });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to="/admin"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-slate-900"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Inbox className="h-5 w-5" />
          </span>
          <span className="text-base">
            Enquiry <span className="text-indigo-600">Manager</span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <ExternalLink className="h-4 w-4" />
            <span className="hidden sm:inline">Public Form</span>
          </Link>

          {admin && (
            <div className="hidden border-l border-slate-200 pl-4 text-right md:block">
              <p className="text-sm font-medium leading-tight text-slate-900">
                {admin.name}
              </p>
              <p className="text-xs text-slate-500">{admin.email}</p>
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
