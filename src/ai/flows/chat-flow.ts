
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { getServiceOrders } from '@/app/actions/os';
import prisma from '@/lib/prisma';

// --- TOOLS DEFINITION ---

/**
 * Ferramenta para consultar estatísticas de O.S.
 */
export const getOsStats = ai.defineTool(
  {
    name: 'consultar_estatisticas_os',
    description: 'Consulta a quantidade de Ordens de Serviço (O.S.) no sistema por status (abertas, preenchidas ou excluídas).',
    inputSchema: z.object({
      tipo: z.enum(['open', 'closed', 'delete']).describe('O tipo de O.S. para consultar.'),
    }),
    outputSchema: z.object({
      total: z.number(),
      status: z.string(),
    }),
  },
  async (input) => {
    const orders = await getServiceOrders(input.tipo);
    return {
      total: orders.length,
      status: input.tipo === 'open' ? 'Abertas' : input.tipo === 'closed' ? 'Preenchidas' : 'Excluídas',
    };
  }
);

/**
 * Ferramenta para Navegação no Sistema.
 * Retorna um comando que o frontend entende.
 */
export const navigateTo = ai.defineTool(
  {
    name: 'navegar_para_menu',
    description: 'Comanda o sistema para navegar para um menu específico. Use quando o usuário pedir para "abrir", "ir para" ou "ver" uma tela.',
    inputSchema: z.object({
      menu: z.enum([
        'dashboard', 
        'clientes', 
        'cadastros/funcionario', 
        'chamados/abrir', 
        'chamados/preenchidas',
        'relatorios/dashboard',
        'cadastros/veiculo',
        'cadastros/gasolina',
        'cadastros/problema',
      ]).describe('O caminho do menu para onde navegar.'),
    }),
    outputSchema: z.object({
      command: z.string(),
      path: z.string(),
    }),
  },
  async (input) => {
    return {
      command: 'NAVIGATE',
      path: `/${input.menu}`,
    };
  }
);

/**
 * Ferramenta para consultar Clientes.
 */
export const getClientsTool = ai.defineTool(
  {
    name: 'consultar_clientes',
    description: 'Lista os clientes cadastrados no sistema.',
    inputSchema: z.void(),
    outputSchema: z.array(z.string()),
  },
  async () => {
    const clients = await prisma.tb_cliente.findMany({ select: { no_fantasia: true, no_razao_social: true }, take: 10 });
    return clients.map(c => c.no_fantasia || c.no_razao_social || 'Desconhecido');
  }
);

// --- FLOW DEFINITION ---

export async function chatSupport(messages: any[]) {
  return chatSupportFlow(messages);
}

const chatSupportFlow = ai.defineFlow(
  {
    name: 'chatSupportFlow',
    inputSchema: z.array(z.any()),
    outputSchema: z.string(),
  },
  async (messages) => {
    const history = messages.slice(0, -1).map(m => ({
      role: m.role === 'ai' ? 'model' : 'user',
      content: [{ text: m.content }]
    }));
    
    const lastMessage = messages[messages.length - 1].content;

    const { text } = await ai.generate({
      model: 'googleai/gemini-3-flash-preview',
      tools: [getOsStats, navigateTo, getClientsTool],
      system: `Você é "AnyAI", o Agente Autônomo da plataforma Anytime Soluções em Tecnologia. 
      Seu tom é extremamente profissional, prestativo e moderno.
      
      CAPACIDADES:
      1. Você tem ACESSO ao banco de dados através de ferramentas. Use-as para responder perguntas sobre quantidades de O.S. ou clientes.
      2. Você pode NAVEGAR o usuário pelo sistema. Se ele pedir para abrir uma tela, use navegar_para_menu.
      
      REGRAS:
      - Nunca invente dados. Se não souber, use a ferramenta apropriada.
      - Quando usar navegar_para_menu, confirme para o usuário: "Tudo bem, estou te levando para a tela de X agora."
      - Para navegação, o comando deve estar incluso na sua resposta final como uma string especial no final: [[NAV:caminho]].
      
      O sistema é um Dashboard de Gerenciamento de Manutenção.
      As conversas são privadas e voláteis por sessão.`,
      messages: history,
      prompt: lastMessage,
    });
    return text;
  }
);
