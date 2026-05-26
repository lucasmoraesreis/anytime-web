'use client';

import { useState, useEffect, useRef } from 'react';
import { getClienteDocumentos, uploadClienteDocumento, deleteClienteDocumento } from '@/app/actions/cliente-extensao.actions';
import { FileText, Trash2, Loader2, UploadCloud, FileBadge } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function DocumentosTabClient({ clienteId }: { clienteId: number }) {
  const { toast } = useToast();
  const [documentos, setDocumentos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocs = async () => {
    setLoading(true);
    const res = await getClienteDocumentos(clienteId);
    if (res.success) setDocumentos(res.documentos);
    setLoading(false);
  };

  useEffect(() => {
    fetchDocs();
  }, [clienteId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({ title: 'Erro', description: 'O arquivo excede o limite de 10MB.', variant: 'destructive' });
      return;
    }

    setUploading(true);
    const fd = new FormData();
    fd.append('co_cliente', String(clienteId));
    fd.append('arquivo', file);
    fd.append('ds_titulo', file.name);

    const res = await uploadClienteDocumento(fd);
    setUploading(false);
    
    if (res.success) {
      toast({ title: 'Sucesso', description: 'Documento anexado!', className: "bg-emerald-600 text-white border-none" });
      fetchDocs();
    } else {
      toast({ title: 'Erro ao fazer upload', description: res.error, variant: 'destructive' });
    }

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Excluir definitivamente este documento?")) return;
    const res = await deleteClienteDocumento(id);
    if (res.success) {
      toast({ title: 'Excluído', description: 'Arquivo removido da base.', className: "bg-emerald-600 text-white border-none" });
      fetchDocs();
    } else {
      toast({ title: 'Erro', description: res.error, variant: 'destructive' });
    }
  };

  if (loading) return <div className="flex justify-center p-8"><Loader2 className="w-6 h-6 animate-spin text-neutral-500" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-neutral-800 rounded-xl bg-neutral-900/30 hover:bg-neutral-900/50 transition-colors group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
        <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.png,.jpg,.jpeg" />
        {uploading ? (
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
            <p className="text-sm font-medium text-emerald-500">Enviando arquivo...</p>
          </div>
        ) : (
          <>
            <div className="p-3 bg-neutral-800 rounded-full group-hover:scale-110 transition-transform mb-3">
              <UploadCloud className="w-6 h-6 text-neutral-400 group-hover:text-emerald-500 transition-colors" />
            </div>
            <h4 className="text-sm font-bold text-white mb-1">Clique para enviar um documento</h4>
            <p className="text-xs text-neutral-500 text-center max-w-[200px]">Formatos suportados: PDF, Word, Excel, ZIP e Imagens (Max 10MB).</p>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {documentos.map(doc => (
          <div key={doc.co_seq_documento} className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 transition-colors p-3 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-lg shrink-0">
                <FileBadge className="w-5 h-5" />
              </div>
              <div className="overflow-hidden">
                <a href={doc.ds_arquivo_url} target="_blank" rel="noreferrer" className="text-sm font-bold text-white truncate block hover:text-indigo-400 transition-colors" title={doc.ds_titulo}>
                  {doc.ds_titulo}
                </a>
                <span className="text-[10px] text-neutral-500">{new Date(doc.dt_upload).toLocaleDateString('pt-BR')}</span>
              </div>
            </div>
            <button onClick={() => handleDelete(doc.co_seq_documento)} className="p-2 text-neutral-500 hover:text-red-400 bg-neutral-800/50 hover:bg-neutral-800 rounded-lg transition-colors ml-2 shrink-0">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      {documentos.length === 0 && !loading && (
        <div className="text-center py-4 text-neutral-500 text-sm">
          Nenhum documento anexado a este cliente.
        </div>
      )}
    </div>
  );
}
