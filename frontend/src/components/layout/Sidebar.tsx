import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileUp,
  Briefcase,
  History,
  MessagesSquare,
  FileSignature,
  Compass,
  User,
  Settings,
  X,
} from 'lucide-react';
import { useUiStore } from '../../store/uiStore';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/resume/upload', label: 'Upload Resume', icon: FileUp },
  { to: '/job/upload', label: 'Upload Job', icon: Briefcase },
  { to: '/interview', label: 'Interview Prep', icon: MessagesSquare },
  { to: '/cover-letter', label: 'Cover Letter', icon: FileSignature },
  { to: '/career', label: 'Career Advice', icon: Compass },
  { to: '/history', label: 'History', icon: History },
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
];

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {links.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
              isActive ? 'bg-ink text-white' : 'text-ink/70 hover:bg-canvas hover:text-ink'
            }`
          }
        >
          <Icon className="h-4 w-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function Sidebar() {
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUiStore();

  return (
    <>
      {/* Desktop */}
      <aside className="hidden w-60 shrink-0 border-r border-border bg-panel px-3 py-6 lg:block">
        <NavItems />
      </aside>

      {/* Mobile drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-64 bg-panel p-4">
            <div className="mb-4 flex justify-end">
              <button onClick={() => setMobileSidebarOpen(false)} aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <NavItems onNavigate={() => setMobileSidebarOpen(false)} />
          </aside>
        </div>
      )}
    </>
  );
}
