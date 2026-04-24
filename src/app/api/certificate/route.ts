import { NextResponse } from 'next/server';
import { writeFile, unlink } from 'fs/promises';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { db } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const certificate = formData.get('certificate') as File | null;

    if (!certificate) {
      return NextResponse.json({ error: 'No se recibió ningún archivo' }, { status: 400 });
    }

    const uploadDir = join(process.cwd(), 'certificates');
    if (!existsSync(uploadDir)) {
      mkdirSync(uploadDir, { recursive: true });
    }

    const fileName = `${Date.now()}-${certificate.name}`;
    const filePath = join(uploadDir, fileName);

    const buffer = Buffer.from(await certificate.arrayBuffer());
    await writeFile(filePath, buffer);

    await db.systemConfig.upsert({
      where: { key: 'sri_certificate_path' },
      update: { value: fileName },
      create: { key: 'sri_certificate_path', value: fileName, description: 'Archivo del certificado digital' },
    });

    await db.systemConfig.upsert({
      where: { key: 'sri_certificate_expiration' },
      update: { value: '' },
      create: { key: 'sri_certificate_expiration', value: '', description: 'Fecha de expiración del certificado' },
    });

    return NextResponse.json({
      message: 'Certificado digital guardado correctamente',
      fileName,
    });
  } catch (error) {
    console.error('Error uploading certificate:', error);
    return NextResponse.json({ error: 'Error al subir el certificado' }, { status: 500 });
  }
}