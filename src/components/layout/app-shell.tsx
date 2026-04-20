'use client';

import { SidebarNav } from './sidebar-nav';
import { useAppStore } from '@/lib/store';
import {
  Sidebar,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { ThemeToggle } from './theme-toggle';
import type { ModuleName } from '@/lib/types';

const moduleLabels: Record<ModuleName, string> = {
  dashboard: 'Dashboard',
  inventory: 'Inventario',
  clients: 'Clientes',
  suppliers: 'Proveedores',
  sales: 'Ventas',
  billing: 'Facturación',
  users: 'Usuarios',
};

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const activeModule = useAppStore((s) => s.activeModule);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarNav />
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb className="flex-1">
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink href="#">Ferretería ERP</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage>{moduleLabels[activeModule]}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <ThemeToggle />
        </header>
        <div className="flex flex-1 flex-col">
          <div className="flex-1 p-4 md:p-6">{children}</div>
          <footer className="border-t px-4 py-3 text-center text-xs text-muted-foreground md:px-6">
            Ferretería ERP — Sistema de Gestión &copy; {new Date().getFullYear()}
          </footer>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
