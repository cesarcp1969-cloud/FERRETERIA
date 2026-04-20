# Task 4: Frontend Clients & Suppliers Module

## Agent: frontend-module-developer

## Summary
Built the complete Clients and Suppliers module views for the Ferretería ERP system.

## Files Created
1. `/src/lib/helpers.ts` - Shared utility functions (formatCurrency, formatDate, formatDocument, document validators, label helpers)
2. `/src/components/modules/clients/client-form.tsx` - Client create/edit dialog form with validation
3. `/src/components/modules/clients/clients-view.tsx` - Client management view with search, table, mobile cards, CRUD actions
4. `/src/components/modules/suppliers/supplier-form.tsx` - Supplier create/edit dialog form (defaults jurídica/RUC, no taxRate)
5. `/src/components/modules/suppliers/suppliers-view.tsx` - Supplier management view with same patterns

## Files Modified
1. `/src/app/page.tsx` - Updated moduleComponents map to use ClientsView and SuppliersView instead of ModulePlaceholder

## Key Design Decisions
- Document type auto-selects based on person type (Natural→Cédula, Jurídica→RUC)
- Color-coded badges: RUC=emerald, Cédula=sky, Pasaporte=amber, Jurídica=violet, Natural=teal
- Responsive: Desktop uses data table, mobile uses card layout
- Document formatting: RUC displays as XX-XXXXXXXX-0001, Cédula as XXX-XXX-XXXX
- Supplier defaults to jurídica/RUC since most suppliers are companies
- Delete uses AlertDialog for confirmation, soft-delete on backend
- Toast notifications via sonner for all success/error feedback
