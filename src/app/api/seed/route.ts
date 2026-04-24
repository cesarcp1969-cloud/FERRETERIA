import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { hashPassword } from '@/lib/hash';
import { Product } from '@prisma/client';

/**
 * POST /api/seed
 * Seeds the database with initial demo data for the Ferretería ERP.
 * Creates users, categories, products, clients, suppliers, and system config.
 */
export async function POST() {
  try {
    // --- Users ---
    const adminHash = await hashPassword('admin123');
    const vendedorHash = await hashPassword('vendedor123');

    await db.user.upsert({
      where: { email: 'admin@ferreteria.com' },
      update: {},
      create: {
        email: 'admin@ferreteria.com',
        password: adminHash,
        name: 'Administrador',
        role: 'admin',
        active: true,
      },
    });

    await db.user.upsert({
      where: { email: 'vendedor@ferreteria.com' },
      update: {},
      create: {
        email: 'vendedor@ferreteria.com',
        password: vendedorHash,
        name: 'Carlos Vendedor',
        role: 'vendedor',
        active: true,
      },
    });

    // --- Categories ---
    const categoryData = [
      { name: 'Herramientas', description: 'Herramientas manuales y eléctricas' },
      { name: 'Electricidad', description: 'Materiales eléctricos y cables' },
      { name: 'Plomería', description: 'Tuberías, accesorios y artículos de plomería' },
      { name: 'Construcción', description: 'Cemento, arena, bloques y materiales de construcción' },
      { name: 'Pintura', description: 'Pinturas, barnices y accesorios de pintura' },
      { name: 'Fijaciones', description: 'Tornillos, clavos, pernos y anclajes' },
    ];

    const categoryMap: Record<string, string> = {};
    for (const cat of categoryData) {
      const category = await db.category.upsert({
        where: { name: cat.name },
        update: {},
        create: cat,
      });
      categoryMap[cat.name] = category.id;
    }

    // --- Products ---
    const productData = [
      // Herramientas
      { sku: 'HER-001', name: 'Martillo de uña 16oz', categoryId: categoryMap['Herramientas'], purchasePrice: 4.50, salePrice: 8.90, stock: 45, minStock: 10, unit: 'unidad' },
      { sku: 'HER-002', name: 'Destornillador plano 6mm', categoryId: categoryMap['Herramientas'], purchasePrice: 1.80, salePrice: 3.50, stock: 60, minStock: 15, unit: 'unidad' },
      { sku: 'HER-003', name: 'Llave ajustable 10"', categoryId: categoryMap['Herramientas'], purchasePrice: 6.00, salePrice: 12.50, stock: 25, minStock: 5, unit: 'unidad' },
      // Electricidad
      { sku: 'ELE-001', name: 'Cable THW 12 AWG (metro)', categoryId: categoryMap['Electricidad'], purchasePrice: 0.45, salePrice: 0.95, stock: 500, minStock: 100, unit: 'metro' },
      { sku: 'ELE-002', name: 'Interruptor simple', categoryId: categoryMap['Electricidad'], purchasePrice: 0.80, salePrice: 1.75, stock: 80, minStock: 20, unit: 'unidad' },
      { sku: 'ELE-003', name: 'Tomacorriente doble', categoryId: categoryMap['Electricidad'], purchasePrice: 1.10, salePrice: 2.40, stock: 65, minStock: 15, unit: 'unidad' },
      // Plomería
      { sku: 'PLO-001', name: 'Tubo PVC 1/2" (metro)', categoryId: categoryMap['Plomería'], purchasePrice: 0.60, salePrice: 1.30, stock: 200, minStock: 50, unit: 'metro' },
      { sku: 'PLO-002', name: 'Codo PVC 1/2" 90°', categoryId: categoryMap['Plomería'], purchasePrice: 0.15, salePrice: 0.35, stock: 150, minStock: 30, unit: 'unidad' },
      // Construcción
      { sku: 'CON-001', name: 'Cemento Portland 50kg', categoryId: categoryMap['Construcción'], purchasePrice: 5.20, salePrice: 8.50, stock: 30, minStock: 10, unit: 'saco' },
      { sku: 'CON-002', name: 'Bloque 15x20x40cm', categoryId: categoryMap['Construcción'], purchasePrice: 0.35, salePrice: 0.65, stock: 3, minStock: 100, unit: 'unidad' },
      // Pintura
      { sku: 'PIN-001', name: 'Pintura látex blanca 1 galón', categoryId: categoryMap['Pintura'], purchasePrice: 7.50, salePrice: 14.90, stock: 20, minStock: 5, unit: 'galón' },
      { sku: 'PIN-002', name: 'Rodillo para pintar 9"', categoryId: categoryMap['Pintura'], purchasePrice: 2.00, salePrice: 4.50, stock: 35, minStock: 8, unit: 'unidad' },
      // Fijaciones
      { sku: 'FIJ-001', name: 'Tornillo madera 2" x100', categoryId: categoryMap['Fijaciones'], purchasePrice: 1.50, salePrice: 3.20, stock: 50, minStock: 10, unit: 'bolsa' },
      { sku: 'FIJ-002', name: 'Clavo concreto 2" x500g', categoryId: categoryMap['Fijaciones'], purchasePrice: 1.80, salePrice: 3.80, stock: 2, minStock: 8, unit: 'bolsa' },
      { sku: 'FIJ-003', name: 'Tarugo plástico 6mm x50', categoryId: categoryMap['Fijaciones'], purchasePrice: 0.90, salePrice: 2.00, stock: 40, minStock: 10, unit: 'bolsa' },
    ];

    const products: Product[] = [];
    for (const prod of productData) {
      const product = await db.product.upsert({
        where: { sku: prod.sku },
        update: {},
        create: prod as any, // Cast to any here to simplify, or define full type
      });
      products.push(product);
    }

    // --- Clients ---
    const clientData = [
      {
        type: 'juridica',
        documentType: 'ruc',
        documentNumber: '1791234567001',
        name: 'Constructora ABC S.A.',
        tradeName: 'Constructora ABC',
        email: 'ventas@constructoraabc.com',
        phone: '04-2345678',
        address: 'Av. 9 de Octubre 1234, Guayaquil',
        city: 'Guayaquil',
        taxRate: 12,
      },
      {
        type: 'natural',
        documentType: 'cedula',
        documentNumber: '1712345678',
        name: 'Juan Pérez García',
        email: 'juan.perez@email.com',
        phone: '0987654321',
        address: 'Calle Bolívar 567, Quito',
        city: 'Quito',
        taxRate: 12,
      },
      {
        type: 'juridica',
        documentType: 'ruc',
        documentNumber: '1309876543001',
        name: 'Eléctrica del Sur Cía. Ltda.',
        tradeName: 'Eléctrica del Sur',
        email: 'contacto@electricadelsur.com',
        phone: '07-3456789',
        address: 'Av. Remigio Tamariz 890, Cuenca',
        city: 'Cuenca',
        taxRate: 12,
      },
    ];

    for (const cli of clientData) {
      await db.client.upsert({
        where: { documentNumber: cli.documentNumber },
        update: {},
        create: cli,
      });
    }

    // --- Warehouses ---
    const mainWarehouse = await db.warehouse.upsert({
      where: { name: 'Bodega Central' },
      update: {},
      create: {
        name: 'Bodega Central',
        description: 'Bodega principal de la ferretería',
        location: 'Matriz',
      },
    });

    // --- Suppliers ---
    const supplierData = [
      {
        type: 'juridica',
        documentType: 'ruc',
        documentNumber: '1798765432001',
        name: 'Distribuidora Nacional de Herramientas S.A.',
        tradeName: 'Distribuidora Nac. Herramientas',
        email: 'pedidos@distrnaherramientas.com',
        phone: '04-5678901',
        address: 'Km 12.5 Vía a Daule, Guayaquil',
        city: 'Guayaquil',
      },
      {
        type: 'juridica',
        documentType: 'ruc',
        documentNumber: '1701234567001',
        name: 'Industrias Eléctricas del Ecuador C.A.',
        tradeName: 'Indelec',
        email: 'ventas@indelec.com.ec',
        phone: '02-3456789',
        address: 'Av. Eloy Alfaro 2345, Quito',
        city: 'Quito',
      },
    ];

    for (const sup of supplierData) {
      await db.supplier.upsert({
        where: { documentNumber: sup.documentNumber },
        update: {},
        create: sup,
      });
    }

    // --- System Config ---
    const configData = [
      { key: 'company_name', value: 'Ferretería El Clavo S.A.', description: 'Razón social de la empresa' },
      { key: 'company_trade_name', value: 'Ferretería El Clavo', description: 'Nombre comercial' },
      { key: 'company_ruc', value: '1790123456001', description: 'RUC de la empresa' },
      { key: 'company_address', value: 'Av. 10 de Agosto N45-67, Quito', description: 'Dirección del establecimiento' },
      { key: 'company_phone', value: '02-2456789', description: 'Teléfono de la empresa' },
      { key: 'company_email', value: 'facturacion@ferreteriaelclavo.com', description: 'Email para facturación' },
      { key: 'sri_environment', value: 'pruebas', description: 'Ambiente SRI: pruebas o producción' },
      { key: 'sri_emission_type', value: 'normal', description: 'Tipo de emisión: normal o contingencia' },
      { key: 'sri_establishment', value: '001', description: 'Código del establecimiento SRI' },
      { key: 'sri_emission_point', value: '001', description: 'Punto de emisión SRI' },
      { key: 'sri_sequential', value: '1', description: 'Secuencial actual de facturación' },
      { key: 'sri_certificate_path', value: '', description: 'Ruta del certificado digital' },
      { key: 'sri_certificate_password', value: '', description: 'Contraseña del certificado digital' },
      { key: 'currency', value: 'USD', description: 'Moneda del sistema' },
      { key: 'tax_rate', value: '12', description: 'Porcentaje de IVA por defecto' },
    ];

    for (const cfg of configData) {
      await db.systemConfig.upsert({
        where: { key: cfg.key },
        update: { value: cfg.value },
        create: cfg,
      });
    }

    // --- Initialize Warehouse Stocks ---
    for (const prod of products) {
      await db.warehouseStock.upsert({
        where: {
          productId_warehouseId: {
            productId: prod.id,
            warehouseId: mainWarehouse.id,
          },
        },
        update: { stock: prod.stock },
        create: {
          productId: prod.id,
          warehouseId: mainWarehouse.id,
          stock: prod.stock,
        },
      });
    }

    return NextResponse.json({
      message: 'Base de datos inicializada correctamente',
      counts: {
        users: 2,
        categories: Object.keys(categoryMap).length,
        products: products.length,
        clients: clientData.length,
        suppliers: supplierData.length,
        configs: configData.length,
      },
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json(
      { error: 'Error al inicializar la base de datos', details: String(error) },
      { status: 500 }
    );
  }
}
