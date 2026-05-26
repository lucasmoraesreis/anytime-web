-- CreateTable
CREATE TABLE "tb_pessoa" (
    "co_seq_pessoa" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "no_pessoa" TEXT NOT NULL,
    "nu_cpf" TEXT,
    "ds_email" TEXT,
    "dt_cadastro" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "tb_pessoa_juridica" (
    "co_seq_pessoa_juridica" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "no_razao_social" TEXT NOT NULL,
    "no_fantasia" TEXT,
    "nu_cnpj" TEXT NOT NULL,
    "ds_endereco" TEXT,
    "ds_bairro" TEXT,
    "ds_cidade" TEXT,
    "ds_uf" TEXT,
    "nu_cep" TEXT,
    "st_fornecedor" TEXT NOT NULL DEFAULT 'N'
);

-- CreateTable
CREATE TABLE "tb_usuario" (
    "co_seq_usuario" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "co_pessoa" INTEGER NOT NULL,
    "ds_login" TEXT NOT NULL,
    "ds_senha" TEXT NOT NULL,
    "st_ativo" TEXT NOT NULL DEFAULT 'S',
    CONSTRAINT "tb_usuario_co_pessoa_fkey" FOREIGN KEY ("co_pessoa") REFERENCES "tb_pessoa" ("co_seq_pessoa") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "rl_usuario_pessoa_juridica" (
    "co_seq_rl" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "co_usuario" INTEGER NOT NULL,
    "co_pessoa_juridica" INTEGER NOT NULL,
    CONSTRAINT "rl_usuario_pessoa_juridica_co_usuario_fkey" FOREIGN KEY ("co_usuario") REFERENCES "tb_usuario" ("co_seq_usuario") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "rl_usuario_pessoa_juridica_co_pessoa_juridica_fkey" FOREIGN KEY ("co_pessoa_juridica") REFERENCES "tb_pessoa_juridica" ("co_seq_pessoa_juridica") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tb_funcionario" (
    "co_seq_funcionario" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "co_pessoa" INTEGER NOT NULL,
    "co_tipo_funcionario" INTEGER,
    "tp_funcionario" TEXT NOT NULL DEFAULT 'F',
    "nu_salario_base" DECIMAL,
    "st_ativo" TEXT NOT NULL DEFAULT 'S',
    CONSTRAINT "tb_funcionario_co_tipo_funcionario_fkey" FOREIGN KEY ("co_tipo_funcionario") REFERENCES "tb_tipo_funcionario" ("co_seq_tipo_funcionario") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "tb_funcionario_co_pessoa_fkey" FOREIGN KEY ("co_pessoa") REFERENCES "tb_pessoa" ("co_seq_pessoa") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tb_tipo_funcionario" (
    "co_seq_tipo_funcionario" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ds_tipo_funcionario" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "tb_contato_funcionario" (
    "co_seq_contato_funcionario" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "co_funcionario" INTEGER NOT NULL,
    "ds_contato" TEXT NOT NULL,
    CONSTRAINT "tb_contato_funcionario_co_funcionario_fkey" FOREIGN KEY ("co_funcionario") REFERENCES "tb_funcionario" ("co_seq_funcionario") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tb_tipo_telefone" (
    "co_seq_tipo_telefone" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ds_tipo_telefone" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "tb_telefone" (
    "co_seq_telefone" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "co_tipo_telefone" INTEGER NOT NULL,
    "co_pessoa" INTEGER,
    "co_pessoa_juridica" INTEGER,
    "nu_ddd" TEXT,
    "nu_telefone" TEXT NOT NULL,
    CONSTRAINT "tb_telefone_co_tipo_telefone_fkey" FOREIGN KEY ("co_tipo_telefone") REFERENCES "tb_tipo_telefone" ("co_seq_tipo_telefone") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "tb_telefone_co_pessoa_fkey" FOREIGN KEY ("co_pessoa") REFERENCES "tb_pessoa" ("co_seq_pessoa") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "tb_telefone_co_pessoa_juridica_fkey" FOREIGN KEY ("co_pessoa_juridica") REFERENCES "tb_pessoa_juridica" ("co_seq_pessoa_juridica") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tb_tipo_servico" (
    "co_seq_tipo_servico" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ds_tipo_servico" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "tb_veiculo" (
    "co_seq_veiculo" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ds_marca" TEXT,
    "ds_modelo" TEXT NOT NULL,
    "nu_consumo" DECIMAL
);

-- CreateTable
CREATE TABLE "tb_ordem_servico" (
    "co_seq_ordem_servico" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nu_chamado" TEXT NOT NULL,
    "dt_inicio" DATETIME,
    "ds_problema" TEXT,
    "ds_sugestao" TEXT,
    "st_resolvido" TEXT NOT NULL DEFAULT 'N',
    "co_cliente" INTEGER,
    "co_tecnico_responsavel" INTEGER,
    "co_tipo_servico" INTEGER,
    "dt_limite_atendimento" DATETIME,
    CONSTRAINT "tb_ordem_servico_co_cliente_fkey" FOREIGN KEY ("co_cliente") REFERENCES "tb_pessoa_juridica" ("co_seq_pessoa_juridica") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "tb_ordem_servico_co_tecnico_responsavel_fkey" FOREIGN KEY ("co_tecnico_responsavel") REFERENCES "tb_funcionario" ("co_seq_funcionario") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "tb_ordem_servico_co_tipo_servico_fkey" FOREIGN KEY ("co_tipo_servico") REFERENCES "tb_tipo_servico" ("co_seq_tipo_servico") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tb_intervencao" (
    "co_seq_intervencao" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "co_ordem_servico" INTEGER NOT NULL,
    "co_funcionario" INTEGER NOT NULL,
    "co_veiculo" INTEGER,
    "dt_intervencao" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hr_inicio" TEXT,
    "hr_fim" TEXT,
    "nu_deslocamento" INTEGER,
    "ds_observacao" TEXT,
    "st_concluido" TEXT NOT NULL DEFAULT 'N',
    CONSTRAINT "tb_intervencao_co_ordem_servico_fkey" FOREIGN KEY ("co_ordem_servico") REFERENCES "tb_ordem_servico" ("co_seq_ordem_servico") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "tb_intervencao_co_funcionario_fkey" FOREIGN KEY ("co_funcionario") REFERENCES "tb_funcionario" ("co_seq_funcionario") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "tb_intervencao_co_veiculo_fkey" FOREIGN KEY ("co_veiculo") REFERENCES "tb_veiculo" ("co_seq_veiculo") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tb_comentario" (
    "co_seq_comentario" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "co_ordem_servico" INTEGER NOT NULL,
    "ds_comentario" TEXT NOT NULL,
    "dt_comentario" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "tb_comentario_co_ordem_servico_fkey" FOREIGN KEY ("co_ordem_servico") REFERENCES "tb_ordem_servico" ("co_seq_ordem_servico") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tb_agenda" (
    "co_seq_agenda" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "co_funcionario" INTEGER NOT NULL,
    "dt_agendamento" DATETIME NOT NULL,
    "ds_tarefa" TEXT NOT NULL,
    CONSTRAINT "tb_agenda_co_funcionario_fkey" FOREIGN KEY ("co_funcionario") REFERENCES "tb_funcionario" ("co_seq_funcionario") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "tb_pessoa_nu_cpf_key" ON "tb_pessoa"("nu_cpf");

-- CreateIndex
CREATE UNIQUE INDEX "tb_pessoa_juridica_nu_cnpj_key" ON "tb_pessoa_juridica"("nu_cnpj");

-- CreateIndex
CREATE UNIQUE INDEX "tb_usuario_ds_login_key" ON "tb_usuario"("ds_login");

-- CreateIndex
CREATE UNIQUE INDEX "rl_usuario_pessoa_juridica_co_usuario_co_pessoa_juridica_key" ON "rl_usuario_pessoa_juridica"("co_usuario", "co_pessoa_juridica");

-- CreateIndex
CREATE UNIQUE INDEX "tb_funcionario_co_pessoa_key" ON "tb_funcionario"("co_pessoa");

-- CreateIndex
CREATE UNIQUE INDEX "tb_ordem_servico_nu_chamado_key" ON "tb_ordem_servico"("nu_chamado");
