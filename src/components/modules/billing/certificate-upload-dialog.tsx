'use client';

import { useState, useEffect, useRef } from 'react';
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
import { Loader2, Upload, FileKey, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface CertificateUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface CertificateInfo {
  fileName: string;
  expirationDate: string | null;
  status: 'valid' | 'expired' | 'none';
}

export function CertificateUploadDialog({ open, onOpenChange }: CertificateUploadDialogProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [certificate, setCertificate] = useState<CertificateInfo>({
    fileName: '',
    expirationDate: null,
    status: 'none',
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const fetchCertificate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/config');
      if (res.ok) {
        const data = await res.json();
        if (data.sri_certificate_path) {
          setCertificate({
            fileName: data.sri_certificate_path,
            expirationDate: data.sri_certificate_expiration || null,
            status: data.sri_certificate_expiration
              ? new Date(data.sri_certificate_expiration) > new Date()
                ? 'valid'
                : 'expired'
              : 'none',
          });
        } else {
          setCertificate({ fileName: '', expirationDate: null, status: 'none' });
        }
      }
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchCertificate();
      setSelectedFile(null);
    }
  }, [open]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedExtensions = ['p12', 'pfx', 'cer', 'crt', 'pem'];
      const extension = file.name.split('.').pop()?.toLowerCase();
      if (!extension || !allowedExtensions.includes(extension)) {
        toast({
          title: 'Archivo inválido',
          description: 'Solo se permiten archivos .p12, .pfx, .cer, .crt, .pem',
          variant: 'destructive',
        });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: 'Archivo muy grande',
          description: 'El archivo no puede exceder 10MB',
          variant: 'destructive',
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        title: 'Sin archivo',
        description: 'Seleccione un archivo de certificado digital',
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('certificate', selectedFile);

      const res = await fetch('/api/certificate', {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        toast({
          title: 'Certificado subido',
          description: data.message || 'Certificado digital guardado correctamente',
        });
        onOpenChange(false);
      } else {
        const error = await res.json();
        throw new Error(error.error || 'Error al subir certificado');
      }
    } catch (err) {
      toast({
        title: 'Error',
        description: err instanceof Error ? err.message : 'No se pudo subir el certificado',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'sri_certificate_path', value: '' }),
      });
      await fetch('/api/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'sri_certificate_expiration', value: '' }),
      });
      toast({ title: 'Certificado eliminado' });
      setCertificate({ fileName: '', expirationDate: null, status: 'none' });
    } catch {
      toast({
        title: 'Error',
        description: 'No se pudo eliminar el certificado',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileKey className="h-5 w-5" />
            Certificado Digital
          </DialogTitle>
          <DialogDescription>
            Suba el archivo de certificado digital (.p12, .pfx) para firmar facturas electrónicas
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            {certificate.status !== 'none' && (
              <div className="rounded-lg border p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <FileKey className="h-5 w-5 text-blue-500" />
                  <span className="font-medium">{certificate.fileName}</span>
                </div>
                {certificate.expirationDate && (
                  <div className="flex items-center gap-2 text-sm">
                    {certificate.status === 'valid' ? (
                      <CheckCircle2 className="h-4 w-4 text-green-500" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-red-500" />
                    )}
                    <span className={certificate.status === 'valid' ? 'text-green-600' : 'text-red-600'}>
                      Vence: {new Date(certificate.expirationDate).toLocaleDateString('es-EC')}
                    </span>
                  </div>
                )}
                <Button variant="outline" size="sm" onClick={handleDelete} className="text-red-600">
                  Eliminar Certificado
                </Button>
              </div>
            )}

            {certificate.status === 'none' && (
              <div className="space-y-2">
                <Label>Archivo de Certificado</Label>
                <Input
                  ref={fileInputRef}
                  type="file"
                  accept=".p12,.pfx,.cer,.crt,.pem"
                  onChange={handleFileSelect}
                  className="cursor-pointer"
                />
                {selectedFile && (
                  <p className="text-sm text-muted-foreground">
                    Archivo seleccionado: {selectedFile.name}
                  </p>
                )}
              </div>
            )}

            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  El certificado digital es requerido para firmar electrónicamente las facturas
                  antes de enviarlas al SRI. Extensiones permitidas: .p12, .pfx, .cer, .crt, .pem
                </p>
              </div>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          {certificate.status === 'none' && (
            <Button onClick={handleUpload} disabled={uploading || !selectedFile} className="bg-emerald-600 hover:bg-emerald-700">
              {uploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
              Subir Certificado
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}