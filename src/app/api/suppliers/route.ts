import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/suppliers
 * List all suppliers, supports search.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';

    const where: Record<string, unknown> = { active: true };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { documentNumber: { contains: search } },
        { email: { contains: search } },
        { tradeName: { contains: search } },
      ];
    }

    const suppliers = await db.supplier.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(suppliers);
  } catch (error) {
    console.error('Error listing suppliers:', error);
    return NextResponse.json({ error: 'Error al obtener proveedores' }, { status: 500 });
  }
}

/**
 * POST /api/suppliers
 * Create a new supplier.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { documentNumber, name, type, documentType, tradeName, email, phone, address, city } = body;

    if (!documentNumber || !name) {
      return NextResponse.json(
        { error: 'Campos requeridos: documentNumber, name' },
        { status: 400 }
      );
    }

    const existing = await db.supplier.findUnique({ where: { documentNumber } });
    if (existing) {
      return NextResponse.json(
        { error: 'Ya existe un proveedor con ese número de documento' },
        { status: 409 }
      );
    }

    const supplier = await db.supplier.create({
      data: {
        type: type || 'juridica',
        documentType: documentType || 'ruc',
        documentNumber,
        name,
        tradeName: tradeName || null,
        email: email || null,
        phone: phone || null,
        address: address || null,
        city: city || null,
      },
    });

    return NextResponse.json(supplier, { status: 201 });
  } catch (error) {
    console.error('Error creating supplier:', error);
    return NextResponse.json({ error: 'Error al crear proveedor' }, { status: 500 });
  }
}
