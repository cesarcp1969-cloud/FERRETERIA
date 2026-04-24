import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  stock: number;
  minStock: number;
  unit: string;
  categoryName: string | null;
}

interface MonthlyAggResult {
  monthDate: Date;
  totalSum: number;
  subtotalSum: number;
  taxSum: number;
  orderCount: bigint | number;
}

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

    // Execute all count queries in parallel
    const [totalProducts, totalClients, pendingOrders, pendingInvoices, todayOrdersAgg, monthOrdersAgg] = await Promise.all([
      db.product.count({ where: { active: true } }),
      db.client.count({ where: { active: true } }),
      db.order.count({ where: { status: 'pending' } }),
      db.invoice.count({ where: { sriStatus: 'pending' } }),
      db.order.aggregate({
        where: { createdAt: { gte: todayStart }, status: { not: 'cancelled' } },
        _sum: { total: true },
        _count: true,
      }),
      db.order.aggregate({
        where: { createdAt: { gte: monthStart }, status: { not: 'cancelled' } },
        _sum: { total: true },
        _count: true,
      }),
    ]);

    const todaySales = todayOrdersAgg._sum.total || 0;
    const monthSales = monthOrdersAgg._sum.total || 0;
    const todayOrderCount = todayOrdersAgg._count;
    const monthOrderCount = monthOrdersAgg._count;

    // Low stock products (stock <= minStock) using raw SQL for performance
    const lowStockProducts = await db.$queryRaw<LowStockProduct[]>`
      SELECT p.id, p.name, p.sku, p.stock, p."minStock", p.unit, c.name as "categoryName"
      FROM "Product" p
      LEFT JOIN "Category" c ON p."categoryId" = c.id
      WHERE p.active = true AND p.stock <= p."minStock"
      ORDER BY p.stock ASC
      LIMIT 10
    `;

    const lowStockCountResult = await db.$queryRaw<{ count: bigint | number }[]>`
      SELECT COUNT(*) as count
      FROM "Product"
      WHERE active = true AND stock <= "minStock"
    `;
    const lowStockCount = Number(lowStockCountResult[0]?.count || 0);

    // Recent orders (last 5)
    const recentOrders = await db.order.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { name: true, documentNumber: true } },
        user: { select: { name: true } },
      },
    });

    // Monthly sales data for chart (last 6 months) using raw SQL aggregation
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    
    const monthlyDataMap = new Map<string, { total: number; subtotal: number; tax: number; orderCount: number }>();
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = monthDate.toLocaleDateString('es-EC', { month: 'short', year: '2-digit' });
      monthlyDataMap.set(monthName, { total: 0, subtotal: 0, tax: 0, orderCount: 0 });
    }

    const monthlyAggregations = await db.$queryRaw<MonthlyAggResult[]>`
      SELECT 
        DATE_TRUNC('month', "createdAt") as "monthDate",
        SUM(total) as "totalSum",
        SUM(subtotal) as "subtotalSum",
        SUM(tax) as "taxSum",
        COUNT(*) as "orderCount"
      FROM "Order"
      WHERE "createdAt" >= ${sixMonthsAgo} AND status != 'cancelled'
      GROUP BY DATE_TRUNC('month', "createdAt")
    `;

    for (const agg of monthlyAggregations) {
      const date = new Date(agg.monthDate);
      const monthName = date.toLocaleDateString('es-EC', { month: 'short', year: '2-digit' });
      const data = monthlyDataMap.get(monthName);
      if (data) {
        data.total += Number(agg.totalSum) || 0;
        data.subtotal += Number(agg.subtotalSum) || 0;
        data.tax += Number(agg.taxSum) || 0;
        data.orderCount += Number(agg.orderCount) || 0;
      }
    }

    const monthlyData = Array.from(monthlyDataMap.entries()).map(([month, data]) => ({
      month,
      total: Math.round(data.total * 100) / 100,
      subtotal: Math.round(data.subtotal * 100) / 100,
      tax: Math.round(data.tax * 100) / 100,
      orderCount: data.orderCount,
    }));

    return NextResponse.json({
      totalProducts,
      lowStockCount,
      totalClients,
      todaySales: Math.round(todaySales * 100) / 100,
      monthSales: Math.round(monthSales * 100) / 100,
      todayOrderCount,
      monthOrderCount,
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
