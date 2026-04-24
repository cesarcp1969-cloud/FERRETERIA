'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Loader2,
  FileText,
  Download,
  Pen,
  Send,
  ShieldCheck,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSignature,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency, formatDate, formatSriStatus } from '@/lib/helpers';
import type { Invoice } from '@/lib/types';

interface InvoiceDetailProps {
  invoice: Invoice | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: () => void;
}

// SRI Status timeline steps
const SRI_STEPS = [
  { key: 'pending', label: 'Generada', icon: FileText },
  { key: 'signed', label: 'Firmada', icon: Pen },
  { key: 'sent', label: 'Enviada al SRI', icon: Send },
  { key: 'authorized', label: 'Autorizada', icon: ShieldCheck },
] as const;

function getStepIndex(status: string): number {
  const index = SRI_STEPS.findIndex((s) => s.key === status);
  if (status === 'rejected' || status === 'not_returned') return 2; // Failed at sent step
  return index >= 0 ? index : 0;
}

export function InvoiceDetail({
  invoice: invoiceProp,
  open,
  onOpenChange,
  onUpdated,
}: InvoiceDetailProps) {
  const { toast } = useToast();
  const [xmlExpanded, setXmlExpanded] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [xmlContent, setXmlContent] = useState<string | null>(null);
  const [xmlLoading, setXmlLoading] = useState(false);
  
  // Local invoice state to track changes
  const [invoice, setInvoice] = useState(invoiceProp);

  // Sync invoice when prop changes
  useEffect(() => {
    setInvoice(invoiceProp);
  }, [invoiceProp]);

  // Refresh invoice after actions
  useEffect(() => {
    if (invoice?.id && actionLoading === null) {
      fetch(`/api/invoices/${invoice.id}`)
        .then(res => res.json())
        .then(data => {
          if (data) {
            setInvoice(data);
          }
        })
        .catch(() => {});
    }
  }, [invoice?.id, actionLoading]);

  // Reset XML content when invoice changes
  useEffect(() => {
    setXmlContent(null);
    setXmlExpanded(false);
  }, [invoice?.id]);

  if (!invoice) return null;

  const statusInfo = formatSriStatus(invoice.sriStatus);
  const currentStep = getStepIndex(invoice.sriStatus);

  // Fetch XML content
  const fetchXml = async () => {
    setXmlLoading(true);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/xml`);
      if (res.ok) {
        const data = await res.json();
        setXmlContent(data.xml || 'No se pudo generar el XML');
      } else {
        const errorData = await res.json().catch(() => ({ error: 'Error desconocido' }));
        setXmlContent(errorData.error || 'No se pudo obtener el XML');
      }
    } catch {
      setXmlContent('Error al obtener el XML. Verifique su conexión.');
    } finally {
      setXmlLoading(false);
    }
  };

  // Download XML
  const handleDownloadXml = async () => {
    await fetchXml();
    if (xmlContent) {
      const blob = new Blob([xmlContent], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `factura-${invoice.invoiceNumber}.xml`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

const handleSign = async () => {
    setActionLoading('sign');
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/sign`, {
        method: 'POST',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al firmar');
      }
      const data = await res.json();
      toast({ title: 'Factura firmada', description: data.message || 'Firma digital aplicada' });
      onUpdated?.();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'No se pudo firmar la factura', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleSendToSri = async () => {
    setActionLoading('send');
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/send`, {
        method: 'POST',
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al enviar');
      }
      const data = await res.json();
      toast({ title: 'Factura enviada al SRI', description: data.mensajes || data.message });
      onUpdated?.();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'No se pudo enviar al SRI', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckAuthorization = async () => {
    setActionLoading('auth');
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/authorize`, {
        method: 'POST',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Error al consultar');
      }

      const data = await res.json();

      if (data.estado === 'AUTORIZADO') {
        toast({
          title: 'Factura Autorizada',
          description: data.mensajes || `Autorización: ${data.numeroAutorizacion}`,
        });
      } else if (data.estado === 'EN_PROCESO') {
        toast({
          title: 'En Proceso',
          description: data.mensajes || 'La factura está en proceso de autorización',
        });
      } else {
        toast({
          title: 'Factura Rechazada',
          description: data.mensajes || 'El SRI ha rechazado la factura',
          variant: 'destructive',
        });
      }

      onUpdated?.();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'No se pudo consultar la autorización', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            Factura #{invoice.invoiceNumber}
            <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
          </DialogTitle>
          <DialogDescription>
            Pedido #{invoice.order?.orderNumber || invoice.orderId} | 
            Emitida el {formatDate(invoice.issueDate)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Invoice header info */}
          <div className="grid grid-cols-2 gap-4 rounded-lg border p-4">
            <div>
              <p className="text-xs text-muted-foreground">Cliente</p>
              <p className="font-medium">{invoice.client?.name || '-'}</p>
              {invoice.client && (
                <p className="text-sm text-muted-foreground">
                  {invoice.client.documentType.toUpperCase()}: {invoice.client.documentNumber}
                </p>
              )}
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Ambiente</p>
              <p className="font-medium capitalize">{invoice.environment}</p>
              <p className="text-xs text-muted-foreground">
                Emisión: {invoice.emissionType === 'normal' ? 'Normal' : 'Contingencia'}
              </p>
            </div>
          </div>

          {/* Access key */}
          {invoice.accessKey && (
            <div className="rounded-lg border p-4">
              <p className="text-xs text-muted-foreground mb-1">Clave de Acceso</p>
              <p className="font-mono text-sm break-all">{invoice.accessKey}</p>
            </div>
          )}

          {/* SRI Status Timeline */}
          <div className="rounded-lg border p-4">
            <h4 className="text-sm font-semibold mb-4">Proceso SRI</h4>
            <div className="flex items-center justify-between">
              {SRI_STEPS.map((step, idx) => {
                const Icon = step.icon;
                const isCompleted = idx < currentStep;
                const isCurrent = idx === currentStep && !['rejected', 'not_returned'].includes(invoice.sriStatus);
                const isRejected = invoice.sriStatus === 'rejected' && idx === currentStep;
                const isNotReturned = invoice.sriStatus === 'not_returned' && idx === currentStep;

                return (
                  <div key={step.key} className="flex items-center">
                    <div className="flex flex-col items-center gap-1.5">
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full border-2 transition-colors ${
                          isCompleted
                            ? 'border-emerald-500 bg-emerald-500 text-white'
                            : isCurrent
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                            : isRejected || isNotReturned
                            ? 'border-red-500 bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400'
                            : 'border-muted-foreground/30 text-muted-foreground/50'
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : isRejected || isNotReturned ? (
                          <XCircleIcon className="h-4 w-4" />
                        ) : (
                          <Icon className="h-4 w-4" />
                        )}
                      </div>
                      <span
                        className={`text-[10px] text-center leading-tight ${
                          isCompleted || isCurrent ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 
                          isRejected || isNotReturned ? 'text-red-600 dark:text-red-400 font-medium' :
                          'text-muted-foreground'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                    {idx < SRI_STEPS.length - 1 && (
                      <div
                        className={`h-0.5 w-8 sm:w-16 mx-1 transition-colors ${
                          idx < currentStep ? 'bg-emerald-500' : 'bg-muted-foreground/20'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Rejection info */}
            {(invoice.sriStatus === 'rejected' || invoice.sriStatus === 'not_returned') && invoice.sriMessages && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 dark:border-red-900 dark:bg-red-950/30">
                <p className="text-sm font-medium text-red-700 dark:text-red-400">Motivo de rechazo:</p>
                <p className="text-sm text-red-600 dark:text-red-300 mt-1">{invoice.sriMessages}</p>
              </div>
            )}

            {/* Authorization info */}
            {invoice.sriStatus === 'authorized' && (
              <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">Nro. Autorización:</span>
                    <p className="font-mono text-xs break-all">{invoice.sriAuthNumber || '-'}</p>
                  </div>
                  <div>
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">Fecha Autorización:</span>
                    <p>{invoice.sriAuthDate ? formatDate(invoice.sriAuthDate) : '-'}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* XML Content */}
          <Collapsible onOpenChange={(isOpen) => { if (isOpen) fetchXml(); setXmlExpanded(isOpen); }}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="w-full justify-between">
                <span className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Ver Contenido XML
                </span>
                <ChevronDown className={`h-4 w-4 transition-transform ${xmlExpanded ? 'rotate-180' : ''}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="mt-2 rounded-lg border bg-muted/30 p-4 max-h-64 overflow-y-auto">
                {xmlLoading ? (
                  <div className="flex items-center justify-center h-20">
                    <Loader2 className="h-5 w-5 animate-spin" />
                  </div>
                ) : (
                  <pre className="text-xs font-mono whitespace-pre-wrap break-all">
                    {xmlContent || 'No disponible'}
                  </pre>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Disclaimer */}
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
              <div className="text-xs text-amber-700 dark:text-amber-300">
                <p className="font-semibold mb-1">Simulación SRI</p>
                <p>
                  En producción, se requiere: (1) Un certificado digital (firma digital) de un proveedor 
                  certificado por el SRI, (2) Un PAC (Proveedor de Autorización de Comprobantes) para 
                  firmar y enviar los comprobantes electrónicos, (3) Conexión a los servicios web reales 
                  del SRI. Este módulo es una simulación con fines demostrativos.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <DialogFooter className="gap-2 sm:gap-0 flex-wrap">
          {invoice.sriStatus === 'pending' && (
            <Button
              onClick={handleSign}
              disabled={actionLoading === 'sign'}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {actionLoading === 'sign' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Pen className="mr-2 h-4 w-4" />
              )}
              Firmar Digitalmente
            </Button>
          )}
          {invoice.sriStatus === 'signed' && (
            <Button
              onClick={handleSendToSri}
              disabled={actionLoading === 'send'}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {actionLoading === 'send' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              Enviar al SRI
            </Button>
          )}
          {invoice.sriStatus === 'sent' && (
            <Button
              onClick={handleCheckAuthorization}
              disabled={actionLoading === 'auth'}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {actionLoading === 'auth' ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="mr-2 h-4 w-4" />
              )}
              Consultar Autorización
            </Button>
          )}
          <Button variant="outline" onClick={handleDownloadXml}>
            <Download className="mr-2 h-4 w-4" />
            Descargar XML
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Simple XCircle icon component to avoid import collision
function XCircleIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6" />
      <path d="m9 9 6 6" />
    </svg>
  );
}
