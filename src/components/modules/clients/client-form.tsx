'use client';

import { useState, useEffect } from 'react';
import type { Client } from '@/lib/types';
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

interface ClientFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  client?: Client | null;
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
  taxRate: number;
}

const defaultFormData: FormData = {
  type: 'natural',
  documentType: 'cedula',
  documentNumber: '',
  name: '',
  tradeName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  taxRate: 12,
};

export function ClientForm({ open, onOpenChange, client, onSuccess }: ClientFormProps) {
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>({});
  const isEditing = !!client;

  useEffect(() => {
    if (client) {
      setFormData({
        type: client.type,
        documentType: client.documentType,
        documentNumber: client.documentNumber,
        name: client.name,
        tradeName: client.tradeName || '',
        email: client.email || '',
        phone: client.phone || '',
        address: client.address || '',
        city: client.city || '',
        taxRate: client.taxRate,
      });
    } else {
      setFormData(defaultFormData);
    }
    setErrors({});
  }, [client, open]);

  // Auto-select document type based on person type
  useEffect(() => {
    if (!isEditing || !client) {
      if (formData.type === 'natural') {
        setFormData((prev) => ({ ...prev, documentType: 'cedula' }));
      } else if (formData.type === 'juridica') {
        setFormData((prev) => ({ ...prev, documentType: 'ruc' }));
      }
    }
  }, [formData.type, isEditing, client]);

  const updateField = (field: keyof FormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field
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

    // Document validation
    const docValidation = validateDocument(formData.documentType, formData.documentNumber);
    if (!docValidation.valid) {
      newErrors.documentNumber = docValidation.message;
    }

    // Name required
    if (!formData.name.trim()) {
      newErrors.name = 'El nombre es requerido';
    }

    // Email format if provided
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Formato de correo no válido';
    }

    // Tax rate
    if (formData.taxRate < 0 || formData.taxRate > 100) {
      newErrors.taxRate = 'La tasa debe estar entre 0 y 100';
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
        taxRate: formData.taxRate,
      };

      const url = isEditing ? `/api/clients/${client.id}` : '/api/clients';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        toast.error(data.error || `Error al ${isEditing ? 'actualizar' : 'crear'} cliente`);
        return;
      }

      toast.success(isEditing ? 'Cliente actualizado exitosamente' : 'Cliente creado exitosamente');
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
          <DialogTitle>{isEditing ? 'Editar Cliente' : 'Nuevo Cliente'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Modifica los datos del cliente'
              : 'Ingresa los datos del nuevo cliente'}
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
                <RadioGroupItem value="natural" id="type-natural" />
                <Label htmlFor="type-natural" className="font-normal cursor-pointer">
                  Natural
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="juridica" id="type-juridica" />
                <Label htmlFor="type-juridica" className="font-normal cursor-pointer">
                  Jurídica
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Document Type & Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="documentType">Tipo de Documento</Label>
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
              <Label htmlFor="documentNumber">
                Número de Documento
                {formData.documentType === 'cedula' && (
                  <span className="text-xs text-muted-foreground ml-1">(10 dígitos)</span>
                )}
                {formData.documentType === 'ruc' && (
                  <span className="text-xs text-muted-foreground ml-1">(13 dígitos)</span>
                )}
              </Label>
              <Input
                id="documentNumber"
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
              <Label htmlFor="name">
                {formData.type === 'juridica' ? 'Razón Social' : 'Nombre Completo'} *
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder={formData.type === 'juridica' ? 'Empresa XYZ S.A.' : 'Juan Pérez'}
                className={errors.name ? 'border-destructive' : ''}
              />
              {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="tradeName">Nombre Comercial</Label>
              <Input
                id="tradeName"
                value={formData.tradeName}
                onChange={(e) => updateField('tradeName', e.target.value)}
                placeholder="Nombre comercial (opcional)"
              />
            </div>
          </div>

          {/* Email & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Correo Electrónico</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="correo@ejemplo.com"
                className={errors.email ? 'border-destructive' : ''}
              />
              {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="0991234567"
              />
            </div>
          </div>

          {/* Address & City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="address">Dirección</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="Av. Principal 123"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="city">Ciudad</Label>
              <Input
                id="city"
                value={formData.city}
                onChange={(e) => updateField('city', e.target.value)}
                placeholder="Quito"
              />
            </div>
          </div>

          {/* Tax Rate */}
          <div className="space-y-2">
            <Label htmlFor="taxRate">Tasa IVA (%)</Label>
            <Input
              id="taxRate"
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={formData.taxRate}
              onChange={(e) => updateField('taxRate', parseFloat(e.target.value) || 0)}
              className={`w-32 ${errors.taxRate ? 'border-destructive' : ''}`}
            />
            {errors.taxRate && <p className="text-xs text-destructive">{errors.taxRate}</p>}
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
              {isEditing ? 'Guardar Cambios' : 'Crear Cliente'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
