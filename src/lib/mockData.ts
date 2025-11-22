import { addDays, subDays, format } from 'date-fns';

// Mock Data for Preview Mode
export const mockEmpresas = [
  { id: 1, nome: 'Tech Solutions Lda', cnpj: '50.123.456/0001-99', responsavel: 'João Silva', cidade: 'Lisboa', uf: 'LS', status: 'ativa' },
  { id: 2, nome: 'Comércio Global SA', cnpj: '60.987.654/0001-11', responsavel: 'Maria Santos', cidade: 'Porto', uf: 'PO', status: 'ativa' },
  { id: 3, nome: 'Consultoria Rápida', cnpj: '70.555.444/0001-22', responsavel: 'Pedro Costa', cidade: 'Braga', uf: 'BR', status: 'inativa' },
];

export const mockContratos = [
  { id: 1, empresa_id: 1, empresa_nome: 'Tech Solutions Lda', descricao: 'Manutenção de Servidores', valor_mensal: 1500.00, dia_vencimento: 5, ativo: true },
  { id: 2, empresa_id: 2, empresa_nome: 'Comércio Global SA', descricao: 'Consultoria SST', valor_mensal: 2500.00, dia_vencimento: 10, ativo: true },
  { id: 3, empresa_id: 1, empresa_nome: 'Tech Solutions Lda', descricao: 'Licença de Software', valor_mensal: 300.00, dia_vencimento: 15, ativo: true },
];

export const mockFaturas = [
  { id: 101, contrato_id: 1, empresa_nome: 'Tech Solutions Lda', descricao: 'Manutenção de Servidores', valor: 1500.00, data_vencimento: subDays(new Date(), 5).toISOString(), status: 'atrasada', competencia: '2023-10-01' },
  { id: 102, contrato_id: 2, empresa_nome: 'Comércio Global SA', descricao: 'Consultoria SST', valor: 2500.00, data_vencimento: addDays(new Date(), 2).toISOString(), status: 'aberta', competencia: '2023-10-01' },
  { id: 103, contrato_id: 3, empresa_nome: 'Tech Solutions Lda', descricao: 'Licença de Software', valor: 300.00, data_vencimento: subDays(new Date(), 10).toISOString(), status: 'paga', data_pagamento: subDays(new Date(), 12).toISOString(), competencia: '2023-09-01' },
];

export const mockAlertas = [
  { id: 1, fatura_id: 101, empresa_nome: 'Tech Solutions Lda', tipo_alerta: 'atraso', enviado_em: subDays(new Date(), 1).toISOString(), mensagem: 'Fatura em atraso (5 dias)' },
  { id: 2, fatura_id: 102, empresa_nome: 'Comércio Global SA', tipo_alerta: 'antes_vencimento', enviado_em: subDays(new Date(), 0).toISOString(), mensagem: 'Fatura vence em breve' },
];
