
'use server';
/**
 * @fileOverview Fluxo de geração de vídeo usando Veo para o Suporte Anytime.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

export async function generateTutorialVideo(topic: string) {
  return generateVideoFlow(topic);
}

const generateVideoFlow = ai.defineFlow(
  {
    name: 'generateVideoFlow',
    inputSchema: z.string(),
    outputSchema: z.object({
      videoUrl: z.string().optional(),
      error: z.string().optional(),
    }),
  },
  async (topic) => {
    try {
      let { operation } = await ai.generate({
        model: googleAI.model('veo-2.0-generate-001'),
        prompt: `A professional corporate training video about: ${topic}. Style: Clean, educational, office environment.`,
        config: {
          durationSeconds: 5,
          aspectRatio: '16:9',
        },
      });

      if (!operation) {
        throw new Error('Falha ao iniciar a geração do vídeo.');
      }

      // Polling do status da operação
      while (!operation.done) {
        operation = await ai.checkOperation(operation);
        if (!operation.done) {
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }

      if (operation.error) {
        throw new Error('Erro na geração: ' + operation.error.message);
      }

      const videoPart = operation.output?.message?.content.find((p) => !!p.media);
      if (!videoPart || !videoPart.media?.url) {
        throw new Error('Vídeo não retornado pelo modelo.');
      }

      // Download do vídeo para converter em Data URI usando fetch nativo
      const videoResponse = await fetch(`${videoPart.media.url}&key=${process.env.GEMINI_API_KEY}`);
      
      if (!videoResponse.ok) {
        throw new Error('Falha ao baixar o vídeo gerado.');
      }

      const buffer = await videoResponse.arrayBuffer();
      const base64Video = Buffer.from(buffer).toString('base64');
      
      return {
        videoUrl: `data:video/mp4;base64,${base64Video}`,
      };
    } catch (error: any) {
      console.error('Erro no fluxo de vídeo:', error);
      return { error: error.message };
    }
  }
);
