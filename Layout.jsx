import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useState, useEffect } from "react";
import { User } from "@/entities/User";
import { RolUsuario } from "@/entities/RolUsuario";
import { ConfiguracionApp } from "@/entities/ConfiguracionApp";
import {
  LayoutDashboard,
  ClipboardList,
  History,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  Cable,
  ChevronRight
} from "lucide-react";

export default function Layout({ children, currentPageName }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState("Colaborador"); // Default
  const [config, setConfig] = useState({ tema: "#1e3a8a", fondo: "#f9fafb", titulo_app: "FiberTrack", logo_url: "" });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAppConfig();
  }, []);

  const loadAppConfig = async () => {
    try {
      const me = await User.me();
      setUser(me);
      
      const roles = await RolUsuario.list("-createdAt", 100);
      const confs = await ConfiguracionApp.list("-createdAt", 1);
      
      if (confs.length > 0) {
        setConfig({
          tema: confs[0].tema || "#1e3a8a",
          fondo: confs[0].fondo || "#f9fafb",
          titulo_app: confs[0].titulo_app || "FiberTrack",
          logo_url: confs[0].logo_url || ""
        });
      }

      const miRolObj = roles.find(r => r.email === me.email);
      if (miRolObj) {
        setRole(miRolObj.rol);
      } else if (roles.length === 0) {
        // Primer usuario es administrador por defecto si no hay roles
        setRole("Administrador");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await User.logout();
    window.location.href = "/login";
  };

  const navModules = [
    {
      module: "INSTALACIONES",
      roles: ["Administrador", "Colaborador", "Evaluador"],
      items: [
        { label: "Dashboard", icon: LayoutDashboard, page: "InstalacionesDashboard", roles: ["Administrador", "Colaborador", "Evaluador"] },
        { label: "Registro", icon: ClipboardList, page: "InstalacionesRegistro", roles: ["Administrador", "Colaborador"] },
        { label: "PEXT", icon: Users, page: "InstalacionesPext", roles: ["Administrador", "Colaborador"] },
        { label: "Ingeniería", icon: Settings, page: "InstalacionesIngenieria", roles: ["Administrador", "Colaborador"] },
        { label: "Completados", icon: History, page: "InstalacionesCompletados", roles: ["Administrador", "Colaborador", "Evaluador"] },
      ]
    },
    {
      module: "TENDIDO",
      roles: ["Administrador", "Colaborador", "Evaluador"],
      items: [
        { label: "Dashboard", icon: LayoutDashboard, page: "Dashboard", roles: ["Administrador", "Colaborador", "Evaluador"] },
        { label: "Registrar Tendido", icon: ClipboardList, page: "RegistrarTendido", roles: ["Administrador", "Colaborador"] },
        { label: "Historial", icon: History, page: "Historial", roles: ["Administrador", "Colaborador"] },
        { label: "Técnicos", icon: Users, page: "Tecnicos", roles: ["Administrador", "Colaborador"] },
        { label: "Grupos", icon: Users, page: "GruposTendido", roles: ["Administrador", "Colaborador"] },
      ]
    },
    {
      module: "FUSIÓN",
      roles: ["Administrador", "Colaborador", "Evaluador"],
      items: [
        { label: "Dashboard", icon: LayoutDashboard, page: "FusionDashboard", roles: ["Administrador", "Colaborador", "Evaluador"] },
        { label: "Formulario", icon: ClipboardList, page: "FusionFormulario", roles: ["Administrador", "Colaborador"] },
        { label: "Registro Diario", icon: History, page: "FusionRegistro", roles: ["Administrador", "Colaborador"] },
      ]
    },
    {
      module: "AJUSTES",
      roles: ["Administrador"],
      items: [
        { label: "Opciones Generales", icon: Settings, page: "Opciones", roles: ["Administrador"] },
      ]
    }
  ];

  if (loading) {
    return <div className="flex h-screen items-center justify-center bg-gray-50"><div className="animate-spin w-8 h-8 border-b-2 border-blue-600 rounded-full" /></div>;
  }

  return (
    <div className="flex h-screen font-sans" style={{ backgroundColor: config.fondo }}>
      {/* Overlay mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-64 text-white flex flex-col shadow-xl transform transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
        style={{ backgroundColor: config.tema }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
          {config.logo_url ? (
            <img src={config.logo_url} alt="Logo" className="w-9 h-9 rounded-lg object-contain bg-white/10 p-0.5 flex-shrink-0" />
          ) : (
            <div className="bg-white/20 rounded-lg p-2 flex-shrink-0">
              <Cable className="w-5 h-5 text-white" />
            </div>
          )}
          <div className="min-w-0">
            <p className="font-bold text-sm leading-tight tracking-wide truncate">{config.titulo_app || "FiberTrack"}</p>
            <p className="text-white/70 text-xs">{role}</p>
          </div>
          <button
            className="ml-auto lg:hidden text-white/70 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto">
          {navModules.filter(m => m.roles.includes(role)).map((mod) => (
            <div key={mod.module}>
              <h3 className="px-4 text-xs font-bold text-white/50 uppercase tracking-wider mb-2">{mod.module}</h3>
              <div className="space-y-1">
                {mod.items.filter(i => i.roles.includes(role)).map(({ label, icon: Icon, page }) => {
                  const isActive = currentPageName === page;
                  return (
                    <Link
                      key={page}
                      to={createPageUrl(page)}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-all group ${
                        isActive
                          ? "bg-white/20 text-white shadow-md border-l-4 border-white"
                          : "text-white/70 hover:bg-white/10 hover:text-white border-l-4 border-transparent"
                      }`}
                    >
                      <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-white" : "text-white/70 group-hover:text-white"}`} />
                      <span className="flex-1">{label}</span>
                      {isActive && <ChevronRight className="w-4 h-4 opacity-50" />}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* User Footer */}
        <div className="px-4 py-4 border-t border-white/10 bg-black/10">

          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-xs uppercase shadow-inner">
              {user?.fullName?.charAt(0) || user?.email?.charAt(0) || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate text-white">{user?.fullName || "Usuario"}</p>
              <p className="text-xs text-white/60 truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded text-sm font-medium text-white/80 hover:bg-red-500/20 hover:text-red-100 transition-all border border-transparent hover:border-red-500/30"
          >
            <LogOut className="w-4 h-4" />
            <span>Salir</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden relative">
        {/* Topbar */}
        <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 py-3 flex items-center justify-between shadow-sm sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button
              className="lg:hidden text-gray-500 hover:text-gray-800 transition"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold text-gray-800 tracking-tight">
              {navModules.flatMap(m => m.items).find(n => n.page === currentPageName)?.label || currentPageName}
            </h1>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6" style={{ backgroundColor: config.fondo }}>
          {children}
        </main>
      </div>
    </div>
  );
}