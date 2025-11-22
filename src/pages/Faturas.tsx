import { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from '@/components/ui/badge';
import { format, parseISO } from 'date-fns';
import { CheckCircle2, AlertCircle, Clock, Loader2, Plus, Ban, Pencil, Trash2, Printer, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { supabase, type Fatura, type Contrato } from '@/lib/supabase';
import { formatCurrency, formatCNPJ } from '@/lib/utils';
import { useReactToPrint } from 'react-to-print';

export function Faturas() {
  const [faturas, setFaturas] = useState<Fatura[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Gerar/Editar Fatura State
  const [openGerar, setOpenGerar] = useState(false);
  const [activeContratos, setActiveContratos] = useState<Contrato[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [novaFatura, setNovaFatura] = useState({
    contrato_id: '',
    competencia: format(new Date(), 'yyyy-MM'),
    vencimento: '',
    valor: ''
  });

  // Estado para Impressão
  const [printFatura, setPrintFatura] = useState<Fatura | null>(null);
  const [openPrint, setOpenPrint] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Fatura-${printFatura?.id}`,
  });

  useEffect(() => {
    fetchFaturas();
  }, []);

  async function fetchFaturas() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('faturas')
        .select(`
          *,
          contratos (
            id,
            descricao,
            empresas (
              nome,
              cnpj,
              endereco,
              cidade,
              uf,
              email,
              telefone
            )
          )
        `)
        .order('data_vencimento', { ascending: true });

      if (error) throw error;
      setFaturas(data || []);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar faturas');
    } finally {
      setLoading(false);
    }
  }

  async function fetchActiveContratos() {
    try {
      const { data, error } = await supabase
        .from('contratos')
        .select('*, empresas(nome)')
        .eq('ativo', true)
        .order('criado_em', { ascending: false });

      if (error) throw error;
      setActiveContratos(data || []);
    } catch (error) {
      toast.error('Erro ao carregar contratos');
    }
  }

  // Ao abrir o modal de gerar fatura
  useEffect(() => {
    if (openGerar) {
      fetchActiveContratos();
    }
  }, [openGerar]);

  function handleOpenDialog(fatura?: Fatura) {
    if (fatura) {
      setEditingId(fatura.id);
      setNovaFatura({
        contrato_id: fatura.contrato_id?.toString() || '',
        competencia: fatura.competencia ? fatura.competencia.substring(0, 7) : format(new Date(), 'yyyy-MM'),
        vencimento: fatura.data_vencimento ? fatura.data_vencimento.split('T')[0] : '',
        valor: fatura.valor.toString()
      });
    } else {
      setEditingId(null);
      setNovaFatura({
        contrato_id: '',
        competencia: format(new Date(), 'yyyy-MM'),
        vencimento: '',
        valor: ''
      });
    }
    setOpenGerar(true);
  }

  function handleOpenPrint(fatura: Fatura) {
    setPrintFatura(fatura);
    setOpenPrint(true);
  }

  function handleContratoSelect(contratoId: string) {
    const contrato = activeContratos.find(c => c.id.toString() === contratoId);
    if (contrato) {
      // Calcular data de vencimento sugerida (mês atual + dia do contrato)
      const hoje = new Date();
      const vencimento = new Date(hoje.getFullYear(), hoje.getMonth(), contrato.dia_vencimento);
      
      // Se o dia já passou, sugere próximo mês
      if (vencimento < hoje) {
        vencimento.setMonth(vencimento.getMonth() + 1);
      }

      setNovaFatura({
        ...novaFatura,
        contrato_id: contratoId,
        valor: contrato.valor_mensal.toString(),
        vencimento: format(vencimento, 'yyyy-MM-dd')
      });
    }
  }

  async function handleSaveFatura() {
    try {
      if (!novaFatura.contrato_id || !novaFatura.valor || !novaFatura.vencimento) {
        return toast.error('Preencha todos os campos');
      }

      const payload = {
        contrato_id: parseInt(novaFatura.contrato_id),
        competencia: `${novaFatura.competencia}-01`,
        valor: parseFloat(novaFatura.valor),
        data_vencimento: novaFatura.vencimento,
        status: 'aberta'
      };

      if (editingId) {
        // Update
        const { error } = await supabase
          .from('faturas')
          .update({
            valor: payload.valor,
            data_vencimento: payload.data_vencimento,
            competencia: payload.competencia
          })
          .eq('id', editingId);

        if (error) throw error;
        toast.success('Fatura atualizada com sucesso!');
      } else {
        // Insert
        const { error } = await supabase.from('faturas').insert([payload]);
        if (error) throw error;
        toast.success('Fatura gerada com sucesso!');
      }

      setOpenGerar(false);
      fetchFaturas();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao salvar fatura');
    }
  }

  async function handlePagar(id: number) {
    try {
      const { error } = await supabase
        .from('faturas')
        .update({ 
          status: 'paga', 
          data_pagamento: new Date().toISOString() 
        })
        .eq('id', id);

      if (error) throw error;
      
      toast.success("Fatura marcada como paga!");
      fetchFaturas();
    } catch (error) {
      toast.error("Erro ao atualizar fatura");
    }
  }

  async function handleCancelar(id: number) {
    if (!confirm("Tem certeza que deseja cancelar esta fatura?")) return;

    try {
      const { error } = await supabase
        .from('faturas')
        .update({ 
          status: 'cancelada'
        })
        .eq('id', id);

      if (error) throw error;
      
      toast.success("Fatura cancelada com sucesso!");
      fetchFaturas();
    } catch (error) {
      toast.error("Erro ao cancelar fatura");
    }
  }

  async function handleExcluir(id: number) {
    if (!confirm("ATENÇÃO: Tem certeza que deseja EXCLUIR permanentemente esta fatura? Esta ação removerá o valor do dashboard.")) return;

    try {
      const { error } = await supabase
        .from('faturas')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      toast.success("Fatura excluída com sucesso!");
      fetchFaturas();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao excluir fatura");
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paga': return <Badge className="bg-green-500 hover:bg-green-600"><CheckCircle2 className="w-3 h-3 mr-1" /> Paga</Badge>;
      case 'atrasada': return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" /> Atrasada</Badge>;
      case 'cancelada': return <Badge variant="secondary" className="bg-slate-200 text-slate-600 hover:bg-slate-300"><Ban className="w-3 h-3 mr-1" /> Cancelada</Badge>;
      default: return <Badge variant="secondary" className="bg-blue-100 text-blue-800 hover:bg-blue-200"><Clock className="w-3 h-3 mr-1" /> Aberta</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Faturas</h2>
          <p className="text-slate-500">Controle de pagamentos e cobranças.</p>
        </div>
        
        <Dialog open={openGerar} onOpenChange={setOpenGerar}>
          <DialogTrigger asChild>
            <Button variant="default" onClick={() => handleOpenDialog()}>
              <Plus className="mr-2 h-4 w-4" /> Nova Fatura
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Editar Fatura' : 'Gerar Nova Fatura'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Contrato / Empresa</Label>
                <Select 
                  value={novaFatura.contrato_id} 
                  onValueChange={handleContratoSelect}
                  disabled={!!editingId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o contrato" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeContratos.map(c => (
                      <SelectItem key={c.id} value={c.id.toString()}>
                        {c.empresas?.nome} - {c.descricao} ({formatCurrency(c.valor_mensal)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Competência (Mês/Ano)</Label>
                  <Input 
                    type="month" 
                    value={novaFatura.competencia}
                    onChange={e => setNovaFatura({...novaFatura, competencia: e.target.value})}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Vencimento</Label>
                  <Input 
                    type="date" 
                    value={novaFatura.vencimento}
                    onChange={e => setNovaFatura({...novaFatura, vencimento: e.target.value})}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label>Valor (R$)</Label>
                <Input 
                  type="number" 
                  value={novaFatura.valor}
                  onChange={e => setNovaFatura({...novaFatura, valor: e.target.value})}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSaveFatura}>{editingId ? 'Atualizar' : 'Gerar Fatura'}</Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Modal de Impressão */}
        <Dialog open={openPrint} onOpenChange={setOpenPrint}>
          <DialogContent className="max-w-[800px]">
            <DialogHeader>
              <DialogTitle>Visualizar Fatura</DialogTitle>
            </DialogHeader>
            <div className="max-h-[70vh] overflow-y-auto border rounded-lg bg-white p-8 shadow-sm" ref={printRef}>
              {printFatura && (
                <div className="space-y-8 text-sm text-slate-900">
                  {/* Cabeçalho */}
                  <div className="flex justify-between items-start border-b pb-6">
                    <div>
                      <h1 className="text-2xl font-bold text-blue-700">A2 SST</h1>
                      <p className="text-slate-500 mt-1">Soluções em Saúde e Segurança do Trabalho</p>
                    </div>
                    <div className="text-right">
                      <h2 className="text-xl font-bold text-slate-900">FATURA #{printFatura.id}</h2>
                      <p className="text-slate-500">Emissão: {format(new Date(), 'dd/MM/yyyy')}</p>
                      <div className="mt-2">
                        {getStatusBadge(printFatura.status)}
                      </div>
                    </div>
                  </div>

                  {/* Dados das Partes */}
                  <div className="grid grid-cols-2 gap-8">
                    <div>
                      <h3 className="font-bold text-slate-700 mb-2 uppercase text-xs">Prestador de Serviço</h3>
                      <p className="font-semibold">A2 SST LTDA</p>
                      <p>CNPJ: 00.000.000/0001-00</p>
                      <p>Rua Exemplo, 123 - Centro</p>
                      <p>São Paulo - SP</p>
                      <p>contato@a2sst.com.br</p>
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-700 mb-2 uppercase text-xs">Tomador (Cliente)</h3>
                      <p className="font-semibold">{printFatura.contratos?.empresas?.nome}</p>
                      <p>CNPJ: {printFatura.contratos?.empresas?.cnpj ? formatCNPJ(printFatura.contratos.empresas.cnpj) : 'N/A'}</p>
                      <p>{printFatura.contratos?.empresas?.endereco || 'Endereço não cadastrado'}</p>
                      <p>
                        {printFatura.contratos?.empresas?.cidade}
                        {printFatura.contratos?.empresas?.uf && ` - ${printFatura.contratos.empresas.uf}`}
                      </p>
                      <p>{printFatura.contratos?.empresas?.email}</p>
                    </div>
                  </div>

                  {/* Detalhes do Serviço */}
                  <div>
                    <h3 className="font-bold text-slate-700 mb-3 uppercase text-xs border-b pb-1">Detalhes do Serviço</h3>
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50">
                          <TableHead className="font-bold text-slate-900">Descrição</TableHead>
                          <TableHead className="font-bold text-slate-900">Competência</TableHead>
                          <TableHead className="text-right font-bold text-slate-900">Valor</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow>
                          <TableCell>{printFatura.contratos?.descricao}</TableCell>
                          <TableCell>{printFatura.competencia ? format(parseISO(printFatura.competencia), 'MM/yyyy') : '-'}</TableCell>
                          <TableCell className="text-right font-medium">{formatCurrency(printFatura.valor)}</TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>

                  {/* Totais */}
                  <div className="flex justify-end">
                    <div className="w-1/2 bg-slate-50 p-4 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-600">Vencimento:</span>
                        <span className="font-semibold">{printFatura.data_vencimento ? format(parseISO(printFatura.data_vencimento), 'dd/MM/yyyy') : '-'}</span>
                      </div>
                      <div className="flex justify-between items-center text-lg font-bold border-t pt-2 mt-2">
                        <span>Total a Pagar:</span>
                        <span className="text-blue-700">{formatCurrency(printFatura.valor)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Rodapé */}
                  <div className="border-t pt-6 text-center text-xs text-slate-400 mt-12">
                    <p>Obrigado pela preferência!</p>
                    <p>Este documento é uma fatura de serviços e não substitui a Nota Fiscal.</p>
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setOpenPrint(false)}>Fechar</Button>
              <Button onClick={() => handlePrint && handlePrint()}>
                <Printer className="mr-2 h-4 w-4" /> Imprimir / PDF
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Serviço</TableHead>
              <TableHead>Vencimento</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto text-slate-400" />
                </TableCell>
              </TableRow>
            ) : faturas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                  Nenhuma fatura encontrada.
                </TableCell>
              </TableRow>
            ) : (
              faturas.map((fatura) => (
                <TableRow key={fatura.id}>
                  <TableCell>#{fatura.id}</TableCell>
                  <TableCell className="font-medium">{fatura.contratos?.empresas?.nome || '-'}</TableCell>
                  <TableCell>{fatura.contratos?.descricao || '-'}</TableCell>
                  <TableCell>{fatura.data_vencimento ? format(parseISO(fatura.data_vencimento), 'dd/MM/yyyy') : '-'}</TableCell>
                  <TableCell>{formatCurrency(fatura.valor)}</TableCell>
                  <TableCell>{getStatusBadge(fatura.status)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {fatura.status !== 'paga' && fatura.status !== 'cancelada' && (
                        <Button size="sm" variant="outline" className="text-green-600 hover:text-green-700 hover:bg-green-50 border-green-200 h-8" onClick={() => handlePagar(fatura.id)} title="Marcar como Paga">
                          <CheckCircle2 className="h-4 w-4" />
                        </Button>
                      )}
                      
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-blue-600 hover:text-blue-700 hover:bg-blue-50" onClick={() => handleOpenPrint(fatura)} title="Imprimir Fatura">
                        <FileText className="h-4 w-4" />
                      </Button>

                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0" onClick={() => handleOpenDialog(fatura)} title="Editar">
                        <Pencil className="h-4 w-4 text-slate-500" />
                      </Button>
                      
                      {fatura.status !== 'cancelada' && (
                        <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-orange-500 hover:text-orange-600 hover:bg-orange-50" onClick={() => handleCancelar(fatura.id)} title="Cancelar">
                          <Ban className="h-4 w-4" />
                        </Button>
                      )}

                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleExcluir(fatura.id)} title="Excluir Permanentemente">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
