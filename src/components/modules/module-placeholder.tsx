'use client';

import { useAppStore } from '@/lib/store';
import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  ShoppingCart,
  FileText,
  UserCog,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const moduleConfig = {
  dashboard: { icon: LayoutDashboard, label: 'Dashboard', color: 'text-primary' },
  inventory: { icon: Package, label: 'Inventario', color: 'text-primary' },
  clients: { icon: Users, label: 'Clientes', color: 'text-primary' },
  suppliers: { icon: Truck, label: 'Proveedores', color: 'text-primary' },
  sales: { icon: ShoppingCart, label: 'Ventas', color: 'text-primary' },
  billing: { icon: FileText, label: 'Facturación', color: 'text-primary' },
  users: { icon: UserCog, label: 'Usuarios', color: 'text-primary' },
} as const;

export function ModulePlaceholder() {
  const activeModule = useAppStore((s) => s.activeModule);
  const config = moduleConfig[activeModule];
  const Icon = config.icon;

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Icon className={`h-8 w-8 ${config.color}`} />
          </div>
          <CardTitle className="text-xl">{config.label}</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-muted-foreground">
            Módulo de {config.label} en construcción.
          </p>
          <p className="text-sm text-muted-foreground/70 mt-1">
            Los componentes serán implementados próximamente.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
