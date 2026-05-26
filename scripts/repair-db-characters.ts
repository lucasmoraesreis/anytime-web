import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const fixMangled = (text: string | null | undefined): string => {
  if (!text || typeof text !== 'string') return text || '';
  
  // Remove U+FFFD (Replacement Character) which represents failed decoding
  let t = text.replace(/\uFFFD/g, ''); 
  
  // Heuristic restoration of common stripped Portuguese/Polish patterns
  const commonPatterns = [
    { regex: /Joo/g, replace: 'João' },
    { regex: /servio/gi, replace: 'serviço' },
    { regex: /configurao/gi, replace: 'configuração' },
    { regex: /atualizao/gi, replace: 'atualização' },
    { regex: /instalao/gi, replace: 'instalação' },
    { regex: /manuteno/gi, replace: 'manutenção' },
    { regex: /ateno/gi, replace: 'atenção' },
    { regex: /usurio/gi, replace: 'usuário' },
    { regex: /mquina/gi, replace: 'máquina' },
    { regex: /Verificao/gi, replace: 'Verificação' },
    { regex: /apresentando/gi, replace: 'apresentando' },
    { regex: /est/gi, replace: 'está' },
    { regex: /Brulio/gi, replace: 'Bráulio' },
    { regex: /So/gi, replace: 'São' },
    { regex: /comunicao/gi, replace: 'comunicação' },
    { regex: /conexo/gi, replace: 'conexão' },
    { regex: /no/gi, replace: 'não' },
  ];

  commonPatterns.forEach(p => {
    t = t.replace(p.regex, p.replace);
  });

  return t
    .replace(/vizinhança/gi, 'vizinhança')
    .replace(/Seixas /g, 'Seixas ') // Example name
    .replace(/Borges /g, 'Borges ') // Example name
    .replace(/Aberto/g, 'Aberto');
};

async function repair() {
  console.log('🔧 Iniciando ferramenta de reparo de caracteres...');
  
  const allOS = await prisma.tb_ordem_servico.findMany({
    where: {
      OR: [
        { ds_problema: { contains: 'criao' } },
        { ds_problema: { contains: 'usurio' } },
        { ds_problema: { contains: 'mquina' } },
        { ds_problema: { contains: 'est' } },
        { ds_problema: { contains: '\uFFFD' } },
        { nu_chamado: { contains: 'criao' } },
      ]
    }
  });

  console.log(`🔍 Encontradas ${allOS.length} OS com possíveis erros de caracteres.`);

  const BATCH_SIZE = 100;
  let fixedCount = 0;

  for (let i = 0; i < allOS.length; i += BATCH_SIZE) {
    const batch = allOS.slice(i, i + BATCH_SIZE);
    
    await Promise.all(batch.map(async (os) => {
      const fixedProblema = fixMangled(os.ds_problema);
      const fixedChamado = fixMangled(os.nu_chamado);

      if (fixedProblema !== os.ds_problema || fixedChamado !== os.nu_chamado) {
        try {
          await prisma.tb_ordem_servico.update({
            where: { co_seq_ordem_servico: os.co_seq_ordem_servico },
            data: {
              ds_problema: fixedProblema,
              nu_chamado: fixedChamado
            }
          });
          fixedCount++;
        } catch (e) {
          // Ignora se estiver travado, tentaremos na próxima
        }
      }
    }));
    
    process.stdout.write(`\r   Progresso: ${Math.min(i + BATCH_SIZE, allOS.length)}/${allOS.length} (Corrigidos: ${fixedCount})`);
  }

  console.log(`\n✅ Reparo concluído: ${fixedCount} registros corrigidos.`);
}

repair()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
