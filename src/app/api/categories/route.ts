import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/categories
 * List all categories.
 */
export async function GET() {
  try {
    const categories = await db.category.findMany({
      where: { active: true },
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: { where: { active: true } } } } },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error('Error listing categories:', error);
    return NextResponse.json({ error: 'Error al obtener categorías' }, { status: 500 });
  }
}

/**
 * POST /api/categories
 * Create a new category.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, description } = body;

    if (!name) {
      return NextResponse.json({ error: 'El nombre es requerido' }, { status: 400 });
    }

    const existing = await db.category.findUnique({ where: { name } });
    if (existing) {
      return NextResponse.json({ error: 'La categoría ya existe' }, { status: 409 });
    }

    const category = await db.category.create({
      data: {
        name,
        description: description || null,
        imageUrl: body.imageUrl || null,
      },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json({ error: 'Error al crear categoría' }, { status: 500 });
  }
}
