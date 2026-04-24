import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/orders/[id]
 * Get order with items, product details, and client info.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const order = await db.order.findUnique({
      where: { id },
      include: {
        client: true,
        user: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true, unit: true } },
          },
        },
        invoice: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Pedido no encontrado' }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error('Error getting order:', error);
    return NextResponse.json({ error: 'Error al obtener pedido' }, { status: 500 });
  }
}

/**
 * PUT /api/orders/[id]
 * Update order status. Valid transitions:
 * pending -> confirmed -> invoiced -> cancelled
 * If cancelled: restore stock (add back quantities, create adjustment stock movements)
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    if (!status) {
      return NextResponse.json({ error: 'El estado es requerido' }, { status: 400 });
    }

    const validStatuses = ['pending', 'confirmed', 'invoiced', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: `Estado inválido. Válidos: ${validStatuses.join(', ')}` }, { status: 400 });
    }

    const existing = await db.order.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Pedido no encontrado' }, { status: 404 });
    }

    // Validate status transitions
    const transitions: Record<string, string[]> = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['invoiced', 'cancelled'],
      invoiced: ['cancelled'],
      cancelled: [],
    };

    const allowed = transitions[existing.status] || [];
    if (!allowed.includes(status) && existing.status !== status) {
      return NextResponse.json(
        { error: `No se puede cambiar de "${existing.status}" a "${status}". Transiciones permitidas: ${allowed.join(', ') || 'ninguna'}` },
        { status: 400 }
      );
    }

    // If cancelling, restore stock atomically
    if (status === 'cancelled' && existing.status !== 'cancelled') {
      const updatedOrder = await db.$transaction(async (tx) => {
        // Restore stock for each item
        for (const item of existing.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });

          // Create adjustment stock movement
          await tx.stockMovement.create({
            data: {
              productId: item.productId,
              type: 'adjustment',
              quantity: item.quantity,
              reason: `Anulación - Pedido ${existing.orderNumber}`,
              reference: existing.orderNumber,
              userId: existing.userId,
            },
          });
        }

        return tx.order.update({
          where: { id },
          data: { status: 'cancelled' },
          include: {
            client: true,
            user: { select: { id: true, name: true } },
            items: {
              include: {
                product: { select: { id: true, name: true, sku: true } },
              },
            },
          },
        });
      });

      return NextResponse.json(updatedOrder);
    }

    const updatedOrder = await db.order.update({
      where: { id },
      data: { status },
      include: {
        client: true,
        user: { select: { id: true, name: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
    });

    return NextResponse.json(updatedOrder);
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: 'Error al actualizar pedido' }, { status: 500 });
  }
}
