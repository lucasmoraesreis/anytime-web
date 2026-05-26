"use client";

import { useState, useRef, useEffect } from "react";
import { getOsMidias, addOsMidia, deleteOsMidia } from "@/app/actions/os_midia";
import { MediaViewer } from "./MediaViewer";
import { Loader2, Plus, Paperclip, FileText, Image as ImageIcon, Video, Music, Trash2, X } from "lucide-react";

type Midia = {
  co_seq_midia: number;
  ds_arquivo_url: string;
  ds_nome_original: string;
  ds_extensao: string;
  dt_upload: string;
};

export function MediaManager({ osId }: { osId: number }) {
  const [midias, setMidias] = useState<Midia[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<Midia | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadMidias();
  }, [osId]);

  async function loadMidias() {
    setLoading(true);
    const result = await getOsMidias(osId);
    if (result.success && result.data) {
      setMidias(result.data as any[]);
    }
    setLoading(false);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const upData = await res.json();

        if (upData.success) {
          const ext = file.name.slice((file.name.lastIndexOf(".") - 1 >>> 0) + 2).toLowerCase();
          const dbResult = await addOsMidia(osId, upData.url, file.name, ext);
          if (!dbResult.success) {
            console.error(`Erro ao associar arquivo ${file.name}:`, dbResult.error);
          }
        } else {
          console.error(`Erro no upload do arquivo ${file.name}:`, upData.error);
        }
      });

      await Promise.all(uploadPromises);
      await loadMidias();
    } catch (err) {
      console.error(err);
      alert("Falha na rede ou no servidor durante o upload múltiplo.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDelete(id: number, e: React.MouseEvent) {
    e.stopPropagation();
    if (confirm("Tem certeza que deseja remover este anexo?")) {
      const res = await deleteOsMidia(id);
      if (res.success) {
        setMidias(m => m.filter(x => x.co_seq_midia !== id));
      }
    }
  }

  function getMediaIcon(ext: string) {
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return <ImageIcon className="w-8 h-8 text-neutral-400" />;
    if (['mp4', 'webm', 'ogg', 'mov'].includes(ext)) return <Video className="w-8 h-8 text-neutral-400" />;
    if (['mp3', 'wav', 'ogg'].includes(ext)) return <Music className="w-8 h-8 text-neutral-400" />;
    if (ext === 'pdf') return <FileText className="w-8 h-8 text-red-500" />;
    return <Paperclip className="w-8 h-8 text-neutral-400" />;
  }

  return (
    <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-black text-primary uppercase tracking-widest">
          Mídias Inseridas ({midias.length})
        </h3>
        <button 
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="bg-neutral-800 hover:bg-neutral-700 text-white p-2 rounded-full transition-colors disabled:opacity-50"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
        </button>
        <input 
          type="file" 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleFileUpload} 
          multiple
        />
      </div>

      {loading ? (
        <div className="flex justify-center p-4"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : midias.length === 0 ? (
        <div className="text-center p-6 border border-dashed border-neutral-800 rounded-xl bg-neutral-900/30">
          <Paperclip className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
          <p className="text-sm text-neutral-500">Nenhum anexo. Clique no botão de mais acima para inserir mídias ou documentos.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {midias.map(m => {
            const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(m.ds_extensao);
            return (
              <div 
                key={m.co_seq_midia} 
                onClick={() => setSelectedMedia(m)}
                className="group relative bg-neutral-900 border border-neutral-800 rounded-xl aspect-square flex flex-col items-center justify-center cursor-pointer hover:border-primary/50 transition-colors overflow-hidden"
              >
                {isImage ? (
                  <img src={m.ds_arquivo_url} alt={m.ds_nome_original} className="w-full h-full object-cover" />
                ) : (
                  <div className="p-4 flex flex-col items-center justify-center gap-2">
                    {getMediaIcon(m.ds_extensao)}
                    <span className="text-[10px] font-mono text-neutral-500 truncate w-full text-center px-2">
                      {m.ds_nome_original}
                    </span>
                  </div>
                )}
                
                {/* Delete button (hover) */}
                <button 
                  onClick={(e) => handleDelete(m.co_seq_midia, e)}
                  className="absolute top-2 right-2 bg-black/60 p-1.5 rounded-md text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-500 hover:bg-black/80"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {selectedMedia && (
        <MediaViewer 
          media={selectedMedia} 
          onClose={() => setSelectedMedia(null)} 
        />
      )}
    </div>
  );
}
