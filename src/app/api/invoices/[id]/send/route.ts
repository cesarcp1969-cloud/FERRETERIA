import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    const invoice = await db.invoice.findUnique({
      where: { id },
      include: { client: true },
    });

    if (!invoice) {
      return NextResponse.json({ error: 'Factura no encontrada' }, { status: 404 });
    }

    if (!invoice.xmlContent) {
      return NextResponse.json({ error: 'La factura no tiene contenido XML' }, { status: 400 });
    }

    if (invoice.sriStatus !== 'signed') {
      console.log('Invoice status is:', invoice.sriStatus);
      return NextResponse.json({ error: `La factura debe estar firmada antes de enviar al SRI. Estado actual: "${invoice.sriStatus}"` }, { status: 400 });
    }

    const configs = await db.systemConfig.findMany();
    const configMap: Record<string, string> = {};
    for (const cfg of configs) {
      configMap[cfg.key] = cfg.value;
    }

    const environment = configMap.sri_environment || '1';
    const accessKey = invoice.accessKey || '';

    console.log('=== SRI REQUEST ===');
    console.log('Env:', environment, 'AccessKey:', accessKey);

    // Usar el servicio de consulta de autorización
    let sriResponse;
    if (environment === '2') {
      sriResponse = await queryAuthorizedProduction(accessKey);
    } else {
      sriResponse = await queryAuthorizedPruebas(accessKey);
    }

    console.log('=== SRI RESPONSE ===');
    console.log(sriResponse);

    let sriStatus = 'sent';
    let sriAuthNumber: string | null = null;
    let sriAuthDate: string | null = null;
    let sriMessages: string | null = null;

    if (sriResponse.estado === 'AUTORIZADO') {
      sriStatus = 'authorized';
      sriAuthNumber = sriResponse.numeroAutorizacion || null;
      sriAuthDate = sriResponse.fechaAutorizacion || null;
    } else if (sriResponse.estado === 'RECHAZADO') {
      sriStatus = 'rejected';
      sriMessages = sriResponse.mensajes || null;
    } else {
      sriMessages = sriResponse.mensajes || 'Estado desconocido del SRI';
    }

    await db.invoice.update({
      where: { id },
      data: {
        sriStatus,
        sriAuthNumber,
        sriAuthDate,
        sriMessages,
      },
    });

    return NextResponse.json({
      message: sriStatus === 'authorized' ? 'Factura autorizada por el SRI' : 'Factura procesada',
      estado: sriResponse.estado,
      numeroAutorizacion: sriAuthNumber,
      mensajes: sriMessages,
    });
  } catch (error) {
    console.error('Error sending to SRI:', error);
    return NextResponse.json({ error: 'Error al enviar la factura al SRI' }, { status: 500 });
  }
}

async function queryAuthorizedPruebas(accessKey: string) {
  const soapRequest = `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <ns2:autorizacionComprobante xmlns:ns2="http://ec.gob.sri.ws.autorizacion">
      <claveAcceso>${accessKey}</claveAcceso>
    </ns2:autorizacionComprobante>
  </soap:Body>
</soap:Envelope>`;

  try {
    const response = await fetch('https://celcer.sri.gob.ec/comprobantesWsWeb/autorizacionComprobante', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
      },
      body: soapRequest,
    });

    const responseText = await response.text();
    
    if (responseText.includes('AUTORIZADO') || responseText.includes('<numeroAutorizacion>')) {
      const numMatch = responseText.match(/<numeroAutorizacion>([^<]+)<\/numeroAutorizacion>/);
      const fechaMatch = responseText.match(/<fechaAutorizacion>([^<]+)<\/fechaAutorizacion>/);
      return {
        estado: 'AUTORIZADO',
        numeroAutorizacion: numMatch ? numMatch[1] : accessKey,
        fechaAutorizacion: fechaMatch ? fechaMatch[1] : new Date().toISOString(),
      };
    }

    if (responseText.includes('RECHAZADO')) {
      const msgs = responseText.match(/<mensaje>([^<]+)<\/mensaje>/g) || [];
      const msgList = msgs.map(m => m.replace(/<\/?mensaje>/g, ''));
      return {
        estado: 'RECHAZADO',
        mensajes: msgList.join(', ') || 'Rechazado',
      };
    }

    return {
      estado: 'NO PROCESADO',
      mensajes: 'Consultando...',
    };
  } catch (error) {
    return {
      estado: 'ERROR',
      mensajes: `Error: ${String(error)}`,
    };
  }
}

async function queryAuthorizedProduction(accessKey: string) {
  const soapRequest = `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <ns2:autorizacionComprobante xmlns:ns2="http://ec.gob.sri.ws.autorizacion">
      <claveAcceso>${accessKey}</claveAcceso>
    </ns2:autorizacionComprobante>
  </soap:Body>
</soap:Envelope>`;

  try {
    const response = await fetch('https://cel.sri.gob.ec/comprobantesWsWeb/autorizacionComprobante', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
      },
      body: soapRequest,
    });

    const responseText = await response.text();
    
    if (responseText.includes('AUTORIZADO') || responseText.includes('<numeroAutorizacion>')) {
      const numMatch = responseText.match(/<numeroAutorizacion>([^<]+)<\/numeroAutorizacion>/);
      const fechaMatch = responseText.match(/<fechaAutorizacion>([^<]+)<\/fechaAutorizacion>/);
      return {
        estado: 'AUTORIZADO',
        numeroAutorizacion: numMatch ? numMatch[1] : accessKey,
        fechaAutorizacion: fechaMatch ? fechaMatch[1] : new Date().toISOString(),
      };
    }

    if (responseText.includes('RECHAZADO')) {
      const msgs = responseText.match(/<mensaje>([^<]+)<\/mensaje>/g) || [];
      const msgList = msgs.map(m => m.replace(/<\/?mensaje>/g, ''));
      return {
        estado: 'RECHAZADO',
        mensajes: msgList.join(', ') || 'Rechazado',
      };
    }

    return {
      estado: 'NO PROCESADO',
      mensajes: 'Consultando...',
    };
  } catch (error) {
    return {
      estado: 'ERROR',
      mensajes: `Error: ${String(error)}`,
    };
  }
}