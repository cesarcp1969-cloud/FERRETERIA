'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export interface Warehouse {
  id: string;
  name: string;
  description?: string;
  location?: string;
  createdAt: string;
}

interface WarehouseFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  warehouse?: Warehouse | null;
  onSuccess: () => void;
}

export function WarehouseForm({ open, onOpenChange, warehouse, onSuccess }: WarehouseFormProps) {
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEditing = !!warehouse;

  useEffect(() => {
    if (open) {
      if (warehouse) {
        setName(warehouse.name);
        setDescription(warehouse.description || '');
        setLocation(warehouse.location || '');
      } else {
        setName('');
        setDescription('');
        setLocation('');
      }
      setErrors({});
    }
  }, [warehouse, open]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'El nombre es requerido';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const body: Record<string, string | null> = {
        name: name.trim(),
        description: description.trim() || null,
        location: location.trim() || null,
      };

      const url = isEditing ? `/api/warehouses/${warehouse!.id}` : '/api/warehouses';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        console.error('Error creating warehouse:', res.status, data);
        toast.error(data.error || 'Error al guardar bodega');
        return;
      }

      toast.success(isEditing ? 'Bodega actualizada correctamente' : 'Bodega creada correctamente');
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error('Error de conexión. Intente nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Bodega' : 'Nueva Bodega'}</DialogTitle>
          <DialogDescription>
            {isEditing ? 'Modifica los datos de la bodega' : 'Ingresa los datos de la nueva bodega'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="warehouseName">Nombre *</Label>
            <Input
              id="warehouseName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Bodega Central"
              className={errors.name ? 'border-destructive' : ''}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="warehouseLocation">Ubicación</Label>
            <Input
              id="warehouseLocation"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej. Av. Principal 123"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="warehouseDescription">Descripción</Label>
            <Textarea
              id="warehouseDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descripción adicional (opcional)"
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditing ? 'Actualizar' : 'Crear'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
