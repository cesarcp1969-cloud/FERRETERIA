'use client';

import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  ShoppingCart,
  FileText,
  UserCog,
  LogOut,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { ModuleName } from '@/lib/types';
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

// Role-based access rules for navigation
// Each module defines which roles can see it in the sidebar
const moduleAccess: Record<ModuleName, string[]> = {
  dashboard: ['admin', 'vendedor', 'cliente'],
  inventory: ['admin', 'vendedor'],
  clients: ['admin', 'vendedor'],
  suppliers: ['admin'],
  sales: ['admin', 'vendedor'],
  billing: ['admin', 'vendedor'],
  users: ['admin'],
};

interface NavItem {
  id: ModuleName;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventario', icon: Package },
  { id: 'clients', label: 'Clientes', icon: Users },
  { id: 'suppliers', label: 'Proveedores', icon: Truck },
  { id: 'sales', label: 'Ventas', icon: ShoppingCart },
  { id: 'billing', label: 'Facturación', icon: FileText },
  { id: 'users', label: 'Usuarios', icon: UserCog },
];

export function SidebarNav() {
  const { activeModule, setActiveModule, currentUser, setCurrentUser } = useAppStore();
  const { setOpenMobile } = useSidebar();

  const handleNavClick = (moduleId: ModuleName) => {
    setActiveModule(moduleId);
    setOpenMobile(false);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveModule('dashboard');
  };

  // Filter nav items based on current user role using the access rules
  const filteredNavItems = navItems.filter((item) => {
    if (!currentUser) return false;
    return moduleAccess[item.id].includes(currentUser.role);
  });

  const userInitials = currentUser?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'U';

  const roleLabel =
    currentUser?.role === 'admin'
      ? 'Administrador'
      : currentUser?.role === 'vendedor'
        ? 'Vendedor'
        : 'Cliente';

  const roleBadgeVariant =
    currentUser?.role === 'admin'
      ? 'default'
      : 'secondary';

  return (
    <>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Wrench className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold tracking-tight">Ferretería ERP</span>
            <span className="text-xs text-sidebar-foreground/60">Sistema de Gestión</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarSeparator />

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Navegación</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredNavItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    isActive={activeModule === item.id}
                    onClick={() => handleNavClick(item.id)}
                    tooltip={item.label}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarSeparator />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-3 rounded-lg p-2 text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary/20 text-primary text-xs">
                  {userInitials}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-1 flex-col items-start text-left">
                <span className="text-sm font-medium leading-none">
                  {currentUser?.name || 'Usuario'}
                </span>
                <div className="mt-1">
                  <Badge variant={roleBadgeVariant} className="text-[10px] px-1.5 py-0">
                    {roleLabel}
                  </Badge>
                </div>
              </div>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" className="w-56" align="start">
            <div className="flex items-center gap-2 p-2">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{currentUser?.name}</p>
                <p className="text-xs text-muted-foreground">{currentUser?.email}</p>
              </div>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              Cerrar Sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </>
  );
}
