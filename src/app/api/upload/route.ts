import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { getSession } from "@/lib/session";

// Substituto Local Corporativo para o Firebase Storage
export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Não autorizado' }, { status: 401 });
    }
    const data = await request.formData();
    const file: File | null = data.get('file') as unknown as File;
    
    if (!file) {
      return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Organizando arquivos por ano/mes garante que pastas não estourem índices em sistemas longos
    const date = new Date();
    const yearMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const uploadDir = join(process.cwd(), 'public', 'uploads', yearMonth);
    
    // Garantir que a pasta local existe
    await mkdir(uploadDir, { recursive: true });

    // Salvar o arquivo limpando nome para evitar falhas de Path Traversal
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const uniqueFilename = `${Date.now()}-${Math.round(Math.random() * 1E9)}-${safeName}`;
    const path = join(uploadDir, uniqueFilename);
    
    await writeFile(path, buffer);


    // Retorna a URL relativa pronta para ser enviada nas tabelas do PostgreSQL
    const publicUrl = `/uploads/${yearMonth}/${uniqueFilename}`;
    
    return NextResponse.json({ 
      success: true, 
      url: publicUrl,
      filename: uniqueFilename
    });

  } catch (err: any) {
    console.error("[Upload System] Ocorreu um erro no pipeline de File Storage:", err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
