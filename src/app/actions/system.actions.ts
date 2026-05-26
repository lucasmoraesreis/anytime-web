"use server";

import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { serializePrisma } from "@/lib/serialize";
import { ensureAuthenticated, ensureAdmin } from "@/lib/auth-guards";
import { notifyTicketUpdate } from "@/lib/email/notifications";
import crypto from "crypto";

/**
 * Dispara um e-mail ao cliente sobre movimentação de O.S., sem nunca
 * derrubar a ação principal se o e-mail falhar.
 */
async function safeNotify(params: Parameters<typeof notifyTicketUpdate>[0]) {
  try {
    await notifyTicketUpdate(params);
  } catch (err) {
    console.warn("[notify] falha ao enviar e-mail:", err);
  }
}

// ═══════════════════════════════════════════════════════
// PESSOA (FÍSICA)
// ═══════════════════════════════════════════════════════
export async function getPessoas() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_pessoa.findMany({
      orderBy: { no_pessoa: "asc" },
      include: { telefones: { include: { tipo: true } } },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createPessoa(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_pessoa.create({
      data: {
        no_pessoa: formData.get("no_pessoa") as string,
        nu_cpf: (formData.get("nu_cpf") as string) || null,
        ds_email: (formData.get("ds_email") as string) || null,
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function updatePessoa(id: number, formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_pessoa.update({
      where: { co_seq_pessoa: id },
      data: {
        no_pessoa: formData.get("no_pessoa") as string,
        nu_cpf: (formData.get("nu_cpf") as string) || null,
        ds_email: (formData.get("ds_email") as string) || null,
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deletePessoa(id: number) {
  try {
    await ensureAdmin();
    // Delete related records first to avoid FK constraint errors
    await prisma.tb_telefone.deleteMany({ where: { co_pessoa: id } });
    await prisma.tb_funcionario.deleteMany({ where: { co_pessoa: id } });
    await prisma.tb_usuario.deleteMany({ where: { co_pessoa: id } });
    await prisma.tb_pessoa.delete({ where: { co_seq_pessoa: id } });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deletePessoasBatch(ids: number[]) {
  try {
    await ensureAdmin();
    await prisma.tb_telefone.deleteMany({ where: { co_pessoa: { in: ids } } });
    await prisma.tb_funcionario.deleteMany({ where: { co_pessoa: { in: ids } } });
    await prisma.tb_usuario.deleteMany({ where: { co_pessoa: { in: ids } } });
    await prisma.tb_pessoa.deleteMany({ where: { co_seq_pessoa: { in: ids } } });
    return { success: true, count: ids.length };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// PESSOA JURÍDICA (CLIENTES / FORNECEDORES)
// ═══════════════════════════════════════════════════════
export async function getClientes() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_pessoa_juridica.findMany({
      orderBy: { no_razao_social: "asc" },
      include: { telefones: { include: { tipo: true } } },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createCliente(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_pessoa_juridica.create({
      data: {
        no_razao_social: formData.get("no_razao_social") as string,
        no_fantasia: (formData.get("no_fantasia") as string) || null,
        nu_cnpj: formData.get("nu_cnpj") as string,
        ds_endereco: (formData.get("ds_endereco") as string) || null,
        ds_bairro: (formData.get("ds_bairro") as string) || null,
        ds_cidade: (formData.get("ds_cidade") as string) || null,
        ds_uf: (formData.get("ds_uf") as string) || null,
        nu_cep: (formData.get("nu_cep") as string) || null,
        st_fornecedor: (formData.get("st_fornecedor") as string) || "N",
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function updateCliente(id: number, formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_pessoa_juridica.update({
      where: { co_seq_pessoa_juridica: id },
      data: {
        no_razao_social: formData.get("no_razao_social") as string,
        no_fantasia: (formData.get("no_fantasia") as string) || null,
        nu_cnpj: formData.get("nu_cnpj") as string,
        ds_endereco: (formData.get("ds_endereco") as string) || null,
        ds_bairro: (formData.get("ds_bairro") as string) || null,
        ds_cidade: (formData.get("ds_cidade") as string) || null,
        ds_uf: (formData.get("ds_uf") as string) || null,
        nu_cep: (formData.get("nu_cep") as string) || null,
        st_fornecedor: (formData.get("st_fornecedor") as string) || "N",
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteCliente(id: number) {
  try {
    await ensureAdmin();
    // Delete related records first to avoid FK constraint errors
    await prisma.tb_telefone.deleteMany({ where: { co_pessoa_juridica: id } });
    await prisma.rl_usuario_pessoa_juridica.deleteMany({ where: { co_pessoa_juridica: id } });
    await prisma.tb_pessoa_juridica.delete({ where: { co_seq_pessoa_juridica: id } });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteClientesBatch(ids: number[]) {
  try {
    await ensureAdmin();
    // Delete related records first for all IDs
    await prisma.tb_telefone.deleteMany({ where: { co_pessoa_juridica: { in: ids } } });
    await prisma.rl_usuario_pessoa_juridica.deleteMany({ where: { co_pessoa_juridica: { in: ids } } });
    await prisma.tb_pessoa_juridica.deleteMany({ where: { co_seq_pessoa_juridica: { in: ids } } });
    return { success: true, count: ids.length };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// USUÁRIOS
// ═══════════════════════════════════════════════════════
export async function getUsuarios() {
  try {
    await ensureAdmin();
    const data = await prisma.tb_usuario.findMany({
      take: 200,
      orderBy: { co_seq_usuario: "desc" },
      include: { pessoa: true, empresas: { include: { pessoa_juridica: true } } },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// FUNCIONÁRIOS
// ═══════════════════════════════════════════════════════
export async function getFuncionarios() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_funcionario.findMany({
      take: 200,
      orderBy: { co_seq_funcionario: "desc" },
      include: { 
        pessoa: {
          include: {
            usuarios: true
          }
        }, 
        tipo: true 
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// TIPO FUNCIONÁRIO
// ═══════════════════════════════════════════════════════
export async function getTiposFuncionario() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_tipo_funcionario.findMany({ orderBy: { ds_tipo_funcionario: "asc" } });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createTipoFuncionario(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_tipo_funcionario.create({
      data: { ds_tipo_funcionario: formData.get("ds_tipo_funcionario") as string },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// TIPO TELEFONE
// ═══════════════════════════════════════════════════════
export async function getTiposTelefone() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_tipo_telefone.findMany({ orderBy: { ds_tipo_telefone: "asc" } });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createTipoTelefone(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_tipo_telefone.create({
      data: { ds_tipo_telefone: formData.get("ds_tipo_telefone") as string },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function updateTipoTelefone(id: number, ds_tipo_telefone: string) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_tipo_telefone.update({
      where: { co_seq_tipo_telefone: id },
      data: { ds_tipo_telefone },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function deleteTipoTelefone(id: number) {
  try {
    await ensureAdmin();
    const count = await prisma.tb_telefone.count({
      where: { co_tipo_telefone: id }
    });
    if (count > 0) {
      return { success: false, error: "Existem telefones vinculados a este tipo. Exclusão bloqueada." };
    }
    await prisma.tb_tipo_telefone.delete({
      where: { co_seq_tipo_telefone: id }
    });
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// TIPO SERVIÇO
// ═══════════════════════════════════════════════════════
export async function getTiposServico() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_tipo_servico.findMany({ orderBy: { ds_tipo_servico: "asc" } });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createTipoServico(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_tipo_servico.create({
      data: { ds_tipo_servico: formData.get("ds_tipo_servico") as string },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// PERFIL
// ═══════════════════════════════════════════════════════
export async function getPerfis() {
  try {
    await ensureAdmin();
    const data = await prisma.tb_perfil.findMany({ orderBy: { ds_perfil: "asc" } });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createPerfil(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_perfil.create({
      data: { ds_perfil: formData.get("ds_perfil") as string },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// VEÍCULOS
// ═══════════════════════════════════════════════════════
export async function getVeiculos() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_veiculo.findMany({ orderBy: { co_seq_veiculo: "desc" } });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createVeiculo(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_veiculo.create({
      data: {
        ds_marca: (formData.get("ds_marca") as string) || null,
        ds_modelo: formData.get("ds_modelo") as string,
        nu_consumo: formData.get("nu_consumo") ? parseFloat(formData.get("nu_consumo") as string) : null,
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// GASOLINA
// ═══════════════════════════════════════════════════════
export async function getGasolinas() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_gasolina.findMany({ orderBy: { co_seq_gasolina: "desc" } });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createGasolina(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_gasolina.create({
      data: {
        dt_gasolina: formData.get("dt_gasolina") ? new Date(formData.get("dt_gasolina") as string) : new Date(),
        nu_valor: formData.get("nu_valor") ? parseFloat(formData.get("nu_valor") as string) : null,
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// CATEGORIAS DE PROBLEMA
// ═══════════════════════════════════════════════════════
export async function getCategorias() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_categoria_problema.findMany({ orderBy: { ds_categoria_problema: "asc" } });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createCategoria(formData: FormData) {
  try {
    await ensureAdmin();
    const data = await prisma.tb_categoria_problema.create({
      data: { ds_categoria_problema: formData.get("ds_categoria_problema") as string },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// ORDENS DE SERVIÇO (CHAMADOS)
// ═══════════════════════════════════════════════════════
export async function getOrdensDeServico(
  filterByMe?: boolean,
  filters?: {
    status?: "N" | "S" | "E" | "all";
    dataInicio?: string;
    dataFim?: string;
    techId?: number;
    ano?: number;
    page?: number;
    pageSize?: number;
    semIntervencao?: boolean;
  }
) {
  try {
    const session = await getSession();
    await ensureAuthenticated();
    let whereClause: any = { 
      st_resolvido: { not: "X" },
      dt_inicio: { gte: new Date("2025-01-01T00:00:00.000Z") }
    };

    // Filter by 'Me'
    if (filterByMe && session && session.userParams?.techId) {
       // if not admin, strictly enforce techId. If admin also uses filterByMe, we apply it.
       if (!session.userParams.isAdmin || (session.userParams.isAdmin && filterByMe === true)) {
         whereClause.OR = [
           { co_tecnico_responsavel: session.userParams.techId },
           { tecnicos_adicionais: { some: { co_funcionario: session.userParams.techId } } }
         ];
       }
    } else if (filters?.techId) {
       whereClause.OR = [
         { co_tecnico_responsavel: filters.techId },
         { tecnicos_adicionais: { some: { co_funcionario: filters.techId } } }
       ];
    }

    // Filter by Status
    if (filters?.status && filters.status !== "all") {
      whereClause.st_resolvido = filters.status;
      
      // Filtro Refinado para 'Aberto'
      if (filters.status === "N") {
        whereClause.intervencoes = { none: {} };
      }
    }

    // Filtro: só OS sem intervenção (usado pelo dashboard)
    if (filters?.semIntervencao) {
      whereClause.intervencoes = { none: {} };
    }

    // Filter by Date
    if (filters?.dataInicio || filters?.dataFim) {
      whereClause.dt_inicio = {};
      if (filters.dataInicio) {
        whereClause.dt_inicio.gte = new Date(filters.dataInicio);
      }
      if (filters.dataFim) {
        const end = new Date(filters.dataFim);
        end.setHours(23, 59, 59, 999);
        whereClause.dt_inicio.lte = end;
      }
    } else if (filters?.ano) {
      const year = Number(filters.ano);
      whereClause.dt_inicio = {
        gte: new Date(`${year}-01-01T00:00:00.000Z`),
        lte: new Date(`${year}-12-31T23:59:59.999Z`),
      };
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 150;
    const skip = (page - 1) * pageSize;

    const data = await prisma.tb_ordem_servico.findMany({
      where: whereClause,
      take: pageSize,
      skip: skip,
      orderBy: { dt_inicio: "desc" },
      include: {
        cliente: true,
        cliente_pf: true,
        tecnico: { include: { pessoa: true } },
        tipo: true,
        intervencoes: { include: { funcionario: { include: { pessoa: true } } } },
        comentarios: true,
      },
    });

    const totalCount = await prisma.tb_ordem_servico.count({ where: whereClause });

    return serializePrisma({ success: true, data, totalCount, page, totalPages: Math.ceil(totalCount / pageSize) });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function createOrdemServico(formData: FormData) {
  try {
    await ensureAuthenticated();
    const ds_problema = formData.get("ds_problema") as string;
    const co_cliente = formData.get("co_cliente") ? parseInt(formData.get("co_cliente") as string) : null;
    const co_cliente_pf = formData.get("co_cliente_pf") ? parseInt(formData.get("co_cliente_pf") as string) : null;
    const co_tecnico = formData.get("co_tecnico") ? parseInt(formData.get("co_tecnico") as string) : null;
    const co_tipo_servico = formData.get("co_tipo_servico") ? parseInt(formData.get("co_tipo_servico") as string) : null;
    const co_categoria = formData.get("co_categoria") ? parseInt(formData.get("co_categoria") as string) : null;
    const dt_limite = formData.get("dt_limite") ? new Date(formData.get("dt_limite") as string) : null;
    const dt_inicio_manual = formData.get("dt_inicio") ? new Date(formData.get("dt_inicio") as string) : new Date();
    const hr_inicio_manual = (formData.get("hr_inicio") as string) || new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

    // Server-side validation
    const missing = [];
    if (!ds_problema) missing.push("Descrição do Problema");
    if (!co_cliente && !co_cliente_pf) missing.push("Cliente");
    if (!co_tecnico) missing.push("Técnico Responsável");
    if (!co_tipo_servico) missing.push("Tipo de Serviço");
    if (!co_categoria) missing.push("Categoria do Problema");
    if (!dt_limite) missing.push("Data Limite");

    if (missing.length > 0) {
      throw new Error(`Campos obrigatórios ausentes: ${missing.join(", ")}`);
    }

    const maxOS = await prisma.tb_ordem_servico.findFirst({ orderBy: { co_seq_ordem_servico: "desc" } });
    const nextNum = (maxOS?.co_seq_ordem_servico || 0) + 1;
    const year = new Date().getFullYear();
    const nu_chamado = `${String(nextNum).padStart(4, "0")}/${year}`;

    const data = await prisma.tb_ordem_servico.create({
      data: {
        nu_chamado,
        dt_inicio: dt_inicio_manual,
        hr_inicio: hr_inicio_manual,
        ds_problema,
        ds_sugestao: (formData.get("ds_sugestao") as string) || null,
        st_resolvido: "N",
        co_cliente,
        co_cliente_pf,
        co_tecnico_responsavel: co_tecnico,
        co_tipo_servico,
        co_categoria_problema: co_categoria,
        dt_limite_atendimento: dt_limite,
      } as any,
    });

    // Agendamento vinculado (Regra do sistema legado)
    const coTecnicoAgenda = formData.get("co_tecnico_agenda");
    const dtAgenda = formData.get("dt_agenda");
    if (coTecnicoAgenda && dtAgenda) {
      await prisma.tb_agenda.create({
        data: {
          co_funcionario: parseInt(coTecnicoAgenda as string),
          co_ordem_servico: data.co_seq_ordem_servico,
          dt_agendamento: new Date(dtAgenda as string),
          ds_tarefa: `Atendimento O.S. #${nu_chamado} - ${formData.get("ds_problema")}`,
        }
      });
    }

    // Técnicos adicionais (multi-técnico)
    const tecnicosAdicionaisRaw = formData.get("tecnicos_adicionais") as string;
    if (tecnicosAdicionaisRaw) {
      try {
        const ids: number[] = JSON.parse(tecnicosAdicionaisRaw);
        if (Array.isArray(ids) && ids.length > 0) {
          await Promise.all(
            ids.map(funcId =>
              (prisma.rl_ordem_tecnico as any).create({
                data: {
                  co_ordem_servico: data.co_seq_ordem_servico,
                  co_funcionario: funcId,
                },
              })
            )
          );
        }
      } catch (_) { /* ignore parse errors */ }
    }

    // Notifica o cliente da abertura do chamado (sem bloquear a resposta).
    const session = await getSession();
    safeNotify({
      osId: data.co_seq_ordem_servico,
      kind: "created",
      summary: (ds_problema as string) || "Chamado aberto no sistema Anytime.",
      actorName: session?.userParams?.nome,
    });

    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}


export async function updateOrdemServico(id: number, formData: FormData) {
  try {
    await ensureAuthenticated();
    const st_resolvido = (formData.get("st_resolvido") as string) || undefined;
    let dt_fechamento = undefined;
    let hr_fechamento = undefined;

    if (st_resolvido === 'S') {
       dt_fechamento = new Date();
       hr_fechamento = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    }

    // Guarda o estado anterior para saber se houve mudança digna de notificação.
    const prevOs = await prisma.tb_ordem_servico.findUnique({
      where: { co_seq_ordem_servico: id },
      select: { st_resolvido: true, co_tecnico_responsavel: true, ds_sugestao: true },
    });

    const data = await prisma.tb_ordem_servico.update({
      where: { co_seq_ordem_servico: id },
      data: {
        ds_problema: (formData.get("ds_problema") as string) || undefined,
        ds_sugestao: (formData.get("ds_sugestao") as string) || undefined,
        st_resolvido,
        dt_fechamento,
        hr_fechamento,
        co_tecnico_responsavel: formData.get("co_tecnico") ? parseInt(formData.get("co_tecnico") as string) : undefined,
      } as any,
    });

    // Notificação ao cliente: resolução, reabertura ou atribuição de técnico.
    const session = await getSession();
    const newTecnico = formData.get("co_tecnico")
      ? parseInt(formData.get("co_tecnico") as string)
      : undefined;

    if (st_resolvido === "S" && prevOs?.st_resolvido !== "S") {
      const finalSummary =
        (data.ds_sugestao as string | null) ??
        "O chamado foi concluído. Qualquer dúvida, entre em contato.";
      safeNotify({
        osId: id,
        kind: "resolved",
        summary: finalSummary,
        actorName: session?.userParams?.nome,
      });
    } else if (st_resolvido === "N" && prevOs?.st_resolvido === "S") {
      safeNotify({
        osId: id,
        kind: "reopened",
        summary: "O chamado foi reaberto e será reavaliado pela equipe técnica.",
        actorName: session?.userParams?.nome,
      });
    } else if (newTecnico && newTecnico !== prevOs?.co_tecnico_responsavel) {
      safeNotify({
        osId: id,
        kind: "assigned",
        summary: "Um técnico foi designado para atender seu chamado.",
        actorName: session?.userParams?.nome,
      });
    }

    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// INTERVENÇÕES (OS POR FUNCIONÁRIO)
// ═══════════════════════════════════════════════════════
export async function createIntervencao(formData: FormData) {
  try {
    await ensureAuthenticated();
    const osId = parseInt(formData.get("co_ordem_servico") as string);
    const observacao = (formData.get("ds_observacao") as string) || "";

    const data = await prisma.tb_intervencao.create({
      data: {
        co_ordem_servico: osId,
        co_funcionario: parseInt(formData.get("co_funcionario") as string),
        co_veiculo: formData.get("co_veiculo") ? parseInt(formData.get("co_veiculo") as string) : null,
        hr_inicio: (formData.get("hr_inicio") as string) || null,
        hr_fim: (formData.get("hr_fim") as string) || null,
        ds_observacao: observacao || null,
        st_concluido: (formData.get("st_concluido") as string) || "N",
      },
    });

    // Auto-resolve: Marca a OS como resolvida ('S') imediatamente
    await prisma.tb_ordem_servico.update({
      where: { co_seq_ordem_servico: osId },
      data: { 
        st_resolvido: "S",
        dt_fechamento: new Date(),
        hr_fechamento: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
      }
    });

    const session = await getSession();
    safeNotify({
      osId,
      kind: "intervention_added",
      summary:
        observacao.trim() ||
        "Uma nova intervenção foi registrada no seu chamado e ele foi marcado como Resolvido.",
      actorName: session?.userParams?.nome,
    });

    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// TELEFONES
// ═══════════════════════════════════════════════════════
export async function createTelefone(formData: FormData) {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_telefone.create({
      data: {
        co_tipo_telefone: parseInt(formData.get("co_tipo_telefone") as string),
        co_pessoa: formData.get("co_pessoa") ? parseInt(formData.get("co_pessoa") as string) : null,
        co_pessoa_juridica: formData.get("co_pessoa_juridica") ? parseInt(formData.get("co_pessoa_juridica") as string) : null,
        nu_ddd: (formData.get("nu_ddd") as string) || null,
        nu_telefone: formData.get("nu_telefone") as string,
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getTelefones() {
  try {
    await ensureAuthenticated();
    const data = await prisma.tb_telefone.findMany({
      take: 200,
      include: { tipo: true, pessoa: true, pessoa_juridica: true },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// EXCLUIR ORDEM DE SERVIÇO (SOFT DELETE COM JUSTIFICATIVA)
// ═══════════════════════════════════════════════════════


export async function verifyUserPassword(senha: string) {
  try {
    const session = await getSession();
    if (!session?.userParams?.id) return { success: false, error: "Sessão inválida." };

    const user = await prisma.tb_usuario.findUnique({
      where: { co_seq_usuario: session.userParams.id },
    });
    if (!user) return { success: false, error: "Usuário não encontrado." };

    const hash = crypto.createHash("md5").update(senha).digest("hex");
    if (user.ds_senha !== hash) {
      return { success: false, error: "Senha incorreta." };
    }
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function softDeleteOrdemServico(
  osId: number,
  justificativa: string,
  senha: string
) {
  try {
    const session = await getSession();
    if (!session?.userParams?.id) throw new Error("Sessão inválida.");

    // Verify password
    const user = await prisma.tb_usuario.findUnique({
      where: { co_seq_usuario: session.userParams.id },
    });
    if (!user) throw new Error("Usuário não encontrado.");

    const hash = crypto.createHash("md5").update(senha).digest("hex");
    if (user.ds_senha !== hash) {
      return { success: false, error: "Senha incorreta. Verifique e tente novamente." };
    }

    if (!justificativa.trim()) {
      return { success: false, error: "A justificativa é obrigatória." };
    }

    // Find tech id from session
    const techId = session.userParams?.techId;
    if (!techId) throw new Error("Funcionário não identificado na sessão.");

    // Soft delete: mark as 'X' and record exclusion
    await prisma.$transaction([
      prisma.tb_ordem_servico.update({
        where: { co_seq_ordem_servico: osId },
        data: { st_resolvido: "X" },
      }),
      (prisma.tb_os_exclusao as any).create({
        data: {
          co_ordem_servico: osId,
          co_funcionario: techId,
          ds_justificativa: justificativa.trim(),
        },
      }),
    ]);

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function getOrdensExcluidas() {
  try {
    await ensureAdmin();
    const data = await prisma.tb_ordem_servico.findMany({
      where: { st_resolvido: "X" },
      orderBy: { dt_inicio: "desc" },
      include: {
        cliente: true,
        cliente_pf: true,
        tecnico: { include: { pessoa: true } },
        tipo: true,
        exclusao: {
          include: {
            funcionario: { include: { pessoa: true } },
          },
        },
      },
    });
    return serializePrisma({ success: true, data });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

export async function restoreOrdemServico(osId: number) {
  try {
    await ensureAdmin();
    const session = await getSession();
    if (!session?.userParams?.id) throw new Error("Sessão inválida.");

    await prisma.$transaction([
      prisma.tb_ordem_servico.update({
        where: { co_seq_ordem_servico: osId },
        data: { st_resolvido: "N" },
      }),
      (prisma.tb_os_exclusao as any).deleteMany({
        where: { co_ordem_servico: osId },
      }),
    ]);

    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// Legacy hard delete (kept for admin cleanup, but should rarely be used)
export async function deleteOrdemServico(id: number) {
  try {
    await ensureAdmin();

    await prisma.$transaction([
      prisma.tb_comentario.deleteMany({ where: { co_ordem_servico: id } }),
      prisma.tb_intervencao.deleteMany({ where: { co_ordem_servico: id } }),
      (prisma.tb_os_exclusao as any).deleteMany({ where: { co_ordem_servico: id } }),
      prisma.tb_ordem_servico.delete({ where: { co_seq_ordem_servico: id } }),
    ]);
    return { success: true };
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}

// ═══════════════════════════════════════════════════════
// RELATÓRIO GERAL (UNIFICADO)
// ═══════════════════════════════════════════════════════
export async function getRelatorioGeral(filters: {
  status?: "N" | "S" | "E" | "all";
  dataInicio?: string;
  dataFim?: string;
  techId?: number;
  clienteId?: number;
  categoriaId?: number;
}) {
  try {
    await ensureAdmin();
    const whereClause: any = { 
      st_resolvido: { not: "X" },
      dt_inicio: { gte: new Date("2025-01-01T00:00:00.000Z") }
    };

    if (filters.status && filters.status !== "all") {
      whereClause.st_resolvido = filters.status;
    }

    if (filters.techId) {
      whereClause.co_tecnico_responsavel = filters.techId;
    }

    if (filters.clienteId) {
      whereClause.OR = [
        { co_cliente: filters.clienteId },
        { co_cliente_pf: filters.clienteId }
      ];
    }

    if (filters.categoriaId) {
      whereClause.co_categoria_problema = filters.categoriaId;
    }

    if (filters.dataInicio || filters.dataFim) {
      whereClause.dt_inicio = {};
      if (filters.dataInicio) {
        whereClause.dt_inicio.gte = new Date(filters.dataInicio);
      }
      if (filters.dataFim) {
        const end = new Date(filters.dataFim);
        end.setHours(23, 59, 59, 999);
        whereClause.dt_inicio.lte = end;
      }
    }

    // 1. Fetch filtered service orders
    const ordens = await prisma.tb_ordem_servico.findMany({
      where: whereClause,
      orderBy: { dt_inicio: "desc" },
      include: {
        cliente: true,
        cliente_pf: true,
        tecnico: { include: { pessoa: true } },
        tipo: true,
        categoria: true,
        intervencoes: { include: { funcionario: { include: { pessoa: true } } } },
      },
    });

    // 2. Frequency of Problems (by Category)
    const rawProblemas = await prisma.tb_ordem_servico.groupBy({
      by: ['co_categoria_problema'],
      where: whereClause,
      _count: { _all: true },
    });

    // Enriquecer categorias
    const categorias = await prisma.tb_categoria_problema.findMany();
    const problemasFrequentes = rawProblemas.map(p => {
      const cat = categorias.find(c => c.co_seq_categoria_problema === p.co_categoria_problema);
      return {
        id: p.co_categoria_problema,
        nome: cat?.ds_categoria_problema || "Não Categorizado",
        quantidade: p._count._all
      };
    }).sort((a, b) => b.quantidade - a.quantidade);

    // 3. Technician Performance (Top Responders)
    const rawTecnicos = await prisma.tb_ordem_servico.groupBy({
      by: ['co_tecnico_responsavel'],
      where: whereClause,
      _count: { _all: true },
    });

    // Enriquecer técnicos
    const funcionarios = await prisma.tb_funcionario.findMany({ include: { pessoa: true } });
    const desempenhoTecnicos = rawTecnicos.map(t => {
      const func = funcionarios.find(f => f.co_seq_funcionario === t.co_tecnico_responsavel);
      return {
        id: t.co_tecnico_responsavel,
        nome: func?.pessoa.no_pessoa || "Desconhecido",
        quantidade: t._count._all
      };
    }).sort((a, b) => b.quantidade - a.quantidade);

    return serializePrisma({
      success: true,
      data: ordens,
      summary: {
        total: ordens.length,
        problemasFrequentes,
        desempenhoTecnicos,
        resolvidas: ordens.filter(o => o.st_resolvido === 'S').length,
        emAberto: ordens.filter(o => o.st_resolvido === 'N').length,
      }
    });
  } catch (e: any) {
    return { success: false, error: e.message };
  }
}
