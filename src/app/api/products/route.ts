import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/products
 * List all products with category info.
 * Query params: search, categoryId, lowStock
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('categoryId') || '';
    const lowStock = searchParams.get('lowStock') === 'true';

    const where: Record<string, unknown> = { active: true };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { description: { contains: search } },
      ];
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    // Nota: SQLite no soporta comparación entre columnas (stock <= minStock),
    // por lo que el filtrado de stock bajo se hace en la capa de aplicación

    const products = await db.product.findMany({
      where,
      include: { category: true },
      orderBy: { name: 'asc' },
    });

    // Filtrar stock bajo en la capa de aplicación (SQLite no puede comparar columnas)
    const result = lowStock
      ? products.filter((p) => p.stock <= p.minStock)
      : products;

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error listing products:', error);
    return NextResponse.json({ error: 'Error al obtener productos' }, { status: 500 });
  }
}

/**
 * POST /api/products
 * Create a new product.
 * Required fields: sku, name, categoryId, salePrice
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sku, name, categoryId, salePrice, purchasePrice, stock, minStock, unit, description } = body;

    if (!sku || !name || !categoryId || salePrice === undefined) {
      return NextResponse.json(
        { error: 'Campos requeridos: sku, name, categoryId, salePrice' },
        { status: 400 }
      );
    }

    // Check unique SKU
    const existing = await db.product.findUnique({ where: { sku } });
    if (existing) {
      return NextResponse.json({ error: 'El SKU ya existe' }, { status: 409 });
    }

    // Validate category exists
    const category = await db.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      return NextResponse.json({ error: 'La categoría no existe' }, { status: 400 });
    }

    const product = await db.product.create({
      data: {
        sku,
        name,
        description: description || null,
        imageUrl: body.imageUrl || null,
        categoryId,
        purchasePrice: purchasePrice || 0,
        salePrice,
        stock: stock || 0,
        minStock: minStock || 5,
        unit: unit || 'unidad',
      },
      include: { category: true },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json({ error: 'Error al crear producto' }, { status: 500 });
  }
}
