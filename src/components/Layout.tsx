import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  PlusCircle, 
  ListFilter, 
  Users, 
  LogOut, 
  Menu, 
  X,
  TrendingUp
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../App';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function Layout() {
  const { profile, isAdmin } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/login');
  };

  const navItems = [
    { name: 'Tableau de bord', path: '/', icon: LayoutDashboard },
    { name: 'Opportunités', path: '/opportunities', icon: ListFilter },
    { name: 'Ajouter une opportunité', path: '/opportunities/new', icon: PlusCircle },
  ];

  if (isAdmin) {
    navItems.push({ name: 'Utilisateurs', path: '/users', icon: Users });
  }

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-64 bg-red-700 text-white flex-col sticky top-0 h-screen">
        <div className="p-6 flex items-center gap-3 border-b border-red-600">
          <div className="bg-white p-1.5 rounded-lg">
            <TrendingUp className="text-red-700 w-6 h-6" />
          </div>
          <span className="font-bold text-lg leading-tight">Base Républicaine</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-xl transition-colors",
                location.pathname === item.path 
                  ? "bg-white text-red-700 font-semibold shadow-md" 
                  : "hover:bg-red-600 text-red-50"
              )}
            >
              <item.icon size={20} />
              <span>{item.name}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-red-600">
          <div className="px-4 py-3 mb-4">
            <p className="text-xs text-red-200 uppercase tracking-wider font-semibold">Connecté en tant que</p>
            <p className="font-medium truncate">{profile?.name}</p>
            <p className="text-xs text-red-200 opacity-80">{profile?.role === 'admin' ? 'Administrateur' : `Fédéral - ${profile?.province}`}</p>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl hover:bg-red-800 transition-colors text-red-100"
          >
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden bg-red-700 text-white p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <TrendingUp size={24} />
          <span className="font-bold">Base Républicaine</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 bg-red-700 z-40 pt-16 p-6 flex flex-col">
          <nav className="flex-1 space-y-4">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={cn(
                  "flex items-center gap-4 px-6 py-4 rounded-2xl text-xl",
                  location.pathname === item.path 
                    ? "bg-white text-red-700 font-bold" 
                    : "text-white"
                )}
              >
                <item.icon size={24} />
                <span>{item.name}</span>
              </Link>
            ))}
          </nav>
          <button
            onClick={handleLogout}
            className="flex items-center gap-4 px-6 py-4 rounded-2xl text-white text-xl mt-auto"
          >
            <LogOut size={24} />
            <span>Déconnexion</span>
          </button>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 lg:p-12 overflow-x-hidden">
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
