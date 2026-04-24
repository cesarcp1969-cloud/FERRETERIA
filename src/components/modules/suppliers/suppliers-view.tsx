'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Supplier } from '@/lib/types';
import { formatDocument, getDocumentTypeLabel, getPersonTypeLabel } from '@/lib/helpers';
import { SupplierForm } from './supplier-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Plus, MoreHorizontal, Pencil, Trash2, Truck } from 'lucide-react';
import { toast } from 'sonner';

export function SuppliersView() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchSuppliers = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      const res = await fetch(`/api/suppliers?${params.toString()}`);
      if (!res.ok) throw new Error('Error al cargar proveedores');
      const data = await res.json();
      setSuppliers(data);
    } catch {
      toast.error('Error al cargar los proveedores');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/suppliers/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || 'Error al eliminar proveedor');
        return;
      }
      toast.success('Proveedor eliminado exitosamente');
      setDeleteTarget(null);
      fetchSuppliers();
    } catch {
      toast.error('Error de conexión al servidor');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setFormOpen(true);
  };

  const handleNew = () => {
    setEditingSupplier(null);
    setFormOpen(true);
  };

  const handleFormSuccess = () => {
    fetchSuppliers();
  };

  const getDocumentBadgeVariant = (type: string) => {
    switch (type) {
      case 'ruc':
        return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
      case 'cedula':
        return 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 border-sky-200 dark:border-sky-800';
      case 'pasaporte':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-800';
      default:
        return '';
    }
  };

  const getTypeBadgeVariant = (type: string) => {
    if (type === 'juridica') {
      return 'bg-violet-100 text-violet-800 dark:bg-violet-900/40 dark:text-violet-300 border-violet-200 dark:border-violet-800';
    }
    return 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-300 border-teal-200 dark:border-teal-800';
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Truck className="h-6 w-6 text-primary" />
            Proveedores
          </h1>
          <p className="text-sm text-muted-foreground">
            Gestión de proveedores de la ferretería
          </p>
        </div>
        <Button onClick={handleNew} className="shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Proveedor
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre, documento..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setLoading(true);
          }}
          className="pl-10 max-w-sm"
        />
      </div>

      {/* Desktop Table */}
      <Card className="hidden md:block">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : suppliers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <Truck className="h-12 w-12 mb-4 opacity-40" />
              <p className="text-lg font-medium">No se encontraron proveedores</p>
              <p className="text-sm">
                {search ? 'Intenta con otro término de búsqueda' : 'Crea el primer proveedor para comenzar'}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Razón Social</TableHead>
                  <TableHead>Nombre Comercial</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Teléfono</TableHead>
                  <TableHead>Ciudad</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-xs ${getTypeBadgeVariant(supplier.type)}`}
                      >
                        {getPersonTypeLabel(supplier.type)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <Badge
                          variant="outline"
                          className={`text-xs w-fit ${getDocumentBadgeVariant(supplier.documentType)}`}
                        >
                          {getDocumentTypeLabel(supplier.documentType)}
                        </Badge>
                        <span className="text-xs font-mono">
                          {formatDocument(supplier.documentType, supplier.documentNumber)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{supplier.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {supplier.tradeName || '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {supplier.email || '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {supplier.phone || '—'}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {supplier.city || '—'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Acciones</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleEdit(supplier)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => setDeleteTarget(supplier)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Eliminar
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-1" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          ))
        ) : suppliers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Truck className="h-12 w-12 mb-4 opacity-40" />
            <p className="text-lg font-medium">No se encontraron proveedores</p>
            <p className="text-sm">
              {search ? 'Intenta con otro término de búsqueda' : 'Crea el primer proveedor para comenzar'}
            </p>
          </div>
        ) : (
          suppliers.map((supplier) => (
            <Card key={supplier.id}>
              <CardHeader className="p-4 pb-2">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-base">{supplier.name}</CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-xs ${getTypeBadgeVariant(supplier.type)}`}
                      >
                        {getPersonTypeLabel(supplier.type)}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={`text-xs ${getDocumentBadgeVariant(supplier.documentType)}`}
                      >
                        {getDocumentTypeLabel(supplier.documentType)}
                      </Badge>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleEdit(supplier)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setDeleteTarget(supplier)}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-sm space-y-1 text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground">Documento:</span>{' '}
                    {formatDocument(supplier.documentType, supplier.documentNumber)}
                  </p>
                  {supplier.tradeName && (
                    <p>
                      <span className="font-medium text-foreground">Nombre Comercial:</span>{' '}
                      {supplier.tradeName}
                    </p>
                  )}
                  {supplier.email && (
                    <p>
                      <span className="font-medium text-foreground">Email:</span> {supplier.email}
                    </p>
                  )}
                  {supplier.phone && (
                    <p>
                      <span className="font-medium text-foreground">Teléfono:</span>{' '}
                      {supplier.phone}
                    </p>
                  )}
                  {supplier.city && (
                    <p>
                      <span className="font-medium text-foreground">Ciudad:</span>{' '}
                      {supplier.city}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Supplier Form Dialog */}
      <SupplierForm
        open={formOpen}
        onOpenChange={setFormOpen}
        supplier={editingSupplier}
        onSuccess={handleFormSuccess}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar proveedor?</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Está seguro de eliminar al proveedor <strong>{deleteTarget?.name}</strong>? Esta
              acción desactivará el proveedor del sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleteLoading}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteLoading ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
