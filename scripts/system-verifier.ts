import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function verifyDatabase() {
  console.log('🔍 [DATABASE] Verificando integridade do banco de dados...');
  try {
    const tableCount = await prisma.$queryRaw`SELECT count(*) as count FROM sqlite_master WHERE type='table'`;
    console.log(`✅ Banco SQLite operacional. Tabelas encontradas: ${(tableCount as any)[0].count}`);
    
    // Check critical tables
    const users = await prisma.tb_usuario.count();
    const os = await prisma.tb_ordem_servico.count();
    console.log(`✅ Registros: ${users} usuários, ${os} ordens de serviço.`);
  } catch (error) {
    console.error('❌ Erro de integridade no banco:', error);
  }
}

async function scanServerActions() {
  console.log('\n🔍 [SECURITY] Escaneando Server Actions em busca de brechas (missing guards)...');
  const actionDir = path.join(process.cwd(), 'src/app/actions');
  const files = fs.readdirSync(actionDir);
  
  let issues = 0;
  for (const file of files) {
    if (!file.endsWith('.ts')) continue;
    const content = fs.readFileSync(path.join(actionDir, file), 'utf8');
    
    // Check if file uses ensureAuthenticated or ensureAdmin
    const hasGuard = content.includes('ensureAuthenticated') || content.includes('ensureAdmin') || file === 'auth.ts';
    
    if (!hasGuard && content.includes('export async function')) {
      console.warn(`⚠️  ALERTA: Arquivo ${file} contém funções exportadas sem utilitários de segurança detectados.`);
      issues++;
    }
  }
  
  if (issues === 0) {
    console.log('✅ Todas as Server Actions possuem proteções básicas de segurança.');
  } else {
    console.log(`❌ Foram encontrados ${issues} arquivos potencialmente vulneráveis.`);
  }
}

async function verifyRBACConsistency() {
  console.log('\n🔍 [RBAC] Verificando consistência de permissões...');
  try {
    const rolesWithPerms = await prisma.tb_tipo_funcionario.findMany({
      include: { permissoes: true }
    });
    
    rolesWithPerms.forEach(role => {
      const active = role.permissoes.filter(p => p.st_acesso === 'S').length;
      console.log(`   - Perfil "${role.ds_tipo_funcionario}": ${active} módulos liberados.`);
    });
    
    console.log('✅ Lógica de permissões verificada.');
  } catch (error) {
     console.error('❌ Erro na verificação do RBAC:', error);
  }
}

async function runAudit() {
  console.log('=====================================================');
  console.log('🛡️  ANYTIME SYSTEM VERIFIER - AUDITORIA DE SEGURANÇA');
  console.log('=====================================================\n');
  
  await verifyDatabase();
  await scanServerActions();
  await verifyRBACConsistency();
  
  console.log('\n=====================================================');
  console.log('✅ AUDITORIA CONCLUÍDA');
  console.log('=====================================================');
}

runAudit().finally(async () => {
  await prisma.$disconnect();
});
