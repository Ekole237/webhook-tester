import { NextRequest } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

const dbPath = path.resolve(process.cwd(), 'db.json');

interface Db {
  users: any[];
  requests: Record<string, any[]>;
}

async function readDb(): Promise<Db> {
  try {
    const dbData = await fs.readFile(dbPath, 'utf-8');
    return JSON.parse(dbData);
  } catch (error) {
    // If the file doesn't exist, return a default structure
    return { users: [], requests: {} };
  }
}

async function writeDb(data: Db) {
  await fs.writeFile(dbPath, JSON.stringify(data, null, 2));
}

// Fonction pour sauvegarder une requête
async function saveRequest(webhookId: string, requestData: any) {
  const db = await readDb();
  if (!db.requests[webhookId]) {
    db.requests[webhookId] = [];
  }
  db.requests[webhookId].push(requestData);

  // Limiter à 100 requêtes par webhook
  if (db.requests[webhookId].length > 100) {
    db.requests[webhookId].shift();
  }

  await writeDb(db);
}

// Fonction pour parser le body en fonction du Content-Type
async function parseBody(request: NextRequest, contentType: string): Promise<unknown> {
  try {
    if (contentType.includes('application/json')) {
      return await request.json();
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await request.formData();
      return Object.fromEntries(formData);
    } else if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      return Object.fromEntries(formData);
    } else {
      return await request.text();
    }
  } catch (error) {
    return await request.text();
  }
}

// Fonction générique pour traiter toutes les requêtes
async function handleWebhook(
  request: NextRequest,
  webhookId: string,
  method: string
) {
  try {
    const contentType = request.headers.get('content-type') || 'text/plain';
    const body = await parseBody(request, contentType);

    // Extraire tous les headers
    const headers: Record<string, string> = {};
    request.headers.forEach((value, key) => {
      headers[key] = value;
    });

    // Extraire les query parameters
    const query: Record<string, string> = {};
    request.nextUrl.searchParams.forEach((value, key) => {
      query[key] = value;
    });

    // Créer l'objet requête
    const webhookData = {
      id: Date.now().toString(),
      timestamp: new Date().toISOString(),
      method,
      type: 'REST',
      headers,
      body,
      query,
      ip: request.ip || request.headers.get('x-forwarded-for') || 'unknown',
      userAgent: request.headers.get('user-agent') || 'unknown',
      contentType,
    };

    // Sauvegarder la requête
    await saveRequest(webhookId, webhookData);

    // Réponse de succès
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Webhook received successfully',
        requestId: webhookData.id,
        timestamp: webhookData.timestamp,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// GET handler
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = await params;
  const db = await readDb();
  const requests = db.requests[id] || [];
  return new Response(JSON.stringify({ requests }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

// POST handler
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = await params;
  return handleWebhook(request, id, 'POST');
}

// PUT handler
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = await params;
  return handleWebhook(request, id, 'PUT');
}

// PATCH handler
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = await params;
  return handleWebhook(request, id, 'PATCH');
}

// DELETE handler
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = await params;
  const db = await readDb();
  if (db.requests[id]) {
    db.requests[id] = [];
  }
  await writeDb(db);
  return new Response(JSON.stringify({ success: true, message: 'Requests cleared successfully' }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

// HEAD handler
export async function HEAD(
  _request: NextRequest,
  { params: _params }: { params: { id: string } }
) {
  return new Response(null, { status: 200 });
}

// OPTIONS handler (pour CORS)
export async function OPTIONS(
  _request: NextRequest,
  { params: _params }: { params: { id: string } }
) {
  return new Response(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}
