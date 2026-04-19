'use client';

import { useAppStore } from '@/lib/store';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRoles: string[];
  fallback?: React.ReactNode;
}

const defaultFallback = (
  <div className="flex items-center justify-center min-h-[60vh]">
    <Card className="w-full max-w-md">
      <CardContent className="flex flex-col items-center gap-4 p-8 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          <ShieldAlert className="h-8 w-8 text-destructive" />
        </div>
        <div>
          <h3 className="text-lg font-semibold">Acceso no autorizado</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            No tienes permisos para acceder a este módulo. Contacta al administrador si crees que es un error.
          </p>
        </div>
      </CardContent>
    </Card>
  </div>
);

export function AuthGuard({ children, allowedRoles, fallback }: AuthGuardProps) {
  const currentUser = useAppStore((s) => s.currentUser);

  if (!currentUser) {
    return fallback ?? defaultFallback;
  }

  if (!allowedRoles.includes(currentUser.role)) {
    return fallback ?? defaultFallback;
  }

  return <>{children}</>;
}
