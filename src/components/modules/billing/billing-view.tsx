'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Loader2,
  FileText,
  Plus,
  Eye,
  RefreshCw,
  Download,
  MoreHorizontal,
  Pen,
  Settings,
  FileKey,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatDate, formatSriStatus } from '@/lib/helpers';
import { InvoiceDetail } from './invoice-detail';
import { InvoiceCreateDialog } from './invoice-create-dialog';
import { SriStatusUpdateDialog } from './sri-status-update-dialog';
import { InvoiceConfigDialog } from './invoice-config-dialog';
import { CertificateUploadDialog } from './certificate-upload-dialog';
import type { Invoice } from '@/lib/types';

export function BillingView() {
  const { toast } = useToast();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [sriStatusFilter, setSriStatusFilter] = useState<string>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [sriUpdateOpen, setSriUpdateOpen] = useState(false);
  const [sriUpdateInvoice, setSriUpdateInvoice] = useState<Invoice | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [certOpen, setCertOpen] = useState(false);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (sriStatusFilter !== 'all') params.set('status', sriStatusFilter);
      const res = await fetch(`/api/invoices?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setInvoices(data);
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, [sriStatusFilter]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const handleViewDetail = async (invoiceId: string) => {
    try {
      const res = await fetch(`/api/invoices/${invoiceId}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedInvoice(data);
        setDetailOpen(true);
      }
    } catch {
      toast({ title: 'Error', description: 'No se pudo cargar el detalle', variant: 'destructive' });
    }
  };

  const handleOpenSriUpdate = (invoice: Invoice) => {
    setSriUpdateInvoice(invoice);
    setSriUpdateOpen(true);
  };

  const handleDownloadXml = async (invoice: Invoice) => {
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/xml`);
      if (res.ok) {
        const data = await res.json();
        const xmlStr = data.xml || '';
        if (!xmlStr) {
          toast({ title: 'Sin XML', description: 'La factura no tiene contenido XML generado', variant: 'destructive' });
          return;
        }
        const blob = new Blob([xmlStr], { type: 'application/xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `factura-${invoice.invoiceNumber}.xml`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } else {
        const errorData = await res.json().catch(() => ({ error: 'Error desconocido' }));
        throw new Error(errorData.error || 'Error al obtener XML');
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'No se pudo descargar el XML',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Facturación Electrónica</h2>
          <p className="text-muted-foreground">Gestión de facturas electrónicas y estado SRI</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCertOpen(true)}>
            <FileKey className="mr-2 h-4 w-4" />
            Certificado
          </Button>
          <Button variant="outline" onClick={() => setConfigOpen(true)}>
            <Settings className="mr-2 h-4 w-4" />
            Configurar
          </Button>
          <Button
            onClick={() => setCreateOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Generar Factura
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 items-center">
            <Select value={sriStatusFilter} onValueChange={setSriStatusFilter}>
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="Estado SRI" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="pending">Pendiente de firma</SelectItem>
                <SelectItem value="signed">Firmada</SelectItem>
                <SelectItem value="sent">Enviada al SRI</SelectItem>
                <SelectItem value="authorized">Autorizada</SelectItem>
                <SelectItem value="rejected">Rechazada</SelectItem>
                <SelectItem value="not_returned">No devuelta</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={fetchInvoices}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Actualizar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Invoices table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-48">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-2">
              <FileText className="h-8 w-8" />
              <p>No se encontraron facturas</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCreateOpen(true)}
              >
                <Plus className="mr-2 h-4 w-4" />
                Generar primera factura
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead># Factura</TableHead>
                    <TableHead># Pedido</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Clave de Acceso</TableHead>
                    <TableHead>Estado SRI</TableHead>
                    <TableHead>Fecha Emisión</TableHead>
                    <TableHead>Fecha Autorización</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((invoice) => {
                    const statusInfo = formatSriStatus(invoice.sriStatus);
                    return (
                      <TableRow
                        key={invoice.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => handleViewDetail(invoice.id)}
                      >
                        <TableCell className="font-medium">
                          #{invoice.invoiceNumber}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          #{invoice.order?.orderNumber || '-'}
                        </TableCell>
                        <TableCell>
                          {invoice.client?.name || '-'}
                        </TableCell>
                        <TableCell>
                          {invoice.accessKey ? (
                            <span className="font-mono text-xs">
                              {invoice.accessKey.substring(0, 20)}...
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-xs">No generada</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge className={statusInfo.color}>
                            {statusInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(invoice.issueDate)}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {invoice.sriAuthDate ? formatDate(invoice.sriAuthDate) : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7"
                              onClick={() => handleViewDetail(invoice.id)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7"
                              onClick={() => handleDownloadXml(invoice)}
                              title="Descargar XML"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleViewDetail(invoice.id)}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  Ver Detalle
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleOpenSriUpdate(invoice)}>
                                  <Pen className="mr-2 h-4 w-4" />
                                  Actualizar Estado SRI
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => handleDownloadXml(invoice)}>
                                  <Download className="mr-2 h-4 w-4" />
                                  Descargar XML
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Invoice Detail Dialog */}
      <InvoiceDetail
        invoice={selectedInvoice}
        open={detailOpen}
        onOpenChange={setDetailOpen}
        onUpdated={fetchInvoices}
      />

      {/* Create Invoice Dialog */}
      <InvoiceCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onInvoiceCreated={fetchInvoices}
      />

      {/* SRI Status Update Dialog */}
      <SriStatusUpdateDialog
        invoice={sriUpdateInvoice}
        open={sriUpdateOpen}
        onOpenChange={setSriUpdateOpen}
        onUpdated={fetchInvoices}
      />

      {/* Invoice Config Dialog */}
      <InvoiceConfigDialog
        open={configOpen}
        onOpenChange={setConfigOpen}
      />

      {/* Certificate Upload Dialog */}
      <CertificateUploadDialog
        open={certOpen}
        onOpenChange={setCertOpen}
      />
    </div>
  );
}
