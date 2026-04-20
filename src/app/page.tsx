'use client';

import { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { AppShell } from '@/components/layout/app-shell';
import { ModulePlaceholder } from '@/components/modules/module-placeholder';
import { SalesView } from '@/components/modules/sales/sales-view';
import { BillingView } from '@/components/modules/billing/billing-view';
import { DashboardView } from '@/components/modules/dashboard/dashboard-view';
import { InventoryView } from '@/components/modules/inventory/inventory-view';
import { ClientsView } from '@/components/modules/clients/clients-view';
import { SuppliersView } from '@/components/modules/suppliers/suppliers-view';
import { UsersView } from '@/components/modules/users/users-view';
import { AuthGuard } from '@/lib/auth-guard';
import { ThemeToggle } from '@/components/layout/theme-toggle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Wrench, Loader2, Database, AlertCircle } from 'lucide-react';
import type { User, ModuleName } from '@/lib/types';

function LoginForm() {
  const { setCurrentUser } = useAppStore();
  const [email, setEmail] = useState('admin@ferreteria.com');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [seedLoading, setSeedLoading] = useState(false);
  const [seedNeeded, setSeedNeeded] = useState(false);

  useEffect(() => {
    // Check if database is seeded by trying to fetch dashboard
    fetch('/api/dashboard')
      .then((res) => {
        if (res.status === 500) {
          setSeedNeeded(true);
        }
      })
      .catch(() => {
        // Might need seeding
      });
  }, []);

  const handleSeed = async () => {
    setSeedLoading(true);
    setError('');
    try {
      const res = await fetch('/api/seed', { method: 'POST' });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Error al inicializar la base de datos');
      } else {
        setSeedNeeded(false);
      }
    } catch {
      setError('Error de conexión al inicializar la base de datos');
    } finally {
      setSeedLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Error de autenticación');
        return;
      }

      setCurrentUser(data.user as User);
    } catch {
      setError('Error de conexión al servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Wrench className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl font-bold">Ferretería ERP</CardTitle>
          <CardDescription>
            Sistema de Gestión para Ferretería
          </CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input
                id="email"
                type="email"
                placeholder="correo@ferreteria.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            {seedNeeded && (
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                <p className="mb-2 text-sm text-muted-foreground">
                  La base de datos no está inicializada. Presiona el botón para crear los datos de demostración.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={handleSeed}
                  disabled={seedLoading}
                >
                  {seedLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Database className="mr-2 h-4 w-4" />
                  )}
                  Inicializar Base de Datos
                </Button>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Iniciando Sesión...
                </>
              ) : (
                'Iniciar Sesión'
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <p className="mt-4 text-center text-xs text-muted-foreground">
        Credenciales por defecto: admin@ferreteria.com / admin123
      </p>
    </div>
  );
}

// Module access rules - same as sidebar-nav for consistency
const moduleAccess: Record<ModuleName, string[]> = {
  dashboard: ['admin', 'vendedor', 'cliente'],
  inventory: ['admin', 'vendedor'],
  clients: ['admin', 'vendedor'],
  suppliers: ['admin'],
  sales: ['admin', 'vendedor'],
  billing: ['admin', 'vendedor'],
  users: ['admin'],
};

// Module components
const moduleComponents: Record<ModuleName, React.ComponentType> = {
  dashboard: DashboardView,
  inventory: InventoryView,
  clients: ClientsView,
  suppliers: SuppliersView,
  sales: SalesView,
  billing: BillingView,
  users: UsersView,
};

export default function Home() {
  const { currentUser, activeModule, setActiveModule } = useAppStore();

  if (!currentUser) {
    return <LoginForm />;
  }

  // If the active module is not accessible by the current user, redirect to dashboard
  if (!moduleAccess[activeModule].includes(currentUser.role)) {
    setActiveModule('dashboard');
  }

  const ActiveModule = moduleComponents[activeModule];
  const allowedRoles = moduleAccess[activeModule];

  return (
    <AppShell>
      <AuthGuard allowedRoles={allowedRoles}>
        <ActiveModule />
      </AuthGuard>
    </AppShell>
  );
}
