import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/clients/[id]
 * Get a single client by ID.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const client = await db.client.findUnique({ where: { id } });

    if (!client) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 });
    }

    return NextResponse.json(client);
  } catch (error) {
    console.error('Error getting client:', error);
    return NextResponse.json({ error: 'Error al obtener cliente' }, { status: 500 });
  }
}

/**
 * PUT /api/clients/[id]
 * Update a client.
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await db.client.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 });
    }

    // Check documentNumber uniqueness if changing
    if (body.documentNumber && body.documentNumber !== existing.documentNumber) {
      const docExists = await db.client.findUnique({ where: { documentNumber: body.documentNumber } });
      if (docExists) {
        return NextResponse.json({ error: 'El número de documento ya existe' }, { status: 409 });
      }
    }

    const client = await db.client.update({
      where: { id },
      data: {
        ...(body.type && { type: body.type }),
        ...(body.documentType && { documentType: body.documentType }),
        ...(body.documentNumber && { documentNumber: body.documentNumber }),
        ...(body.name && { name: body.name }),
        ...(body.tradeName !== undefined && { tradeName: body.tradeName }),
        ...(body.email !== undefined && { email: body.email }),
        ...(body.phone !== undefined && { phone: body.phone }),
        ...(body.address !== undefined && { address: body.address }),
        ...(body.city !== undefined && { city: body.city }),
        ...(body.taxRate !== undefined && { taxRate: body.taxRate }),
      },
    });

    return NextResponse.json(client);
  } catch (error) {
    console.error('Error updating client:', error);
    return NextResponse.json({ error: 'Error al actualizar cliente' }, { status: 500 });
  }
}

/**
 * DELETE /api/clients/[id]
 * Soft delete a client (set active = false).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.client.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 });
    }

    await db.client.update({
      where: { id },
      data: { active: false },
    });

    return NextResponse.json({ message: 'Cliente desactivado' });
  } catch (error) {
    console.error('Error deleting client:', error);
    return NextResponse.json({ error: 'Error al eliminar cliente' }, { status: 500 });
  }
}
