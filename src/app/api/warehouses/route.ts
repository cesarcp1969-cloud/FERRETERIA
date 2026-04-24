import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const warehouses = await db.warehouse.findMany({
      where: { active: true },
      orderBy: { name: 'asc' }, // Changed to name asc for better list organization
    });
    return NextResponse.json(warehouses);
  } catch (error) {
    console.error('[WAREHOUSES_GET]', error);
    return NextResponse.json({ 
      error: "Error al obtener bodegas", 
      details: error instanceof Error ? error.message : String(error)
    }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, description, location } = body as {
      name: string;
      description?: string;
      location?: string;
    };

    if (!name) {
      return NextResponse.json({ error: "El nombre es requerido" }, { status: 400 });
    }

    // Check if a warehouse with the same name already exists
    // Using findFirst instead of findUnique for better flexibility
    const existing = await db.warehouse.findFirst({ 
      where: { name: { equals: name, mode: 'insensitive' } } 
    });
    
    if (existing) {
      if (existing.active) {
        return NextResponse.json({ error: "Ya existe una bodega con este nombre" }, { status: 409 });
      }
      
      // Reactivate and update existing inactive warehouse
      const updated = await db.warehouse.update({
        where: { id: existing.id },
        data: {
          active: true,
          description: description || existing.description,
          location: location || existing.location,
        }
      });
      return NextResponse.json(updated, { status: 200 });
    }

    // Create warehouse and initialize stocks for all products in a transaction
    const warehouse = await db.$transaction(async (tx) => {
      const newWh = await tx.warehouse.create({
        data: {
          name,
          description,
          location,
          active: true,
        },
      });

      // Fetch all active products
      const products = await tx.product.findMany({
        where: { active: true },
        select: { id: true }
      });

      // Create initial stock (0) for all products in this new warehouse
      if (products.length > 0) {
        await tx.warehouseStock.createMany({
          data: products.map(p => ({
            productId: p.id,
            warehouseId: newWh.id,
            stock: 0
          }))
        });
      }

      return newWh;
    });

    return NextResponse.json(warehouse, { status: 201 });
  } catch (error) {
    console.error('[WAREHOUSES_POST]', error);
    return NextResponse.json({ 
      error: "Error interno al crear bodega", 
      details: error instanceof Error ? error.message : String(error) 
    }, { status: 500 });
  }
}
