import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/dashboard
 * Returns aggregate statistics for the dashboard.
 * - Total products count, low stock products count
 * - Total clients count
 * - Today's sales total, this month's sales total
 * - Pending orders count
 * - Pending invoices count
 * - Recent orders (last 5)
 * - Low stock products list (stock <= minStock)
 * - Monthly sales data for chart (last 6 months)
 */
export async function GET() {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Total products
    const totalProducts = await db.product.count({ where: { active: true } });

    // Low stock products (stock <= minStock)
    const allProducts = await db.product.findMany({
      where: { active: true },
      select: { id: true, name: true, sku: true, stock: true, minStock: true, unit: true, category: { select: { name: true } } },
    });
    const lowStockProducts = allProducts.filter((p) => p.stock <= p.minStock);

    // Total clients
    const totalClients = await db.client.count({ where: { active: true } });

    // Today's sales
    const todayOrders = await db.order.findMany({
      where: {
        createdAt: { gte: todayStart },
        status: { not: 'cancelled' },
      },
      select: { total: true },
    });
    const todaySales = todayOrders.reduce((sum, o) => sum + o.total, 0);

    // This month's sales
    const monthOrders = await db.order.findMany({
      where: {
        createdAt: { gte: monthStart },
        status: { not: 'cancelled' },
      },
      select: { total: true },
    });
    const monthSales = monthOrders.reduce((sum, o) => sum + o.total, 0);

    // Pending orders
    const pendingOrders = await db.order.count({
      where: { status: 'pending' },
    });

    // Pending invoices (SRI status pending)
    const pendingInvoices = await db.invoice.count({
      where: { sriStatus: 'pending' },
    });

    // Recent orders (last 5)
    const recentOrders = await db.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { name: true, documentNumber: true } },
        user: { select: { name: true } },
      },
    });

    // Monthly sales data for chart (last 6 months)
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59, 999);
      const monthName = monthDate.toLocaleDateString('es-EC', { month: 'short', year: '2-digit' });

      const orders = await db.order.findMany({
        where: {
          createdAt: {
            gte: monthDate,
            lte: monthEnd,
          },
          status: { not: 'cancelled' },
        },
        select: { total: true, subtotal: true, tax: true },
      });

      const total = orders.reduce((sum, o) => sum + o.total, 0);
      const subtotal = orders.reduce((sum, o) => sum + o.subtotal, 0);
      const tax = orders.reduce((sum, o) => sum + o.tax, 0);

      monthlyData.push({
        month: monthName,
        total: Math.round(total * 100) / 100,
        subtotal: Math.round(subtotal * 100) / 100,
        tax: Math.round(tax * 100) / 100,
        orderCount: orders.length,
      });
    }

    return NextResponse.json({
      totalProducts,
      lowStockCount: lowStockProducts.length,
      totalClients,
      todaySales: Math.round(todaySales * 100) / 100,
      monthSales: Math.round(monthSales * 100) / 100,
      todayOrderCount: todayOrders.length,
      monthOrderCount: monthOrders.length,
      pendingOrders,
      pendingInvoices,
      recentOrders,
      lowStockProducts,
      monthlyData,
    });
  } catch (error) {
    console.error('Error getting dashboard stats:', error);
    return NextResponse.json({ error: 'Error al obtener estadísticas del dashboard' }, { status: 500 });
  }
}
