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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatSriStatus } from '@/lib/helpers';
import type { Invoice } from '@/lib/types';

interface SriStatusUpdateDialogProps {
  invoice: Invoice | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
}

export function SriStatusUpdateDialog({
  invoice,
  open,
  onOpenChange,
  onUpdated,
}: SriStatusUpdateDialogProps) {
  const { toast } = useToast();
  const [sriStatus, setSriStatus] = useState<string>('');
  const [sriAuthNumber, setSriAuthNumber] = useState('');
  const [sriAuthDate, setSriAuthDate] = useState('');
  const [sriMessages, setSriMessages] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reset form when invoice changes
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen && invoice) {
      setSriStatus(invoice.sriStatus);
      setSriAuthNumber(invoice.sriAuthNumber || '');
      setSriAuthDate(invoice.sriAuthDate ? invoice.sriAuthDate.split('T')[0] : '');
      setSriMessages(invoice.sriMessages || '');
    }
    onOpenChange(newOpen);
  };

  const handleSubmit = async () => {
    if (!invoice || !sriStatus) return;

    setSubmitting(true);
    try {
      const body: Record<string, unknown> = { sriStatus };
      if (sriStatus === 'authorized') {
        body.sriAuthNumber = sriAuthNumber;
        body.sriAuthDate = sriAuthDate ? new Date(sriAuthDate).toISOString() : undefined;
      }
      if (sriStatus === 'rejected' || sriStatus === 'not_returned') {
        body.sriMessages = sriMessages;
      }

      const res = await fetch(`/api/invoices/${invoice.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al actualizar el estado SRI');
      }

      toast({
        title: 'Estado SRI actualizado',
        description: `Factura #${invoice.invoiceNumber}: ${formatSriStatus(sriStatus).label}`,
      });

      onUpdated?.();
      onOpenChange(false);
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'Error al actualizar el estado SRI',
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const showAuthFields = sriStatus === 'authorized';
  const showMessagesField = sriStatus === 'rejected' || sriStatus === 'not_returned';

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Actualizar Estado SRI</DialogTitle>
          <DialogDescription>
            Factura #{invoice?.invoiceNumber} - Actualizar estado en el SRI
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Estado SRI</Label>
            <Select value={sriStatus} onValueChange={setSriStatus}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Seleccione estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pendiente de firma</SelectItem>
                <SelectItem value="signed">Firmada</SelectItem>
                <SelectItem value="sent">Enviada al SRI</SelectItem>
                <SelectItem value="authorized">Autorizada</SelectItem>
                <SelectItem value="rejected">Rechazada</SelectItem>
                <SelectItem value="not_returned">No devuelta</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {showAuthFields && (
            <>
              <div className="space-y-2">
                <Label>Número de Autorización</Label>
                <Input
                  value={sriAuthNumber}
                  onChange={(e) => setSriAuthNumber(e.target.value)}
                  placeholder="Número de autorización del SRI"
                />
              </div>
              <div className="space-y-2">
                <Label>Fecha de Autorización</Label>
                <Input
                  type="date"
                  value={sriAuthDate}
                  onChange={(e) => setSriAuthDate(e.target.value)}
                />
              </div>
            </>
          )}

          {showMessagesField && (
            <div className="space-y-2">
              <Label>Mensajes del SRI</Label>
              <Textarea
                value={sriMessages}
                onChange={(e) => setSriMessages(e.target.value)}
                placeholder="Mensajes o motivos de rechazo del SRI..."
                className="min-h-[80px]"
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !sriStatus}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            {submitting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Guardar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
