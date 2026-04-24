import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/stock
 * List stock movements with product info.
 * Query params: dateFrom, dateTo, type
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const type = searchParams.get('type') || '';

    const where: Record<string, unknown> = {};

    if (type) {
      where.type = type;
    }

    if (dateFrom || dateTo) {
      const createdAt: Record<string, Date> = {};
      if (dateFrom) createdAt.gte = new Date(dateFrom);
      if (dateTo) createdAt.lte = new Date(dateTo + 'T23:59:59.999');
      where.createdAt = createdAt;
    }

    const movements = await db.stockMovement.findMany({
      where,
      include: {
        product: { select: { id: true, name: true, sku: true } },
        user: { select: { id: true, name: true } },
        warehouse: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(movements);
  } catch (error) {
    console.error('Error listing stock movements:', error);
    return NextResponse.json({ error: 'Error al obtener movimientos de stock' }, { status: 500 });
  }
}

/**
 * POST /api/stock
 * Manual stock adjustment (entry/exit/adjustment).
 * Body: { productId, type, quantity, reason, userId }
 * - entry: adds quantity to stock
 * - exit: subtracts quantity from stock
 * - adjustment: adds or subtracts based on quantity sign
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, warehouseId, type, quantity, reason, userId } = body;

    if (!productId || !warehouseId || !type || quantity === undefined || !userId) {
      return NextResponse.json(
        { error: 'Campos requeridos: productId, warehouseId, type, quantity, userId' },
        { status: 400 }
      );
    }

    const validTypes = ['entry', 'exit', 'adjustment'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: `Tipo inválido. Válidos: ${validTypes.join(', ')}` },
        { status: 400 }
      );
    }

    // Verify product exists
    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ error: 'Producto no encontrado' }, { status: 404 });
    }

    // Verify warehouse exists
    const warehouse = await db.warehouse.findUnique({ where: { id: warehouseId } });
    if (!warehouse) {
      return NextResponse.json({ error: 'Bodega no encontrada' }, { status: 404 });
    }

    // Verify user exists
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    // Get current warehouse stock
    const warehouseStock = await db.warehouseStock.findUnique({
      where: {
        productId_warehouseId: { productId, warehouseId }
      }
    });

    const currentWarehouseStock = warehouseStock?.stock || 0;

    // Determine stock change and movement quantity
    let stockChange: number;
    let movementQuantity: number;

    switch (type) {
      case 'entry':
        stockChange = quantity;
        movementQuantity = quantity;
        break;
      case 'exit':
        if (currentWarehouseStock < quantity) {
          return NextResponse.json(
            { error: `Stock insuficiente en la bodega. Stock actual: ${currentWarehouseStock}, cantidad a retirar: ${quantity}` },
            { status: 400 }
          );
        }
        stockChange = -quantity;
        movementQuantity = -quantity;
        break;
      case 'adjustment':
        stockChange = quantity; // Can be positive or negative
        movementQuantity = quantity;
        break;
      default:
        return NextResponse.json({ error: 'Tipo no válido' }, { status: 400 });
    }

    // Execute in transaction
    const result = await db.$transaction(async (tx) => {
      // Update or create warehouse stock
      const updatedWarehouseStock = await tx.warehouseStock.upsert({
        where: {
          productId_warehouseId: { productId, warehouseId }
        },
        create: {
          productId,
          warehouseId,
          stock: stockChange
        },
        update: {
          stock: { increment: stockChange }
        }
      });

      // Update total product stock
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { stock: { increment: stockChange } },
        include: { category: true },
      });

      // Create stock movement
      const movement = await tx.stockMovement.create({
        data: {
          productId,
          warehouseId,
          type,
          quantity: movementQuantity,
          reason: reason || null,
          userId,
        },
        include: {
          product: { select: { name: true, sku: true } },
          user: { select: { name: true } },
          warehouse: { select: { name: true } },
        },
      });

      return { movement, updatedProduct };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error('Error creating stock movement:', error);
    return NextResponse.json({ error: 'Error al registrar movimiento de stock' }, { status: 500 });
  }
}
