import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/invoices/[id]
 * Get invoice with full details.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const invoice = await db.invoice.findUnique({
      where: { id },
      include: {
        client: true,
        order: {
          include: {
            user: { select: { id: true, name: true } },
            items: {
              include: {
                product: { select: { name: true, sku: true, unit: true } },
              },
            },
          },
        },
      },
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Factura no encontrada' }, { status: 404 });
    }

    return NextResponse.json(invoice);
  } catch (error) {
    console.error('Error getting invoice:', error);
    return NextResponse.json({ error: 'Error al obtener factura' }, { status: 500 });
  }
}

/**
 * PUT /api/invoices/[id]
 * Update SRI status (simulate SRI response).
 * Body: { sriStatus, sriAuthNumber?, sriAuthDate?, sriMessages? }
 *
 * When authorized: set sriAuthNumber, sriAuthDate
 * When rejected: store sriMessages with rejection reasons
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { sriStatus, sriAuthNumber, sriAuthDate, sriMessages } = body;

    if (!sriStatus) {
      return NextResponse.json({ error: 'sriStatus es requerido' }, { status: 400 });
    }

    const validStatuses = ['pending', 'signed', 'sent', 'authorized', 'rejected', 'not_returned'];
    if (!validStatuses.includes(sriStatus)) {
      return NextResponse.json(
        { error: `Estado SRI inválido. Válidos: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }

    const existing = await db.invoice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Factura no encontrada' }, { status: 404 });
    }

    const updateData: Record<string, unknown> = { sriStatus };

    if (sriStatus === 'authorized') {
      updateData.sriAuthNumber = sriAuthNumber || `AUTH-${Date.now()}`;
      updateData.sriAuthDate = sriAuthDate || new Date().toISOString();
    }

    if (sriStatus === 'rejected') {
      updateData.sriMessages = sriMessages || JSON.stringify([{ code: '45', message: 'Error de validación' }]);
    }

    const invoice = await db.invoice.update({
      where: { id },
      data: updateData,
      include: {
        client: true,
        order: true,
      },
    });

    return NextResponse.json(invoice);
  } catch (error) {
    console.error('Error updating invoice:', error);
    return NextResponse.json({ error: 'Error al actualizar factura' }, { status: 500 });
  }
}
