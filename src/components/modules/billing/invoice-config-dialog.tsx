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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface InvoiceConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface InvoiceConfig {
  sri_environment: string;
  sri_emission_type: string;
  company_name: string;
  company_trade_name: string;
  company_ruc: string;
  company_address: string;
  sri_establishment: string;
  sri_emission_point: string;
  sri_sequential: string;
  sri_cod_doc: string;
  sri_contribuyente_especial: string;
  sri_obligado_contabilidad: string;
  sri_certificate_password: string;
}

const defaultConfig: InvoiceConfig = {
  sri_environment: '1',
  sri_emission_type: '1',
  company_name: '',
  company_trade_name: '',
  company_ruc: '',
  company_address: '',
  sri_establishment: '001',
  sri_emission_point: '001',
  sri_sequential: '1',
  sri_cod_doc: '01',
  sri_contribuyente_especial: '',
  sri_obligado_contabilidad: 'SI',
  sri_certificate_password: '',
};

export function InvoiceConfigDialog({ open, onOpenChange }: InvoiceConfigDialogProps) {
  const { toast } = useToast();
  const [config, setConfig] = useState<InvoiceConfig>(defaultConfig);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        setConfig({
          sri_environment: data.sri_environment || '1',
          sri_emission_type: data.sri_emission_type || '1',
          company_name: data.company_name || '',
          company_trade_name: data.company_trade_name || '',
          company_ruc: data.company_ruc || '',
          company_address: data.company_address || '',
          sri_establishment: data.sri_establishment || '001',
          sri_emission_point: data.sri_emission_point || '001',
          sri_sequential: data.sri_sequential || '1',
          sri_cod_doc: data.sri_cod_doc || '01',
          sri_contribuyente_especial: data.sri_contribuyente_especial || '',
          sri_obligado_contabilidad: data.sri_obligado_contabilidad || 'SI',
          sri_certificate_password: data.sri_certificate_password || '',
        });
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) fetchConfig();
  }, [open]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const configEntries = [
        { key: 'sri_environment', value: config.sri_environment },
        { key: 'sri_emission_type', value: config.sri_emission_type },
        { key: 'company_name', value: config.company_name },
        { key: 'company_trade_name', value: config.company_trade_name },
        { key: 'company_ruc', value: config.company_ruc },
        { key: 'company_address', value: config.company_address },
        { key: 'sri_establishment', value: config.sri_establishment },
        { key: 'sri_emission_point', value: config.sri_emission_point },
        { key: 'sri_sequential', value: config.sri_sequential },
        { key: 'sri_cod_doc', value: config.sri_cod_doc },
        { key: 'sri_contribuyente_especial', value: config.sri_contribuyente_especial },
        { key: 'sri_obligado_contabilidad', value: config.sri_obligado_contabilidad },
        { key: 'sri_certificate_password', value: config.sri_certificate_password },
      ];

      for (const entry of configEntries) {
        await fetch('/api/config', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        });
      }

      toast({ title: 'Configuración guardada', description: 'La configuración de factura se ha guardado correctamente' });
      onOpenChange(false);
    } catch {
      toast({ title: 'Error', description: 'No se pudo guardar la configuración', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configuración Factura Electrónica
          </DialogTitle>
          <DialogDescription>
            Configure los datos requeridos para generar el XML de factura electrónica SRI
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Environment & Emission Type */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Ambiente</Label>
                <Select
                  value={config.sri_environment}
                  onValueChange={(v) => setConfig({ ...config, sri_environment: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 - Pruebas</SelectItem>
                    <SelectItem value="2">2 - Producción</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Tipo de Emisión</Label>
                <Select
                  value={config.sri_emission_type}
                  onValueChange={(v) => setConfig({ ...config, sri_emission_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 - Emisión Normal</SelectItem>
                    <SelectItem value="2">2 - Contingencia</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Company Info */}
            <div className="space-y-2">
              <Label>Razón Social</Label>
              <Input
                value={config.company_name}
                onChange={(e) => setConfig({ ...config, company_name: e.target.value })}
                placeholder="Nombre de la empresa"
              />
            </div>

            <div className="space-y-2">
              <Label>Nombre Comercial</Label>
              <Input
                value={config.company_trade_name}
                onChange={(e) => setConfig({ ...config, company_trade_name: e.target.value })}
                placeholder="Nombre comercial"
              />
            </div>

            <div className="space-y-2">
              <Label>RUC</Label>
              <Input
                value={config.company_ruc}
                onChange={(e) => setConfig({ ...config, company_ruc: e.target.value })}
                placeholder="Número RUC (13 dígitos)"
                maxLength={13}
              />
            </div>

            <div className="space-y-2">
              <Label>Tipo de Documento</Label>
              <Select
                value={config.sri_cod_doc}
                onValueChange={(v) => setConfig({ ...config, sri_cod_doc: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="01">01 - FACTURA</SelectItem>
                  <SelectItem value="03">03 - LIQUIDACIÓN DE COMPRA DE BIENES Y PRESTACIÓN DE SERVICIOS</SelectItem>
                  <SelectItem value="04">04 - NOTA DE CRÉDITO</SelectItem>
                  <SelectItem value="05">05 - NOTA DE DÉBITO</SelectItem>
                  <SelectItem value="06">06 - GUÍA DE REMISIÓN</SelectItem>
                  <SelectItem value="07">07 - COMPROBANTE DE RETENCIÓN</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Dirección Matriz</Label>
              <Input
                value={config.company_address}
                onChange={(e) => setConfig({ ...config, company_address: e.target.value })}
                placeholder="Dirección matriz"
              />
            </div>

            <div className="space-y-2">
              <Label>Contribuyente Especial</Label>
              <Input
                value={config.sri_contribuyente_especial}
                onChange={(e) => setConfig({ ...config, sri_contribuyente_especial: e.target.value })}
                placeholder="Número de resolución (opcional)"
              />
            </div>

            <div className="space-y-2">
              <Label>Obligado aLlevar Contabilidad</Label>
              <Select
                value={config.sri_obligado_contabilidad}
                onValueChange={(v) => setConfig({ ...config, sri_obligado_contabilidad: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="SI">SI</SelectItem>
                  <SelectItem value="NO">NO</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Establecimiento & Punto de Emisión */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Establecimiento</Label>
                <Input
                  value={config.sri_establishment}
                  onChange={(e) => setConfig({ ...config, sri_establishment: e.target.value })}
                  placeholder="001"
                  maxLength={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Punto de Emisión</Label>
                <Input
                  value={config.sri_emission_point}
                  onChange={(e) => setConfig({ ...config, sri_emission_point: e.target.value })}
                  placeholder="001"
                  maxLength={3}
                />
              </div>
            </div>

            {/* Secuencial */}
            <div className="space-y-2">
              <Label>Secuencial Actual</Label>
              <Input
                value={config.sri_sequential}
                onChange={(e) => setConfig({ ...config, sri_sequential: e.target.value })}
                placeholder="1"
                type="number"
              />
            </div>

            {/* Clave del certificado */}
            <div className="space-y-2">
              <Label>Clave del Certificado</Label>
              <Input
                value={config.sri_certificate_password}
                onChange={(e) => setConfig({ ...config, sri_certificate_password: e.target.value })}
                placeholder="Contraseña del archivo .p12"
                type="password"
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Guardar Configuración
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}