'use client';

import { useState, useEffect } from 'react';
import type { Supplier } from '@/lib/types';
import { validateDocument } from '@/lib/helpers';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface SupplierFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplier?: Supplier | null;
  onSuccess: () => void;
}

interface FormData {
  type: 'natural' | 'juridica';
  documentType: 'cedula' | 'ruc' | 'pasaporte';
  documentNumber: string;
  name: string;
  tradeName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}

const defaultFormData: FormData = {
  type: 'juridica',
  documentType: 'ruc',
  documentNumber: '',
  name: '',
  tradeName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
};

export function SupplierForm({ open, onOpenChange, supplier, onSuccess }: SupplierFormProps) {
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const isEditing = !!supplier;

  useEffect(() => {
    if (supplier) {
      setFormData({
        type: supplier.type,
        documentType: supplier.documentType,
        documentNumber: supplier.documentNumber,
        name: supplier.name,
        tradeName: supplier.tradeName || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        address: supplier.address || '',
        city: supplier.city || '',
      });
    } else {
      setFormData(defaultFormData);
    }
    setErrors({});
  }, [supplier, open]);

  // Auto-select document type based on person type
  useEffect(() => {
    if (!isEditing || !supplier) {
      if (formData.type === 'natural') {
        setFormData((prev) => ({ ...prev, documentType: 'cedula' }));
      } else if (formData.type === 'juridica') {
        setFormData((prev) => ({ ...prev, documentType: 'ruc' }));
      }
    }
  }, [formData.type, isEditing, supplier]);

  const updateField = (field: keyof FormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormData, string>> = {};

    const docValidation = validateDocument(formData.documentType, formData.documentNumber);
    if (!docValidation.valid) {
      newErrors.documentNumber = docValidation.message;
    }

    if (!formData.name.trim()) {
      newErrors.name = 'El nombre es requerido';
    }

    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Formato de correo no válido';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const payload = {
        type: formData.type,
        documentType: formData.documentType,
        documentNumber: formData.documentNumber,
        name: formData.name.trim(),
        tradeName: formData.tradeName.trim() || null,
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        address: formData.address.trim() || null,
        city: formData.city.trim() || null,
      };

      const url = isEditing ? `/api/suppliers/${supplier.id}` : '/api/suppliers';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || `Error al ${isEditing ? 'actualizar' : 'crear'} proveedor`);
        return;
      }

      toast.success(isEditing ? 'Proveedor actualizado exitosamente' : 'Proveedor creado exitosamente');
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error('Error de conexión al servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Editar Proveedor' : 'Nuevo Proveedor'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Modifica los datos del proveedor'
              : 'Ingresa los datos del nuevo proveedor'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Selection */}
          <div className="space-y-2">
            <Label>Tipo de Persona</Label>
            <RadioGroup
              value={formData.type}
              onValueChange={(value) => updateField('type', value)}
              className="flex gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="natural" id="supplier-type-natural" />
                <Label htmlFor="supplier-type-natural" className="font-normal cursor-pointer">
                  Natural
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="juridica" id="supplier-type-juridica" />
                <Label htmlFor="supplier-type-juridica" className="font-normal cursor-pointer">
                  Jurídica
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Document Type & Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="supplier-documentType">Tipo de Documento</Label>
              <Select
                value={formData.documentType}
                onValueChange={(value) => {
                  updateField('documentType', value);
                  updateField('documentNumber', '');
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cedula">Cédula</SelectItem>
                  <SelectItem value="ruc">RUC</SelectItem>
                  <SelectItem value="pasaporte">Pasaporte</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="supplier-documentNumber">
                Número de Documento
                {formData.documentType === 'cedula' && (
                  <span className="text-xs text-muted-foreground ml-1">(10 dígitos)</span>
                )}
                {formData.documentType === 'ruc' && (
                  <span className="text-xs text-muted-foreground ml-1">(13 dígitos)</span>
                )}
              </Label>
              <Input
                id="supplier-documentNumber"
                value={formData.documentNumber}
                onChange={(e) => {
                  const val = formData.documentType === 'pasaporte'
                    ? e.target.value
                    : e.target.value.replace(/\D/g, '');
                  updateField('documentNumber', val);
                }}
                maxLength={formData.documentType === 'ruc' ? 13 : formData.documentType === 'cedula' ? 10 : 20}
                placeholder={
                  formData.documentType === 'cedula'
                    ? 'XXXXXXXXXX'
                    : formData.documentType === 'ruc'
                    ? 'XXXXXXXXXXXXX'
                    : 'Nº Pasaporte'
                }
                className={errors.documentNumber ? 'border-destructive' : ''}
              />
              {errors.documentNumber && (
                <p className="text-xs text-destructive">{errors.documentNumber}</p>
              )}
            </div>
          </div>

          {/* Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="supplier-name">
                {formData.type === 'juridica' ? 'Razón Social' : 'Nombre Completo'} *
              </Label>
              <Input
                id="supplier-name"
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder={formData.type === 'juridica' ? 'Distribuidora XYZ S.A.' : 'Juan Pérez'}
                className={errors.name ? 'border-destructive' : ''}
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="supplier-tradeName">Nombre Comercial</Label>
              <Input
                id="supplier-tradeName"
                value={formData.tradeName}
                onChange={(e) => updateField('tradeName', e.target.value)}
                placeholder="Nombre comercial (opcional)"
              />
            </div>
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="supplier-email">Correo Electrónico</Label>
              <Input
                id="supplier-email"
                type="email"
                value={formData.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="contacto@proveedor.com"
                className={errors.email ? 'border-destructive' : ''}
              />
              {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="supplier-phone">Teléfono</Label>
              <Input
                id="supplier-phone"
                value={formData.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="021234567"
              />
            </div>
          </div>

          {/* Address & City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="supplier-address">Dirección</Label>
              <Input
                id="supplier-address"
                value={formData.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="Av. Industrial 456"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="supplier-city">Ciudad</Label>
              <Input
                id="supplier-city"
                value={formData.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Guayaquil"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEditing ? 'Guardar Cambios' : 'Crear Proveedor'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
