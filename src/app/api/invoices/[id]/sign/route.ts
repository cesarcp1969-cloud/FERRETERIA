import { NextResponse } from 'next/server';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import * as forge from 'node-forge';
import { db } from '@/lib/db';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: { order: true },
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Factura no encontrada' }, { status: 404 });
    }

    if (!invoice.xmlContent) {
      return NextResponse.json({ error: 'La factura no tiene contenido XML' }, { status: 400 });
    }

    const configs = await db.systemConfig.findMany();
    const configMap: Record<string, string> = {};
    for (const cfg of configs) {
      configMap[cfg.key] = cfg.value;
    }

    const certPath = configMap.sri_certificate_path;
    if (!certPath) {
      return NextResponse.json({ error: 'No hay certificado digital configurado' }, { status: 400 });
    }

    const certFilePath = join(process.cwd(), 'certificates', certPath);
    if (!existsSync(certFilePath)) {
      return NextResponse.json({ error: 'Archivo de certificado no encontrado' }, { status: 400 });
    }

    const certPassword = configMap.sri_certificate_password || '';
    if (!certPassword) {
      return NextResponse.json({ error: 'No hay contraseña de certificado configurada' }, { status: 400 });
    }

    const xmlContent = invoice.xmlContent;

    const result = signXmlWithCertificate(xmlContent, certFilePath, certPassword);
    if (!result.success) {
      return NextResponse.json({ error: result.error || 'Error al firmar el XML' }, { status: 500 });
    }

    console.log('Updating invoice:', id, 'to status: signed');
    
    const updated = await db.invoice.update({
      where: { id },
      data: {
        xmlContent: result.signedXml,
        signature: result.signatureBase64,
        sriStatus: 'signed',
      },
    });

    console.log('Invoice updated, new status:', updated.sriStatus);

    return NextResponse.json({ message: 'Factura firmada digitalmente', signed: true, status: updated.sriStatus });
  } catch (error) {
    console.error('Error signing invoice:', error);
    return NextResponse.json({ error: 'Error al firmar la factura' }, { status: 500 });
  }
}

interface SignResult {
  success: boolean;
  signedXml?: string;
  signatureBase64?: string;
  error?: string;
}

function signXmlWithCertificate(xml: string, certPath: string, password: string): SignResult {
  try {
    const certBuffer = readFileSync(certPath);
    const p12Der = forge.util.createBuffer(certBuffer.toString('binary'));
    const p12Asn1 = forge.asn1.fromDer(p12Der);
    
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, password);
    
    let privateKey: forge.pki.rsa.PrivateKey | null = null;
    
    const keyBags = p12.getBags({ bagType: forge.pki.oids.pkcs8ShroudedKeyBag });
    const keyBag = keyBags[forge.pki.oids.pkcs8ShroudedKeyBag]?.[0];
    if (keyBag?.key) {
      privateKey = keyBag.key;
    }
    
    if (!privateKey) {
      const bags = p12.getBags({ bagType: forge.pki.oids.pkcs8KeyBag });
      const k = bags[forge.pki.oids.pkcs8KeyBag]?.[0];
      if (k?.key) {
        privateKey = k.key;
      }
    }
    
    if (!privateKey) {
      return { success: false, error: 'No se encontró clave privada en el certificado' };
    }
    
    const md = forge.md.sha256.create();
    md.update(xml, 'utf8');
    
    const signature = privateKey.sign(md);
    const signatureBase64 = forge.util.encode64(signature);
    
    const signedXml = xml.replace('</detalles>', 
      `<firmaDigital>${signatureBase64}</firmaDigital></detalles>`);
    
    return { success: true, signedXml, signatureBase64 };
  } catch (error) {
    console.error('Error in signXmlWithCertificate:', error);
    return { success: false, error: String(error) };
  }
}