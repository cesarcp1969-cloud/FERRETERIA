import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const configs = await db.systemConfig.findMany();
    const configMap: Record<string, string> = {};
    for (const cfg of configs) {
      configMap[cfg.key] = cfg.value;
    }
    return NextResponse.json(configMap);
  } catch (error) {
    console.error('Error getting configs:', error);
    return NextResponse.json({ error: 'Error al obtener configuración' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { key, value, description } = body;

    if (!key || value === undefined) {
      return NextResponse.json({ error: 'key y value son requeridos' }, { status: 400 });
    }

    const config = await db.systemConfig.upsert({
      where: { key },
      update: { value, description: description || undefined },
      create: { key, value, description: description || null },
    });

    return NextResponse.json(config);
  } catch (error) {
    console.error('Error updating config:', error);
    return NextResponse.json({ error: 'Error al actualizar configuración' }, { status: 500 });
  }
}