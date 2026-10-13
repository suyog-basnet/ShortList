import { Link } from 'react-router-dom';
import { Menu, ScanLine, LogOut } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { performLogout } from '../../api';
import { useUiStore } from '../../store/uiStore';

export function Navbar() {
  const { isAuthenticated, user } = useAuthStore();
  const { setMobileSidebarOpen } = useUiStore();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-panel/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          {isAuthenticated && (
            <button
              className="rounded-lg p-2 hover:bg-canvas lg:hidden"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold">
            <ScanLine className="h-5 w-5 text-accent" />
            Shortlist
          </Link>
        </div>

        {isAuthenticated ? (
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-muted sm:inline">{user?.fullName}</span>
            <button
              onClick={() => void performLogout()}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-muted hover:bg-canvas hover:text-ink"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-medium text-ink hover:bg-canvas">
              Log in
            </Link>
            <Link
              to="/register"
              className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-ink/90"
            >
              Get started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
