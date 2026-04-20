import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * PUT /api/categories/[id]
 * Update a category.
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Categoría no encontrada' }, { status: 404 });
    }

    // Check name uniqueness if changing
    if (body.name && body.name !== existing.name) {
      const nameExists = await db.category.findUnique({ where: { name: body.name } });
      if (nameExists) {
        return NextResponse.json({ error: 'El nombre de categoría ya existe' }, { status: 409 });
      }
    }

    const category = await db.category.update({
      where: { id },
      data: {
        ...(body.name && { name: body.name }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
      },
    });

    return NextResponse.json(category);
  } catch (error) {
    console.error('Error updating category:', error);
    return NextResponse.json({ error: 'Error al actualizar categoría' }, { status: 500 });
  }
}

/**
 * DELETE /api/categories/[id]
 * Soft delete a category (set active = false).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Categoría no encontrada' }, { status: 404 });
    }

    await db.category.update({
      where: { id },
      data: { active: false },
    });

    return NextResponse.json({ message: 'Categoría desactivada' });
  } catch (error) {
    console.error('Error deleting category:', error);
    return NextResponse.json({ error: 'Error al eliminar categoría' }, { status: 500 });
  }
}
