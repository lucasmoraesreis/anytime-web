"use client";

import { X, ExternalLink } from "lucide-react";
import { useEffect } from "react";

type Midia = {
  co_seq_midia: number;
  ds_arquivo_url: string;
  ds_nome_original: string;
  ds_extensao: string;
};

export function MediaViewer({ media, onClose }: { media: Midia, onClose: () => void }) {
  
  useEffect(() => {
    // block scroll on body
    document.body.style.overflow = "hidden";
    const handleEsc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() };
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.body.style.overflow = "auto";
      window.removeEventListener("keydown", handleEsc);
    }
  }, [onClose]);

  const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(media.ds_extensao);
  const isVideo = ['mp4', 'webm', 'ogg', 'mov'].includes(media.ds_extensao);
  const isAudio = ['mp3', 'wav', 'ogg'].includes(media.ds_extensao);
  const isPdf = media.ds_extensao === 'pdf';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="relative flex flex-col w-full max-w-4xl max-h-full bg-neutral-900 border border-neutral-700 shadow-2xl rounded-2xl overflow-hidden" 
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-neutral-800 bg-neutral-950/50">
          <h4 className="text-sm font-bold text-white truncate max-w-[70%]">{media.ds_nome_original}</h4>
          <div className="flex items-center gap-2">
            <a 
              href={media.ds_arquivo_url} 
              target="_blank" 
              rel="noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-xs font-semibold transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Visuzalizar Arquivo Completo</span>
            </a>
            <button onClick={onClose} className="p-1.5 text-neutral-400 hover:text-white bg-neutral-800 rounded-lg transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto flex items-center justify-center bg-black/50 p-4 min-h-[50vh]">
          {isImage && (
            <img src={media.ds_arquivo_url} alt={media.ds_nome_original} className="max-w-full max-h-[70vh] object-contain rounded-lg" />
          )}
          
          {isVideo && (
            <video controls className="max-w-full max-h-[70vh] w-full rounded-lg outline-none">
              <source src={media.ds_arquivo_url} />
              Seu navegador não suporta a tag de vídeo.
            </video>
          )}

          {isAudio && (
            <audio controls className="w-full max-w-md outline-none">
              <source src={media.ds_arquivo_url} />
              Seu navegador não suporta a tag de áudio.
            </audio>
          )}

          {isPdf && (
            <iframe 
              src={media.ds_arquivo_url} 
              className="w-full h-[70vh] bg-white rounded-lg"
              title={media.ds_nome_original}
            />
          )}

          {!isImage && !isVideo && !isAudio && !isPdf && (
            <div className="text-center space-y-4">
              <p className="text-neutral-400">Pré-visualização não disponível para formato <b>.{media.ds_extensao.toUpperCase()}</b></p>
              <a 
                href={media.ds_arquivo_url} 
                target="_blank" 
                rel="noreferrer"
                className="inline-block px-6 py-3 bg-primary text-primary-foreground font-bold rounded-xl transition-colors"
              >
                Abrir Externamente
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
