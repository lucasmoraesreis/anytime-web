'use server';

import prisma from '@/lib/prisma';
import { ensureAuthenticated } from '@/lib/auth-guards';
import { serializePrisma } from '@/lib/serialize';

// --- SENHAS ---
export async function getClienteSenhas(clienteId: number) {
  try {
    await ensureAuthenticated();
    const senhas = await (prisma as any).tb_cliente_senha.findMany({
      where: { co_cliente: clienteId },
      orderBy: { ds_titulo: 'asc' }
    });
    return { success: true, senhas: serializePrisma(senhas) };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function saveClienteSenha(data: { id?: number; co_cliente: number; ds_titulo: string; ds_url?: string; ds_usuario?: string; ds_senha?: string; ds_observacao?: string }) {
  try {
    await ensureAuthenticated();
    if (data.id) {
      await (prisma as any).tb_cliente_senha.update({
        where: { co_seq_senha: data.id },
        data: {
          ds_titulo: data.ds_titulo,
          ds_url: data.ds_url,
          ds_usuario: data.ds_usuario,
          ds_senha: data.ds_senha,
          ds_observacao: data.ds_observacao,
        }
      });
    } else {
      await (prisma as any).tb_cliente_senha.create({
        data: {
          co_cliente: data.co_cliente,
          ds_titulo: data.ds_titulo,
          ds_url: data.ds_url,
          ds_usuario: data.ds_usuario,
          ds_senha: data.ds_senha,
          ds_observacao: data.ds_observacao,
        }
      });
    }
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteClienteSenha(id: number) {
  try {
    await ensureAuthenticated();
    await (prisma as any).tb_cliente_senha.delete({
      where: { co_seq_senha: id }
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// --- DOCUMENTOS ---
export async function getClienteDocumentos(clienteId: number) {
  try {
    await ensureAuthenticated();
    const docs = await (prisma as any).tb_cliente_documento.findMany({
      where: { co_cliente: clienteId },
      orderBy: { dt_upload: 'desc' }
    });
    return { success: true, documentos: serializePrisma(docs) };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteClienteDocumento(id: number) {
  try {
    await ensureAuthenticated();
    // ideally, delete the file from fs, but we'll leave it simple
    await (prisma as any).tb_cliente_documento.delete({
      where: { co_seq_documento: id }
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function uploadClienteDocumento(formData: FormData) {
  try {
    await ensureAuthenticated();
    const clienteId = parseInt(formData.get("co_cliente") as string);
    const titulo = formData.get("ds_titulo") as string;
    const file = formData.get("arquivo") as File;

    if (!file || file.size === 0) {
      throw new Error("Arquivo não fornecido ou inválido.");
    }

    const { Buffer } = await import('buffer');
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'clientes', String(clienteId));
    await fs.mkdir(uploadDir, { recursive: true });
    
    const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filepath = path.join(uploadDir, filename);
    await fs.writeFile(filepath, buffer);
    
    const url = `/uploads/clientes/${clienteId}/${filename}`;

    await (prisma as any).tb_cliente_documento.create({
      data: {
        co_cliente: clienteId,
        ds_titulo: titulo || file.name,
        ds_arquivo_url: url,
      }
    });

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}
