import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Faltam as variáveis de ambiente do Supabase.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Tipos para TypeScript
export type Profile = {
  id: string;
  email: string;
  role: 'admin' | 'user';
  created_at: string;
};

export type Empresa = {
  id: number;
  nome: string;
  cnpj: string | null;
  responsavel: string | null;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  cidade: string | null;
  uf: string | null;
  status: 'ativa' | 'inativa';
  criado_em: string;
};

export type Contrato = {
  id: number;
  empresa_id: number;
  descricao: string;
  valor_mensal: number;
  dia_vencimento: number;
  forma_pagamento: string | null;
  ativo: boolean;
  criado_em: string;
  // Joins
  empresas?: Empresa; 
};

export type Fatura = {
  id: number;
  contrato_id: number | null;
  competencia: string | null;
  valor: number;
  data_vencimento: string;
  data_pagamento: string | null;
  status: 'aberta' | 'paga' | 'atrasada' | 'cancelada';
  observacoes: string | null;
  criado_em: string;
  // Joins
  contratos?: Contrato & { empresas?: Empresa };
};

export type Alerta = {
  id: number;
  fatura_id: number;
  tipo_alerta: 'antes_vencimento' | 'no_vencimento' | 'atraso';
  enviado_via: string | null;
  enviado_em: string;
  // Joins
  faturas?: Fatura & { 
    contratos?: Contrato & { 
      empresas?: Empresa 
    } 
  };
};
