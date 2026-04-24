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

    if (!invoice.accessKey) {
      return NextResponse.json({ error: 'La factura no tiene clave de acceso' }, { status: 400 });
    }

    const configs = await db.systemConfig.findMany();
    const configMap: Record<string, string> = {};
    for (const cfg of configs) {
      configMap[cfg.key] = cfg.value;
    }

    const environment = configMap.sri_environment || '1';
    const accessKey = invoice.accessKey;

    let sriResponse: {
      estado: string;
      numeroAutorizacion?: string;
      fechaAutorizacion?: string;
      mensajes?: string;
    };

    if (environment === '2') {
      sriResponse = await querySriProduction(accessKey);
    } else {
      sriResponse = await querySriPruebas(accessKey);
    }

    let sriStatus = invoice.sriStatus;
    let sriAuthNumber = invoice.sriAuthNumber;
    let sriAuthDate = invoice.sriAuthDate;
    let sriMessages = invoice.sriMessages;

    if (sriResponse.estado === 'AUTORIZADO') {
      sriStatus = 'authorized';
      sriAuthNumber = sriResponse.numeroAutorizacion || null;
      sriAuthDate = sriResponse.fechaAutorizacion || null;
      sriMessages = null;
    } else if (sriResponse.estado === 'RECHAZADO') {
      sriStatus = 'rejected';
      sriMessages = sriResponse.mensajes || null;
    } else if (sriResponse.estado === 'EN_PROCESO') {
      sriStatus = 'sent';
      sriMessages = 'Comprobante en proceso de autorización';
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
      message: sriResponse.estado,
      estado: sriResponse.estado,
      numeroAutorizacion: sriAuthNumber,
      fechaAutorizacion: sriAuthDate,
      mensajes: sriMessages,
    });
  } catch (error) {
    console.error('Error querying SRI:', error);
    return NextResponse.json({ error: 'Error al consultar autorización del SRI' }, { status: 500 });
  }
}

async function querySriPruebas(accessKey: string): Promise<{
  estado: string;
  numeroAutorizacion?: string;
  fechaAutorizacion?: string;
  mensajes?: string;
}> {
  try {
    const soapRequest = `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ns2="http://ec.gob.sri.ws.autorizacion">
  <soap:Header/>
  <soap:Body>
    <ns2:autorizacionComprobante>
      <ns2:claveAcceso>${accessKey}</ns2:claveAcceso>
    </ns2:autorizacionComprobante>
  </soap:Body>
</soap:Envelope>`;

    console.log('Querying SRI for authorization with clave:', accessKey);

    const response = await fetch('https://celcer.sri.gob.ec/comprobantesWsWeb/autorizacionComprobante', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': 'autorizacionComprobante',
      },
      body: soapRequest,
    });

    const responseText = await response.text();
    console.log('SRI Authorization Response:', responseText.substring(0, 1000));

    if (!response.ok) {
      return {
        estado: 'ERROR',
        mensajes: `Error de conexión con SRI: ${response.status}`,
      };
    }

    return parseSriAuthorizationResponse(responseText, accessKey);
  } catch (error) {
    console.error('Error querying SRI:', error);
    return {
      estado: 'ERROR',
      mensajes: `Error de conexión: ${String(error)}`,
    };
  }
}

async function querySriProduction(accessKey: string): Promise<{
  estado: string;
  numeroAutorizacion?: string;
  fechaAutorizacion?: string;
  mensajes?: string;
}> {
  try {
    const soapRequest = `<?xml version="1.0" encoding="UTF-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ns2="http://ec.gob.sri.ws.autorizacion">
  <soap:Header/>
  <soap:Body>
    <ns2:autorizacionComprobante>
      <ns2:claveAcceso>${accessKey}</ns2:claveAcceso>
    </ns2:autorizacionComprobante>
  </soap:Body>
</soap:Envelope>`;

    const response = await fetch('https://cel.sri.gob.ec/comprobantesWsWeb/autorizacionComprobante', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': 'autorizacionComprobante',
      },
      body: soapRequest,
    });

    const responseText = await response.text();
    console.log('SRI Production Auth Response:', responseText.substring(0, 1000));

    if (!response.ok) {
      return {
        estado: 'ERROR',
        mensajes: `Error de conexión con SRI: ${response.status}`,
      };
    }

    return parseSriAuthorizationResponse(responseText, accessKey);
  } catch (error) {
    console.error('Error querying SRI:', error);
    return {
      estado: 'ERROR',
      mensajes: `Error de conexión: ${String(error)}`,
    };
  }
}

function parseSriAuthorizationResponse(responseXml: string, accessKey: string): {
  estado: string;
  numeroAutorizacion?: string;
  fechaAutorizacion?: string;
  mensajes?: string;
} {
  console.log('Parsing authorization response:', responseXml.substring(0, 500));
  
  try {
    if (responseXml.includes('AUTORIZADO')) {
      const numeroAutorizacionMatch = responseXml.match(/<numeroAutorizacion>([^<]+)<\/numeroAutorizacion>/);
      const fechaAutorizacionMatch = responseXml.match(/<fechaAutorizacion>([^<]+)<\/fechaAutorizacion>/);

      return {
        estado: 'AUTORIZADO',
        numeroAutorizacion: numeroAutorizacionMatch ? numeroAutorizacionMatch[1] : accessKey,
        fechaAutorizacion: fechaAutorizacionMatch ? fechaAutorizacionMatch[1] : new Date().toISOString(),
      };
    }

    if (responseXml.includes('RECHAZADO')) {
      const mensajesMatches = responseXml.matchAll(/<mensaje>[\s\S]*?<identificador>([^<]+)<\/identificador>[\s\S]*?<mensaje>([^<]+)<\/mensaje>/g);
      const mensajesList: string[] = [];
      for (const match of mensajesMatches) {
        mensajesList.push(`${match[1]}: ${match[2]}`);
      }

      if (mensajesList.length === 0) {
        const simpleMatch = responseXml.match(/<mensaje>([^<]+)<\/mensaje>/g);
        if (simpleMatch) {
          for (const m of simpleMatch) {
            const texto = m.replace(/<\/?mensaje>/g, '');
            mensajesList.push(texto);
          }
        }
      }

      return {
        estado: 'RECHAZADO',
        mensajes: mensajesList.length > 0 ? mensajesList.join(', ') : 'Comprobante rechazado por el SRI',
      };
    }

    if (responseXml.includes('EN_PROCESO')) {
      return {
        estado: 'EN_PROCESO',
        mensajes: 'Comprobante en proceso de autorización',
      };
    }

    return {
      estado: 'DESCONOCIDO',
      mensajes: 'Estado desconocido del SRI',
    };
  } catch (error) {
    return {
      estado: 'ERROR',
      mensajes: `Error al parsear respuesta: ${String(error)}`,
    };
  }
}