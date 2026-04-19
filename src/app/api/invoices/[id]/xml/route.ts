import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/invoices/[id]/xml
 * Return the XML content of an invoice for download/viewing.
 */
export async function GET(
  _request: Request,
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
      return NextResponse.json({ error: 'La factura no tiene contenido XML' }, { status: 404 });
    }

    // Return XML with appropriate headers
    return new NextResponse(invoice.xmlContent, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Disposition': `inline; filename="factura-${invoice.invoiceNumber}.xml"`,
      },
    });
  } catch (error) {
    console.error('Error getting invoice XML:', error);
    return NextResponse.json({ error: 'Error al obtener XML de factura' }, { status: 500 });
  }
}
