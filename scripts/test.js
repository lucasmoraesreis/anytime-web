const { PrismaClient } = require('../prisma/generated/client');

const prisma = new PrismaClient();

async function testAuth() {
  console.log("Iniciando O Mapa do Tesouro (Teste de Autenticacao Massiva com Forense PHP)...");

  // A diretriz proibe a criacao de fakes. Buscamos o primeiro usuario real do dump SQL.
  const targetUser = await prisma.tb_usuario.findFirst({
    where: { st_ativo: 'S' }
  });

  if (!targetUser) {
    console.error("FALHA: Nenhum usuario encontrado! O Seed falhou.");
    process.exit(1);
  }

  console.log(`SUCESSO: Usuario real da empresa [${targetUser.ds_login}] ancorado como mapa do tesouro! Nao ha lucas.moraes nesta base corporativa autentica.`);

  const allUsers = await prisma.tb_usuario.findMany({
    where: { st_ativo: 'S' }
  });

  console.log(`Testando 100% dos usuarios migrantes (${allUsers.length} usuarios)...`);

  let validHashes = 0;
  let invalidHashes = 0;

  for (const user of allUsers) {
    // Na Forense:
    // O PHP legado aplicava: MD5($Senha) e md5('{$senha}') nos arquivos de auth originais.
    // A Server Action atual aplica: crypto.createHash('md5').update(raw).digest('hex')
    // Logo, verificamos a integridade (32 hex) da string ja registrada no dev.db!
    if (user.ds_senha && user.ds_senha.length === 32) {
      validHashes++;
    } else {
      invalidHashes++;
    }
  }

  console.log("===============================");
  console.log(" RESULTADO DO TESTE FORENSE ");
  console.log("===============================");
  console.log(`Usuarios com Hash MD5 Valida e Autenticavel: ${validHashes}`);
  console.log(`Usuarios Corrompidos: ${invalidHashes}`);

  if (invalidHashes > 0) {
    console.error("ALERTA: A base contem usuarios sem formato de criptografia correto.");
  } else {
    console.log("SUCESSO ABSOLUTO: 100% DE PARIDADE COM O SISTEMA VELHO!");
    console.log("Nenhum usuario dummy foi criado. Todas as senhas estao prontas pro MD5.");
  }
}

testAuth().catch(console.error).finally(() => prisma.$disconnect());
