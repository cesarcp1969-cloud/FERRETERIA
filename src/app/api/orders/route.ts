import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/orders
 * List orders with client and user info.
 * Query params: status, dateFrom, dateTo, search
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || '';
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const search = searchParams.get('search') || '';

    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    if (dateFrom || dateTo) {
      const createdAt: Record<string, Date> = {};
      if (dateFrom) createdAt.gte = new Date(dateFrom);
      if (dateTo) createdAt.lte = new Date(dateTo + 'T23:59:59.999');
      where.createdAt = createdAt;
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { client: { name: { contains: search } } },
      ];
    }

    const orders = await db.order.findMany({
      where,
      include: {
        client: { select: { id: true, name: true, documentNumber: true } },
        user: { select: { id: true, name: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error listing orders:', error);
    return NextResponse.json({ error: 'Error al obtener pedidos' }, { status: 500 });
  }
}

/**
 * POST /api/orders
 * Create an order with items. CRITICAL: deducts stock atomically.
 * Body: { clientId, userId, items: [{ productId, quantity, discount? }], notes? }
 *
 * For each item:
 * 1. Validate stock >= quantity
 * 2. Calculate subtotal, tax, total per item using client's taxRate
 * 3. Deduct stock from each product
 * 4. Create StockMovement entries (type: "exit")
 *
 * Uses Prisma $transaction for atomicity.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { clientId, userId, items, notes } = body;

    if (!clientId || !userId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Campos requeridos: clientId, userId, items (array no vacío)' },
        { status: 400 }
      );
    }

    // Validate each item has required fields
    for (const item of items) {
      if (!item.productId || !item.quantity || item.quantity <= 0) {
        return NextResponse.json(
          { error: 'Cada item debe tener productId y quantity (> 0)' },
          { status: 400 }
        );
      }
    }

    // Get client for tax rate
    const client = await db.client.findUnique({ where: { id: clientId } });
    if (!client) {
      return NextResponse.json({ error: 'Cliente no encontrado' }, { status: 404 });
    }

    // Verify user exists
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'Usuario no encontrado' }, { status: 404 });
    }

    // Validate all products exist and have sufficient stock BEFORE transaction
    const productIds = items.map((item: { productId: string }) => item.productId);
    const products = await db.product.findMany({
      where: { id: { in: productIds }, active: true },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        return NextResponse.json(
          { error: `Producto con ID ${item.productId} no encontrado o inactivo` },
          { status: 400 }
        );
      }
      if (product.stock < item.quantity) {
        return NextResponse.json(
          { error: `Stock insuficiente para "${product.name}". Stock actual: ${product.stock}, solicitado: ${item.quantity}` },
          { status: 400 }
        );
      }
    }

    // Generate order number
    const lastOrder = await db.order.findFirst({
      orderBy: { orderNumber: 'desc' },
      select: { orderNumber: true },
    });

    let sequential = 1;
    if (lastOrder && lastOrder.orderNumber) {
      const parts = lastOrder.orderNumber.split('-');
      sequential = parseInt(parts[parts.length - 1], 10) + 1;
    }
    const orderNumber = `PED-${String(sequential).padStart(8, '0')}`;

    // Execute everything in a transaction
    const order = await db.$transaction(async (tx) => {
      // Prepare order items data
      let orderSubtotal = 0;
      let orderTax = 0;
      let orderTotal = 0;

      const orderItemsData = [];

      for (const item of items) {
        const product = productMap.get(item.productId)!;
        const discount = item.discount || 0;
        const unitPrice = product.salePrice;
        const subtotal = (unitPrice - discount) * item.quantity;
        const tax = subtotal * (client.taxRate / 100);
        const total = subtotal + tax;

        orderSubtotal += subtotal;
        orderTax += tax;
        orderTotal += total;

        orderItemsData.push({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice,
          discount,
          subtotal: Math.round(subtotal * 100) / 100,
          tax: Math.round(tax * 100) / 100,
          total: Math.round(total * 100) / 100,
        });

        // Deduct stock
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });

        // Create stock movement
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: 'exit',
            quantity: -item.quantity,
            reason: `Venta - Pedido ${orderNumber}`,
            reference: orderNumber,
            userId,
          },
        });
      }

      // Create the order
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          clientId,
          userId,
          status: 'pending',
          subtotal: Math.round(orderSubtotal * 100) / 100,
          tax: Math.round(orderTax * 100) / 100,
          total: Math.round(orderTotal * 100) / 100,
          notes: notes || null,
          items: {
            create: orderItemsData,
          },
        },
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

      return newOrder;
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: 'Error al crear pedido' }, { status: 500 });
  }
}
