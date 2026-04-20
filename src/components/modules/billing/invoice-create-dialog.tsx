'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, FileText, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDate } from '@/lib/helpers';
import type { Order } from '@/lib/types';

interface InvoiceCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedOrderId?: string | null;
  onInvoiceCreated?: () => void;
}

export function InvoiceCreateDialog({
  open,
  onOpenChange,
  preselectedOrderId,
  onInvoiceCreated,
}: InvoiceCreateDialogProps) {
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string>('');
  const [environment, setEnvironment] = useState<'pruebas' | 'producción'>('pruebas');
  const [emissionType, setEmissionType] = useState<'normal' | 'contingencia'>('normal');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Fetch confirmed orders
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/orders?status=confirmed');
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        if (preselectedOrderId && data.some((o: Order) => o.id === preselectedOrderId)) {
          setSelectedOrderId(preselectedOrderId);
        }
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [preselectedOrderId]);

  useEffect(() => {
    if (open) {
      fetchOrders();
    }
  }, [open, fetchOrders]);

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  const handleSubmit = async () => {
    if (!selectedOrderId) {
      toast({ title: 'Error', description: 'Seleccione un pedido', variant: 'destructive' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: selectedOrderId,
          environment,
          emissionType,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al crear la factura');
      }

      const invoice = await res.json();
      toast({
        title: 'Factura generada',
        description: `Factura #${invoice.invoiceNumber} creada exitosamente`,
      });

      onInvoiceCreated?.();
      onOpenChange(false);
      setSelectedOrderId('');
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Error al generar la factura',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Generar Factura Electrónica
          </DialogTitle>
          <DialogDescription>
            Seleccione un pedido confirmado para generar su factura electrónica
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Order selector */}
          <div className="space-y-2">
            <Label>Pedido Confirmado</Label>
            {loading ? (
              <div className="flex items-center justify-center h-10">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            ) : orders.length === 0 ? (
              <div className="flex items-center gap-2 p-3 rounded-md border text-muted-foreground text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" />
                No hay pedidos confirmados para facturar
              </div>
            ) : (
              <Select value={selectedOrderId} onValueChange={setSelectedOrderId}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccione un pedido" />
                </SelectTrigger>
                <SelectContent>
                  {orders.map((order) => (
                    <SelectItem key={order.id} value={order.id}>
                      #{order.orderNumber} - {order.client?.name || 'Sin cliente'} - {formatCurrency(order.total)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Order summary */}
          {selectedOrder && (
            <div className="rounded-lg border p-4 space-y-3">
              <h4 className="text-sm font-semibold">Resumen del Pedido #{selectedOrder.orderNumber}</h4>
              {selectedOrder.client && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Cliente: </span>
                  <span className="font-medium">{selectedOrder.client.name}</span>
                  <span className="text-muted-foreground ml-2">
                    ({selectedOrder.client.documentType.toUpperCase()}: {selectedOrder.client.documentNumber})
                  </span>
                </div>
              )}

              {selectedOrder.items && selectedOrder.items.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead className="text-right">Cant.</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedOrder.items.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell className="text-sm">{item.product?.name || '-'}</TableCell>
                        <TableCell className="text-right">{item.quantity}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              <div className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span>{formatCurrency(selectedOrder.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">IVA (12%):</span>
                  <span>{formatCurrency(selectedOrder.tax)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold">
                  <span>Total:</span>
                  <span>{formatCurrency(selectedOrder.total)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Environment & Emission type */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Ambiente</Label>
              <Select value={environment} onValueChange={(v) => setEnvironment(v as 'pruebas' | 'producción')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pruebas">Pruebas</SelectItem>
                  <SelectItem value="producción">Producción</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Tipo de Emisión</Label>
              <Select value={emissionType} onValueChange={(v) => setEmissionType(v as 'normal' | 'contingencia')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="contingencia">Contingencia</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-300">
                <strong>Nota:</strong> En producción, se requiere un certificado digital (firma digital) 
                de un proveedor certificado y un PAC (Proveedor de Autorización de Comprobantes) 
                para firmar y enviar comprobantes al SRI. Esta es una simulación.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !selectedOrderId || orders.length === 0}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {submitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileText className="mr-2 h-4 w-4" />
            )}
            Generar Factura
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
