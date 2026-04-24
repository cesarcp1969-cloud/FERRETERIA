import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/invoices/[id]/xml
 * Return the XML content of an invoice for download/viewing.
 * Returns JSON with { xml, invoiceNumber } for frontend consumption,
 * or raw XML if Accept header is application/xml.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const invoice = await db.invoice.findUnique({
      where: { id },
      select: { xmlContent: true, invoiceNumber: true },
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Factura no encontrada' }, { status: 404 });
    }

    if (!invoice.xmlContent) {
      return NextResponse.json({ error: 'La factura no tiene contenido XML generado' }, { status: 404 });
    }

    // Check if client wants raw XML (for download) or JSON (for display)
    const accept = request.headers.get('accept') || '';
    const wantsRawXml = accept.includes('application/xml') && !accept.includes('application/json');

    if (wantsRawXml) {
      return new NextResponse(invoice.xmlContent, {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Content-Disposition': `attachment; filename="factura-${invoice.invoiceNumber}.xml"`,
        },
      });
    }

    // Default: return JSON with XML content embedded
    return NextResponse.json({
      xml: invoice.xmlContent,
      invoiceNumber: invoice.invoiceNumber,
    });
  } catch (error) {
    console.error('Error getting invoice XML:', error);
    return NextResponse.json({ error: 'Error al obtener XML de factura' }, { status: 500 });
  }
}
