
/**
 * @fileOverview Interfaces TypeScript espelhadas rigorosamente no banco PostgreSQL dbmanatus.
 * Estas interfaces garantem que o Front-end use exatamente as mesmas chaves do banco SQL.
 */

export interface TbPessoa {
  co_seq_pessoa: number;
  no_pessoa: string;
  nu_cpf?: string;
  ds_email?: string;
  dt_cadastro: string; 
  dt_nascimento?: string;
  ds_url?: string;
  ds_endereco?: string;
}

export interface TbFuncionario {
  co_seq_funcionario: number;
  co_pessoa: number;
  co_tipo_funcionario: number;
  tp_funcionario: 'E' | 'F'; 
  ds_area_atuacao?: string;
  ds_habilidades?: string;
  nu_salario_base?: number;
  co_veiculo?: number;
  st_ativo: 'S' | 'N';
}

export interface TbPessoaJuridica {
  co_seq_pessoa_juridica: number;
  no_razao_social: string;
  nu_cnpj: string;
  ds_endereco?: string;
  ds_bairro?: string;
  nu_cep?: string;
  nu_inscricao_estadual?: string;
  st_fornecedor: 'S' | 'N';
}

export interface TbOrdemServico {
  co_seq_ordem_servico: number;
  nu_chamado: string;
  dt_inicio?: string;
  hr_inicio?: string;
  ds_problema?: string;
  ds_sugestao?: string;
  co_tipo_servico?: number;
  st_resolvido: 'S' | 'N';
  co_cliente?: number; 
  co_cliente_pessoa_fisica?: number; 
  co_tecnico_responsavel?: number; 
  dt_limite_atendimento?: string;
  co_categoria_problema?: number;
  dt_hr_conclusao?: string;
}

export interface TbIntervencao {
  co_seq_intervencao: number;
  co_ordem_servico: number;
  co_funcionario: number;
  dt_intervencao: string;
  hr_inicio?: string;
  hr_fim?: string;
  nu_deslocamento?: number;
  ds_observacao?: string;
  st_concluido: 'S' | 'N';
  co_categoria_problema?: number;
}

export interface TbVeiculo {
  co_seq_veiculo: number;
  ds_marca: string;
  ds_modelo: string;
  ds_motor?: string;
  ds_ano?: string;
  nu_consumo?: string;
}

export interface TbGasolina {
  co_seq_gasolina: number;
  dt_gasolina: string;
  nu_valor: number;
}
