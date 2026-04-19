import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/clients
 * List all clients, supports search query param.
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

    const clients = await db.client.findMany({
      where,
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(clients);
  } catch (error) {
    console.error('Error listing clients:', error);
    return NextResponse.json({ error: 'Error al obtener clientes' }, { status: 500 });
  }
}

/**
 * POST /api/clients
 * Create a new client. Validates documentNumber uniqueness.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { documentNumber, name, type, documentType, tradeName, email, phone, address, city, taxRate } = body;

    if (!documentNumber || !name) {
      return NextResponse.json(
        { error: 'Campos requeridos: documentNumber, name' },
        { status: 400 }
      );
    }

    // Check unique documentNumber
    const existing = await db.client.findUnique({ where: { documentNumber } });
    if (existing) {
      return NextResponse.json(
        { error: 'Ya existe un cliente con ese número de documento' },
        { status: 409 }
      );
    }

    const client = await db.client.create({
      data: {
        type: type || 'natural',
        documentType: documentType || 'cedula',
        documentNumber,
        name,
        tradeName: tradeName || null,
        email: email || null,
        phone: phone || null,
        address: address || null,
        city: city || null,
        taxRate: taxRate !== undefined ? taxRate : 12,
      },
    });

    return NextResponse.json(client, { status: 201 });
  } catch (error) {
    console.error('Error creating client:', error);
    return NextResponse.json({ error: 'Error al crear cliente' }, { status: 500 });
  }
}
