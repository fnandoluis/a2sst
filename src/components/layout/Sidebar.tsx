import { LayoutDashboard, Building2, FileText, Receipt, Bell, Settings, LogOut, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAdmin, signOut, profile } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const menuItems = [
    // Dashboard apenas para Admin
    ...(isAdmin ? [{ icon: LayoutDashboard, label: 'Painel Admin', path: '/' }] : []),
    { icon: Building2, label: 'Empresas', path: '/empresas' },
    { icon: FileText, label: 'Contratos', path: '/contratos' },
    { icon: Receipt, label: 'Faturas', path: '/faturas' },
    { icon: Bell, label: 'Alertas', path: '/alertas' },
  ];

  return (
    <div className="h-screen w-64 bg-slate-900 text-white flex flex-col fixed left-0 top-0 border-r border-slate-800 z-20">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
          A2 SST
        </h1>
        <Link to="/perfil" className="block mt-4 group">
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800 transition-colors">
            <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold">
              {profile?.email?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate group-hover:text-blue-300 transition-colors">
                {profile?.email || 'Utilizador'}
              </p>
              <p className="text-[10px] uppercase tracking-wider text-slate-400">
                {isAdmin ? 'Administrador' : 'Colaborador'}
              </p>
            </div>
          </div>
        </Link>
      </div>
      
      <nav className="flex-1 p-4 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200",
                isActive 
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-900/20" 
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              )}
            >
              <Icon size={20} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2">
        <Link 
          to="/perfil"
          className={cn(
            "flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white w-full hover:bg-slate-800 rounded-lg transition-colors",
            location.pathname === '/perfil' && "bg-slate-800 text-white"
          )}
        >
          <User size={20} />
          <span>Meu Perfil</span>
        </Link>

        {isAdmin && (
          <Link 
            to="/configuracoes"
            className={cn(
              "flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white w-full hover:bg-slate-800 rounded-lg transition-colors",
              location.pathname === '/configuracoes' && "bg-slate-800 text-white"
            )}
          >
            <Settings size={20} />
            <span>Configurações</span>
          </Link>
        )}
        
        <button 
          onClick={handleSignOut}
          className="flex items-center gap-3 px-4 py-3 text-red-400 hover:text-red-300 w-full hover:bg-slate-800/50 rounded-lg transition-colors"
        >
          <LogOut size={20} />
          <span>Sair</span>
        </button>
      </div>
    </div>
  );
}
