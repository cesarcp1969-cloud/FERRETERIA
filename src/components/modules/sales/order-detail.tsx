'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, CheckCircle2, XCircle, FileText } from 'lucide-react';
import { formatCurrency, formatDate, formatOrderStatus } from '@/lib/helpers';
import type { Order } from '@/lib/types';

interface OrderDetailProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm?: (orderId: string) => void;
  onCancel?: (orderId: string) => void;
  onGenerateInvoice?: (orderId: string) => void;
  onViewInvoice?: (orderId: string) => void;
  actionLoading?: string | null;
}

export function OrderDetail({
  order,
  open,
  onOpenChange,
  onConfirm,
  onCancel,
  onGenerateInvoice,
  onViewInvoice,
  actionLoading,
}: OrderDetailProps) {
  if (!order) return null;

  const statusInfo = formatOrderStatus(order.status);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            Pedido #{order.orderNumber}
            <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
          </DialogTitle>
          <DialogDescription>
            Creado el {formatDate(order.createdAt)}
            {order.user && ` por ${order.user.name}`}
          </DialogDescription>
        </DialogHeader>

        {/* Client info */}
        {order.client && (
          <div className="rounded-lg border p-4 space-y-1">
            <h4 className="text-sm font-semibold text-muted-foreground">Cliente</h4>
            <p className="font-medium">{order.client.name}</p>
            <p className="text-sm text-muted-foreground">
              {order.client.documentType.toUpperCase()}: {order.client.documentNumber}
            </p>
            {order.client.email && (
              <p className="text-sm text-muted-foreground">{order.client.email}</p>
            )}
            {order.client.phone && (
              <p className="text-sm text-muted-foreground">Tel: {order.client.phone}</p>
            )}
          </div>
        )}

        {/* Items */}
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead className="text-right">Cant.</TableHead>
                <TableHead className="text-right">P. Unit.</TableHead>
                <TableHead className="text-right">Desc.</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
                <TableHead className="text-right">IVA</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items?.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">
                    {item.product?.name || item.productId}
                    {item.product?.sku && (
                      <span className="ml-2 text-xs text-muted-foreground">
                        ({item.product.sku})
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                  <TableCell className="text-right">
                    {item.discount > 0 ? formatCurrency(item.discount) : '-'}
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(item.subtotal)}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.tax)}</TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(item.total)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal:</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">IVA (12%):</span>
              <span>{formatCurrency(order.tax)}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-lg">
              <span>Total:</span>
              <span>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Notes */}
        {order.notes && (
          <div className="rounded-lg border p-4">
            <h4 className="text-sm font-semibold text-muted-foreground mb-1">Notas</h4>
            <p className="text-sm">{order.notes}</p>
          </div>
        )}

        {/* Cancellation info */}
        {order.status === 'cancelled' && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
            <h4 className="text-sm font-semibold text-red-700 dark:text-red-400 mb-1">
              Pedido Cancelado
            </h4>
            <p className="text-sm text-red-600 dark:text-red-300">
              El stock de los productos ha sido restaurado automáticamente.
            </p>
          </div>
        )}

        {/* Actions */}
        <DialogFooter className="gap-2 sm:gap-0">
          {order.status === 'pending' && onConfirm && (
            <Button
              onClick={() => onConfirm(order.id)}
              disabled={actionLoading === order.id}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {actionLoading === order.id ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Confirmar
            </Button>
          )}
          {(order.status === 'pending' || order.status === 'confirmed') && onCancel && (
            <Button
              variant="destructive"
              onClick={() => onCancel(order.id)}
              disabled={actionLoading === order.id}
            >
              {actionLoading === order.id ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="mr-2 h-4 w-4" />
              )}
              Cancelar Pedido
            </Button>
          )}
          {order.status === 'confirmed' && onGenerateInvoice && (
            <Button
              onClick={() => onGenerateInvoice(order.id)}
              disabled={actionLoading === order.id}
            >
              {actionLoading === order.id ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <FileText className="mr-2 h-4 w-4" />
              )}
              Generar Factura
            </Button>
          )}
          {order.status === 'invoiced' && onViewInvoice && (
            <Button
              variant="outline"
              onClick={() => onViewInvoice(order.id)}
            >
              <FileText className="mr-2 h-4 w-4" />
              Ver Factura
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
