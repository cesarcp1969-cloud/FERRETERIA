import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/suppliers/[id]
 * Get a single supplier by ID.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supplier = await db.supplier.findUnique({ where: { id } });

    if (!supplier) {
      return NextResponse.json({ error: 'Proveedor no encontrado' }, { status: 404 });
    }

    return NextResponse.json(supplier);
  } catch (error) {
    console.error('Error getting supplier:', error);
    return NextResponse.json({ error: 'Error al obtener proveedor' }, { status: 500 });
  }
}

/**
 * PUT /api/suppliers/[id]
 * Update a supplier.
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await db.supplier.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Proveedor no encontrado' }, { status: 404 });
    }

    // Check documentNumber uniqueness if changing
    if (body.documentNumber && body.documentNumber !== existing.documentNumber) {
      const docExists = await db.supplier.findUnique({ where: { documentNumber: body.documentNumber } });
      if (docExists) {
        return NextResponse.json({ error: 'El número de documento ya existe' }, { status: 409 });
      }
    }

    const supplier = await db.supplier.update({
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
      },
    });

    return NextResponse.json(supplier);
  } catch (error) {
    console.error('Error updating supplier:', error);
    return NextResponse.json({ error: 'Error al actualizar proveedor' }, { status: 500 });
  }
}

/**
 * DELETE /api/suppliers/[id]
 * Soft delete a supplier (set active = false).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.supplier.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Proveedor no encontrado' }, { status: 404 });
    }

    await db.supplier.update({
      where: { id },
      data: { active: false },
    });

    return NextResponse.json({ message: 'Proveedor desactivado' });
  } catch (error) {
    console.error('Error deleting supplier:', error);
    return NextResponse.json({ error: 'Error al eliminar proveedor' }, { status: 500 });
  }
}
