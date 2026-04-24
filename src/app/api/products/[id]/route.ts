import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/products/[id]
 * Get a single product by ID with category info.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = await db.product.findUnique({
      where: { id },
      include: { category: true },
    });

    if (!product) {
      return NextResponse.json({ error: 'Producto no encontrado' }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error getting product:', error);
    return NextResponse.json({ error: 'Error al obtener producto' }, { status: 500 });
  }
}

/**
 * PUT /api/products/[id]
 * Update a product.
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Producto no encontrado' }, { status: 404 });
    }

    // If SKU is being changed, check uniqueness
    if (body.sku && body.sku !== existing.sku) {
      const skuExists = await db.product.findUnique({ where: { sku: body.sku } });
      if (skuExists) {
        return NextResponse.json({ error: 'El SKU ya existe' }, { status: 409 });
      }
    }

    const product = await db.product.update({
      where: { id },
      data: {
        ...(body.sku && { sku: body.sku }),
        ...(body.name && { name: body.name }),
        ...(body.description !== undefined && { description: body.description }),
        ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
        ...(body.categoryId && { categoryId: body.categoryId }),
        ...(body.purchasePrice !== undefined && { purchasePrice: body.purchasePrice }),
        ...(body.salePrice !== undefined && { salePrice: body.salePrice }),
        ...(body.stock !== undefined && { stock: body.stock }),
        ...(body.minStock !== undefined && { minStock: body.minStock }),
        ...(body.unit && { unit: body.unit }),
      },
      include: { category: true },
    });

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json({ error: 'Error al actualizar producto' }, { status: 500 });
  }
}

/**
 * DELETE /api/products/[id]
 * Soft delete a product (set active = false).
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Producto no encontrado' }, { status: 404 });
    }

    const product = await db.product.update({
      where: { id },
      data: { active: false },
    });

    return NextResponse.json({ message: 'Producto desactivado', product });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json({ error: 'Error al eliminar producto' }, { status: 500 });
  }
}
