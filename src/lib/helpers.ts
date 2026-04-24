// ============================================================
// FERRETERÍA ERP - Shared Helpers
// ============================================================

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatDate(date: string): string {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateTime(date: string): string {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} ${hours}:${minutes}`;
}

export function formatOrderStatus(status: string): { label: string; color: string } {
  const map: Record<string, { label: string; color: string }> = {
    pending: { label: 'Pendiente', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
    confirmed: { label: 'Confirmada', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' },
    invoiced: { label: 'Facturada', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
    cancelled: { label: 'Cancelada', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
  };
  return map[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
}

export function formatSriStatus(status: string): { label: string; color: string } {
  const map: Record<string, { label: string; color: string }> = {
    pending: { label: 'Pendiente de firma', color: 'bg-gray-100 text-gray-800 dark:bg-gray-800/30 dark:text-gray-400' },
    signed: { label: 'Firmada', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400' },
    sent: { label: 'Enviada al SRI', color: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' },
    authorized: { label: 'Autorizada', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' },
    rejected: { label: 'Rechazada', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
    not_returned: { label: 'No devuelta', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' },
  };
  return map[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
}

// --- Document & Person Type Helpers ---

export function getDocumentTypeLabel(type: string): string {
  const map: Record<string, string> = {
    cedula: 'Cédula',
    ruc: 'RUC',
    pasaporte: 'Pasaporte',
  };
  return map[type] || type;
}

export function getPersonTypeLabel(type: string): string {
  const map: Record<string, string> = {
    natural: 'Persona Natural',
    juridica: 'Persona Jurídica',
  };
  return map[type] || type;
}

export function formatDocument(type: string, number: string): string {
  if (!number) return '';
  const clean = number.replace(/[^0-9]/g, '');
  switch (type) {
    case 'cedula':
      // Format: XXX-XXX-XXXX
      if (clean.length === 10) {
        return `${clean.slice(0, 3)}-${clean.slice(3, 6)}-${clean.slice(6)}`;
      }
      break;
    case 'ruc':
      // Format: XXXXXXXXX0001
      if (clean.length === 13) {
        return `${clean.slice(0, 10)}-${clean.slice(10)}`;
      }
      break;
    default:
      break;
  }
  return number;
}

export function validateDocument(
  type: string,
  number: string
): { valid: boolean; message?: string } {
  if (!number || number.trim() === '') {
    return { valid: false, message: 'El número de documento es requerido' };
  }

  const clean = number.replace(/[^0-9]/g, '');

  switch (type) {
    case 'cedula':
      if (clean.length !== 10) {
        return { valid: false, message: 'La cédula debe tener 10 dígitos' };
      }
      // Basic Ecuadorian cedula validation (algorithm)
      const digits = clean.split('').map(Number);
      const province = digits[0] * 10 + digits[1];
      if (province < 1 || province > 24) {
        return { valid: false, message: 'Código de provincia no válido' };
      }
      const verifier = digits[9];
      let sum = 0;
      for (let i = 0; i < 9; i++) {
        let d = digits[i] * (i % 2 === 0 ? 2 : 1);
        if (d > 9) d -= 9;
        sum += d;
      }
      const check = (10 - (sum % 10)) % 10;
      if (check !== verifier) {
        return { valid: false, message: 'Cédula no válida' };
      }
      return { valid: true };

    case 'ruc':
      if (clean.length !== 13) {
        return { valid: false, message: 'El RUC debe tener 13 dígitos' };
      }
      // RUC should start with valid province code
      const rucProvince = parseInt(clean.slice(0, 2));
      if (rucProvince < 1 || rucProvince > 24) {
        return { valid: false, message: 'Código de provincia no válido' };
      }
      return { valid: true };

    case 'pasaporte':
      if (number.trim().length < 5) {
        return { valid: false, message: 'El pasaporte debe tener al menos 5 caracteres' };
      }
      return { valid: true };

    default:
      return { valid: true };
  }
}
