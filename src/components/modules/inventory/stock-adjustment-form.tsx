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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/lib/store';
import type { Product } from '@/lib/types';
import type { Warehouse } from './warehouse-form';

interface StockAdjustmentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  warehouses: Warehouse[];
  onSuccess: () => void;
}

const ADJUSTMENT_TYPES = [
  { value: 'entry', label: 'Entrada', description: 'Agregar stock al inventario' },
  { value: 'exit', label: 'Salida', description: 'Retirar stock del inventario' },
  { value: 'adjustment', label: 'Ajuste', description: 'Ajustar stock (positivo o negativo)' },
];

export function StockAdjustmentForm({ open, onOpenChange, products, warehouses, onSuccess }: StockAdjustmentFormProps) {
  const { currentUser } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [productId, setProductId] = useState('');
  const [warehouseId, setWarehouseId] = useState('');
  const [type, setType] = useState('entry');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setProductId('');
      setWarehouseId(warehouses.length === 1 ? warehouses[0].id : '');
      setType('entry');
      setQuantity('');
      setReason('');
      setErrors({});
    }
  }, [open, warehouses]);

  const selectedProduct = products.find((p) => p.id === productId);

  const getNewStock = (): number | null => {
    if (!selectedProduct || !quantity) return null;
    const qty = parseFloat(quantity);
    if (isNaN(qty)) return null;

    switch (type) {
      case 'entry':
        return selectedProduct.stock + qty;
      case 'exit':
        return selectedProduct.stock - qty;
      case 'adjustment':
        return selectedProduct.stock + qty;
      default:
        return null;
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!productId) newErrors.productId = 'Selecciona un producto';
    if (!warehouseId) newErrors.warehouseId = 'Selecciona una bodega';
    if (!quantity || parseFloat(quantity) <= 0) newErrors.quantity = 'Cantidad debe ser mayor a 0';
    if (!reason.trim()) newErrors.reason = 'El motivo es requerido';

    if (type === 'exit' && selectedProduct) {
      const qty = parseFloat(quantity);
      if (!isNaN(qty) && qty > selectedProduct.stock) {
        newErrors.quantity = `Stock insuficiente (disponible: ${selectedProduct.stock})`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const qty = parseFloat(quantity);
      const body = {
        productId,
        warehouseId,
        type,
        quantity: type === 'adjustment' ? qty : qty,
        reason: reason.trim(),
        userId: currentUser?.id,
      };

      const res = await fetch('/api/stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || 'Error al ajustar stock');
        return;
      }

      toast.success('Stock ajustado correctamente');
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error('Error de conexión');
    } finally {
      setLoading(false);
    }
  };

  const newStock = getNewStock();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Ajustar Stock</DialogTitle>
          <DialogDescription>
            Registra un movimiento de inventario
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Product Selector */}
          <div className="space-y-2">
            <Label>Producto *</Label>
            <Select value={productId} onValueChange={setProductId}>
              <SelectTrigger className={errors.productId ? 'border-destructive' : ''}>
                <SelectValue placeholder="Seleccionar producto" />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.sku} - {p.name} (Stock: {p.stock})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.productId && <p className="text-xs text-destructive">{errors.productId}</p>}
          </div>

          {/* Warehouse Selector */}
          <div className="space-y-2">
            <Label>Bodega *</Label>
            <Select value={warehouseId} onValueChange={setWarehouseId}>
              <SelectTrigger className={errors.warehouseId ? 'border-destructive' : ''}>
                <SelectValue placeholder="Seleccionar bodega" />
              </SelectTrigger>
              <SelectContent>
                {warehouses.map((w) => (
                  <SelectItem key={w.id} value={w.id}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.warehouseId && <p className="text-xs text-destructive">{errors.warehouseId}</p>}
          </div>

          {/* Type */}
          <div className="space-y-2">
            <Label>Tipo de Movimiento *</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ADJUSTMENT_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    <div>
                      <span className="font-medium">{t.label}</span>
                      <span className="ml-2 text-xs text-muted-foreground">{t.description}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Quantity */}
          <div className="space-y-2">
            <Label htmlFor="adjQuantity">
              Cantidad {type === 'adjustment' ? '(positiva o negativa)' : '*'}
            </Label>
            <Input
              id="adjQuantity"
              type="number"
              step="0.01"
              min={type === 'adjustment' ? undefined : '0.01'}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="0"
              className={errors.quantity ? 'border-destructive' : ''}
            />
            {errors.quantity && <p className="text-xs text-destructive">{errors.quantity}</p>}
          </div>

          {/* Reason */}
          <div className="space-y-2">
            <Label htmlFor="adjReason">Motivo *</Label>
            <Input
              id="adjReason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Razón del ajuste"
              className={errors.reason ? 'border-destructive' : ''}
            />
            {errors.reason && <p className="text-xs text-destructive">{errors.reason}</p>}
          </div>

          {/* Preview */}
          {selectedProduct && newStock !== null && (
            <div className="rounded-lg border bg-muted/50 p-3">
              <p className="text-sm font-medium mb-1">Vista Previa</p>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted-foreground">Stock actual:</span>
                <span className="font-medium">{selectedProduct.stock} {selectedProduct.unit}</span>
                <span className="text-muted-foreground">→</span>
                <span className={`font-bold ${newStock < 0 ? 'text-destructive' : newStock <= selectedProduct.minStock ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {newStock} {selectedProduct.unit}
                </span>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Aplicar Ajuste
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
