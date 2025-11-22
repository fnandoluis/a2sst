import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Loader2, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { supabase, type Contrato, type Empresa } from '@/lib/supabase';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils';

export function Contratos() {
  const [contratos, setContratos] = useState<Contrato[]>([]);
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form
  const [formData, setFormData] = useState({
    empresa_id: '',
    descricao: '',
    valor_mensal: '',
    dia_vencimento: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const [contratosRes, empresasRes] = await Promise.all([
        supabase.from('contratos').select('*, empresas(nome)').order('criado_em', { ascending: false }),
        supabase.from('empresas').select('id, nome').order('nome')
      ]);

      if (contratosRes.error) throw contratosRes.error;
      if (empresasRes.error) throw empresasRes.error;

      setContratos(contratosRes.data || []);
      setEmpresas(empresasRes.data || []);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  }

  function handleOpenDialog(contrato?: Contrato) {
    if (contrato) {
      setEditingId(contrato.id);
      setFormData({
        empresa_id: contrato.empresa_id.toString(),
        descricao: contrato.descricao,
        valor_mensal: contrato.valor_mensal.toString(),
        dia_vencimento: contrato.dia_vencimento.toString()
      });
    } else {
      setEditingId(null);
      setFormData({ empresa_id: '', descricao: '', valor_mensal: '', dia_vencimento: '' });
    }
    setOpen(true);
  }

  async function handleSave() {
    try {
      if (!formData.empresa_id || !formData.descricao || !formData.valor_mensal) {
        return toast.error('Preencha os campos obrigatórios');
      }

      const payload = {
        empresa_id: parseInt(formData.empresa_id),
        descricao: formData.descricao,
        valor_mensal: parseFloat(formData.valor_mensal),
        dia_vencimento: parseInt(formData.dia_vencimento) || 5,
        ativo: true
      };

      if (editingId) {
        // Update
        const { error } = await supabase
          .from('contratos')
          .update(payload)
          .eq('id', editingId);
        
        if (error) throw error;
        toast.success('Contrato atualizado!');
      } else {
        // Create
        const { error } = await supabase
          .from('contratos')
          .insert([payload]);
        
        if (error) throw error;
        toast.success('Contrato criado!');
      }

      setOpen(false);
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao salvar contrato');
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Tem a certeza que deseja excluir este contrato?')) return;

    try {
      const { error } = await supabase.from('contratos').delete().eq('id', id);
      if (error) throw error;
      toast.success('Contrato excluído');
      fetchData();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao excluir contrato');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Contratos</h2>
          <p className="text-slate-500">Gestão de serviços recorrentes.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}><Plus className="mr-2 h-4 w-4" /> Novo Contrato</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Editar Contrato' : 'Criar Novo Contrato'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Empresa</Label>
                <Select 
                  value={formData.empresa_id} 
                  onValueChange={(val) => setFormData({...formData, empresa_id: val})}
                >
                  <SelectTrigger><SelectValue placeholder="Selecione a empresa" /></SelectTrigger>
                  <SelectContent>
                    {empresas.map(emp => (
                      <SelectItem key={emp.id} value={emp.id.toString()}>{emp.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>Descrição do Serviço</Label>
                <Input 
                  placeholder="Ex: Manutenção Mensal" 
                  value={formData.descricao}
                  onChange={e => setFormData({...formData, descricao: e.target.value})}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Valor (R$)</Label>
                  <Input 
                    type="number" 
                    placeholder="0.00" 
                    value={formData.valor_mensal}
                    onChange={e => setFormData({...formData, valor_mensal: e.target.value})}
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Dia Vencimento</Label>
                  <Input 
                    type="number" 
                    min="1" max="31" 
                    value={formData.dia_vencimento}
                    onChange={e => setFormData({...formData, dia_vencimento: e.target.value})}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSave}>{editingId ? 'Atualizar' : 'Criar Contrato'}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="rounded-md border bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Empresa</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Valor Mensal</TableHead>
              <TableHead>Dia Venc.</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
               <TableRow>
               <TableCell colSpan={6} className="text-center py-8">
                 <Loader2 className="h-6 w-6 animate-spin mx-auto text-slate-400" />
               </TableCell>
             </TableRow>
            ) : contratos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                  Nenhum contrato registado.
                </TableCell>
              </TableRow>
            ) : (
              contratos.map((contrato) => (
                <TableRow key={contrato.id}>
                  <TableCell className="font-medium">{contrato.empresas?.nome || 'Empresa Removida'}</TableCell>
                  <TableCell>{contrato.descricao}</TableCell>
                  <TableCell>{formatCurrency(contrato.valor_mensal)}</TableCell>
                  <TableCell>Dia {contrato.dia_vencimento}</TableCell>
                  <TableCell>
                    <Badge variant={contrato.ativo ? 'outline' : 'secondary'} className="bg-green-50 text-green-700 border-green-200">
                      {contrato.ativo ? 'Ativo' : 'Inativo'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(contrato)}>
                      <Pencil className="h-4 w-4 text-slate-500" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600" onClick={() => handleDelete(contrato.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
