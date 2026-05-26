'use server';

import { chatSupport } from "@/ai/flows/chat-flow";
import { ensureAuthenticated } from "@/lib/auth-guards";

/**
 * Server Action para interface com o chat da IA.
 * Garante que apenas usuários autenticados possam interagir.
 */
export async function sendChatMessage(messages: { role: 'user' | 'ai', content: string }[]) {
  try {
    await ensureAuthenticated();
    
    if (!messages || messages.length === 0) {
      throw new Error("Nenhuma mensagem fornecida.");
    }

    const response = await chatSupport(messages);
    return { success: true, text: response };
  } catch (error: any) {
    console.error("Erro no Chat IA:", error);
    return { success: false, error: error.message || "Falha na comunicação com a IA." };
  }
}
