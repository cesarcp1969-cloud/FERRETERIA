import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/invoices
 * List invoices with client and order info.
 * Query params: status (sriStatus)
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sriStatus = searchParams.get('status') || '';

    const where: Record<string, unknown> = {};

    if (sriStatus) {
      where.sriStatus = sriStatus;
    }

    const invoices = await db.invoice.findMany({
      where,
      include: {
        client: { select: { id: true, name: true, documentNumber: true, documentType: true } },
        order: {
          select: {
            id: true,
            orderNumber: true,
            total: true,
            items: {
              include: {
                product: { select: { name: true, sku: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(invoices);
  } catch (error) {
    console.error('Error listing invoices:', error);
    return NextResponse.json({ error: 'Error al obtener facturas' }, { status: 500 });
  }
}

/**
 * Generates a clave de acceso following SRI Ecuador format (49 digits).
 * Format: DDMMYYYY + TIPOCOMPROBANTE + RUC + AMBIENTE + ESTABLECIMIENTO + PUNTOEMISION + SECUENCIAL + CODIGORANDOM + DIGITOVERIFICADOR
 *
 * NOTE: In production, a PAC (Proveedor de Autorización de Comprobantes) must generate
 * and validate this key. This is a simplified demo implementation.
 */
function generateAccessKey(
  date: Date,
  ruc: string,
  environment: string,
  establishment: string,
  emissionPoint: string,
  sequential: string,
  codDoc: string = '01'
): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  const fecha = `${day}${month}${year}`;

  const tipoComprobante = codDoc;
  const ambienteCode = environment === '2' || environment === 'producción' || environment === 'produccion' ? '2' : '1';

  // Random 8-digit code
  const codigoRandom = String(Math.floor(Math.random() * 100000000)).padStart(8, '0');

  const partial = `${fecha}${tipoComprobante}${ruc}${ambienteCode}${establishment}${emissionPoint}${sequential}${codigoRandom}`;

  // Calculate verification digit (Module 11)
  let sum = 0;
  const weights = [2, 3, 4, 5, 6, 7];
  let weightIndex = 0;
  for (let i = partial.length - 1; i >= 0; i--) {
    sum += parseInt(partial[i], 10) * weights[weightIndex];
    weightIndex = (weightIndex + 1) % weights.length;
  }
  const mod11 = 11 - (sum % 11);
  const digitoVerificador = mod11 === 11 ? '0' : mod11 === 10 ? '1' : String(mod11);

  return partial + digitoVerificador;
}

/**
 * Generates XML content following SRI factura schema structure.
 *
 * IMPORTANT: This is a BASIC TEMPLATE for demonstration purposes only.
 * In production, you MUST use a PAC (Proveedor de Autorización de Comprobantes)
 * to sign the XML with a digital certificate (PKCS#7) and submit it to the SRI.
 * The PAC handles the complete process of signing, sending, and obtaining authorization.
 *
 * Reference: https://www.sri.gob.ec/web/guest/factura-electronica
 */
function generateInvoiceXML(
  invoiceNumber: string,
  accessKey: string,
  environment: string,
  emissionType: string,
  companyConfig: Record<string, string>,
  client: {
    documentType: string;
    documentNumber: string;
    name: string;
    tradeName: string | null;
    email: string | null;
    address: string | null;
    taxRate: number;
  },
  order: {
    orderNumber: string;
    subtotal: number;
    tax: number;
    total: number;
    items: Array<{
      product: { name: string; sku: string };
      quantity: number;
      unitPrice: number;
      discount: number;
      subtotal: number;
      tax: number;
      total: number;
    }>;
  }
): string {
  const ambienteCode = environment === '2' || environment === 'producción' || environment === 'produccion' ? '2' : '1';
  const tipoEmision = emissionType === '2' || emissionType === 'contingencia' ? '2' : '1';
  const tipoIdentificacionComprador = client.documentType === 'ruc' ? '04' : client.documentType === 'cedula' ? '05' : '06';

  const itemsXml = order.items.map((item, index) => {
    const precioUnitario = item.unitPrice.toFixed(2);
    const cantidad = item.quantity;
    const descuento = item.discount.toFixed(2);
    const precioTotalSinImpuesto = item.subtotal.toFixed(2);
    const iva = item.tax.toFixed(2);

    return `
      <detalle>
        <codigoPrincipal>${item.product.sku}</codigoPrincipal>
        <codigoAuxiliar/>
        <descripcion>${escapeXml(item.product.name)}</descripcion>
        <cantidad>${cantidad}</cantidad>
        <precioUnitario>${precioUnitario}</precioUnitario>
        <descuento>${descuento}</descuento>
        <precioTotalSinImpuesto>${precioTotalSinImpuesto}</precioTotalSinImpuesto>
        <impuestos>
          <impuesto>
            <codigo>2</codigo>
            <codigoPorcentaje>0</codigoPorcentaje>
            <tarifa>${client.taxRate}</tarifa>
            <baseImponible>${precioTotalSinImpuesto}</baseImponible>
            <valor>${iva}</valor>
          </impuesto>
        </impuestos>
      </detalle>`;
  }).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<factura id="comprobante" version="1.1.0">
  <!--
    NOTA: Este XML es una plantilla básica de demostración.
    En producción, un PAC (Proveedor de Autorización de Comprobantes)
    debe firmar digitalmente este XML y enviarlo al SRI para su autorización.
    El proceso completo requiere certificado digital válido y cumplimiento
    total de la normativa SRI.
  -->
  <infoTributaria>
    <ambiente>${ambienteCode}</ambiente>
    <tipoEmision>${tipoEmision}</tipoEmision>
    <razonSocial>${escapeXml(companyConfig.company_name || '')}</razonSocial>
    <nombreComercial>${escapeXml(companyConfig.company_trade_name || '')}</nombreComercial>
    <ruc>${companyConfig.company_ruc || ''}</ruc>
    <claveAcceso>${accessKey}</claveAcceso>
    <codDoc>${companyConfig.sri_cod_doc || '01'}</codDoc>
    <estab>${companyConfig.sri_establishment || '001'}</estab>
    <ptoEmi>${companyConfig.sri_emission_point || '001'}</ptoEmi>
    <secuencial>${invoiceNumber.split('-').pop() || '000000001'}</secuencial>
    <dirMatriz>${escapeXml(companyConfig.company_address || '')}</dirMatriz>
    ${companyConfig.sri_contribuyente_especial ? `<contribuyenteEspecial>${companyConfig.sri_contribuyente_especial}</contribuyenteEspecial>` : ''}
  </infoTributaria>
  <infoFactura>
    <fechaEmision>${new Date().toISOString().split('T')[0]}</fechaEmision>
    <dirEstablecimiento>${escapeXml(companyConfig.company_address || '')}</dirEstablecimiento>
    <obligadoContabilidad>${companyConfig.sri_obligado_contabilidad || 'SI'}</obligadoContabilidad>
    <tipoIdentificacionComprador>${tipoIdentificacionComprador}</tipoIdentificacionComprador>
    <razonSocialComprador>${escapeXml(client.name)}</razonSocialComprador>
    <identificacionComprador>${client.documentNumber}</identificacionComprador>
    <direccionComprador>${escapeXml(client.address || '')}</direccionComprador>
    <totalSinImpuestos>${order.subtotal.toFixed(2)}</totalSinImpuestos>
    <totalDescuento>${order.items.reduce((sum, i) => sum + i.discount * i.quantity, 0).toFixed(2)}</totalDescuento>
    <totalConImpuestos>
      <totalImpuesto>
        <codigo>2</codigo>
        <codigoPorcentaje>0</codigoPorcentaje>
        <baseImponible>${order.subtotal.toFixed(2)}</baseImponible>
        <valor>${order.tax.toFixed(2)}</valor>
      </totalImpuesto>
    </totalConImpuestos>
    <propina>0.00</propina>
    <importeTotal>${order.total.toFixed(2)}</importeTotal>
    <moneda>DOLAR</moneda>
    <pagos>
      <pago>
        <formaPago>01</formaPago>
        <total>${order.total.toFixed(2)}</total>
      </pago>
    </pagos>
  </infoFactura>
  <detalles>${itemsXml}
  </detalles>
  <infoAdicional>
    <campoAdicional nombre="email">${client.email || ''}</campoAdicional>
    <campoAdicional nombre="pedido">${order.orderNumber}</campoAdicional>
  </infoAdicional>
</factura>`;

  return xml;
}

/** Escapes special XML characters */
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * POST /api/invoices
 * Create an invoice from an order (generate XML structure for SRI).
 * Body: { orderId, environment?, emissionType? }
 *
 * IMPORTANT: This generates a basic XML for demonstration. In production,
 * a PAC (Proveedor de Autorización de Comprobantes) must sign and submit
 * the XML to the SRI for authorization.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, environment, emissionType } = body;

    if (!orderId) {
      return NextResponse.json({ error: 'orderId es requerido' }, { status: 400 });
    }

    // Get the order with full details
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        client: true,
        items: {
          include: {
            product: { select: { name: true, sku: true } },
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Pedido no encontrado' }, { status: 404 });
    }

    // Validate order status (must be confirmed)
    if (order.status !== 'confirmed') {
      return NextResponse.json(
        { error: `El pedido debe estar en estado "confirmado" para facturar. Estado actual: "${order.status}"` },
        { status: 400 }
      );
    }

    // Check if order already has an invoice
    const existingInvoice = await db.invoice.findUnique({ where: { orderId } });
    if (existingInvoice) {
      return NextResponse.json(
        { error: 'Este pedido ya tiene una factura asociada', invoiceId: existingInvoice.id },
        { status: 409 }
      );
    }

    // Get system config for company info
    const configs = await db.systemConfig.findMany();
    const configMap: Record<string, string> = {};
    for (const cfg of configs) {
      configMap[cfg.key] = cfg.value;
    }

    const env = environment || configMap.sri_environment || 'pruebas';
    const emType = emissionType || configMap.sri_emission_type || 'normal';
    const establishment = configMap.sri_establishment || '001';
    const emissionPoint = configMap.sri_emission_point || '001';

    // Generate sequential invoice number
    const lastInvoice = await db.invoice.findFirst({
      orderBy: { invoiceNumber: 'desc' },
      select: { invoiceNumber: true },
    });

    let sequential = 1;
    if (lastInvoice && lastInvoice.invoiceNumber) {
      const parts = lastInvoice.invoiceNumber.split('-');
      sequential = parseInt(parts[parts.length - 1], 10) + 1;
    }
    const invoiceNumber = `${establishment}-${emissionPoint}-${String(sequential).padStart(9, '0')}`;

    // Update SRI sequential in config
    await db.systemConfig.upsert({
      where: { key: 'sri_sequential' },
      update: { value: String(sequential + 1) },
      create: { key: 'sri_sequential', value: String(sequential + 1) },
    });

    // Generate access key
    const codDoc = configMap.sri_cod_doc || '01';
    const accessKey = generateAccessKey(
      new Date(),
      configMap.company_ruc || '1790123456001',
      env,
      establishment,
      emissionPoint,
      String(sequential).padStart(9, '0'),
      codDoc
    );

    // Generate XML
    const xmlContent = generateInvoiceXML(
      invoiceNumber,
      accessKey,
      env,
      emType,
      configMap,
      order.client,
      {
        orderNumber: order.orderNumber,
        subtotal: order.subtotal,
        tax: order.tax,
        total: order.total,
        items: order.items.map((item) => ({
          product: item.product,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount,
          subtotal: item.subtotal,
          tax: item.tax,
          total: item.total,
        })),
      }
    );

    // Create invoice and update order status in a transaction
    const invoice = await db.$transaction(async (tx) => {
      const newInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          orderId,
          clientId: order.clientId,
          accessKey,
          environment: env,
          emissionType: emType,
          xmlContent,
          sriStatus: 'pending',
        },
        include: {
          client: true,
          order: {
            include: {
              items: {
                include: {
                  product: { select: { name: true, sku: true } },
                },
              },
            },
          },
        },
      });

      // Update order status to invoiced
      await tx.order.update({
        where: { id: orderId },
        data: { status: 'invoiced' },
      });

      return newInvoice;
    });

    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    console.error('Error creating invoice:', error);
    return NextResponse.json({ error: 'Error al crear factura' }, { status: 500 });
  }
}
