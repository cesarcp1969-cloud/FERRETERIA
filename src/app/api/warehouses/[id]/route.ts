import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { name, description, location } = body;

    if (!name) {
      return NextResponse.json({ error: 'El nombre es requerido' }, { status: 400 });
    }

    // Check if another warehouse has this name
    const existing = await db.warehouse.findFirst({
      where: { name, id: { not: id } },
    });
    if (existing) {
      return NextResponse.json({ error: 'Ya existe otra bodega con este nombre' }, { status: 409 });
    }

    const warehouse = await db.warehouse.update({
      where: { id },
      data: {
        name,
        description,
        location,
      },
    });

    return NextResponse.json(warehouse);
  } catch (error) {
    console.error('[WAREHOUSE_PUT]', error);
    return NextResponse.json({ error: 'Error interno al actualizar bodega' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    // Soft delete: set active to false
    const warehouse = await db.warehouse.update({
      where: { id },
      data: { active: false }
    });

    return NextResponse.json(warehouse);
  } catch (error) {
    console.error('[WAREHOUSE_DELETE]', error);
    return NextResponse.json({ error: 'Error interno al eliminar bodega' }, { status: 500 });
  }
}
