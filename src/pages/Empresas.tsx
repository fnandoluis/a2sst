import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Pencil, Trash2, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { supabase, type Empresa } from '@/lib/supabase';
import { toast } from 'sonner';
import { formatCNPJ, formatPhone } from '@/lib/utils';

export function Empresas() {
  const [searchTerm, setSearchTerm] = useState('');
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    nome: '', cnpj: '', responsavel: '', telefone: '', email: '', cidade: '', uf: ''
  });

  useEffect(() => {
    fetchEmpresas();
  }, []);

  async function fetchEmpresas() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('empresas')
        .select('*')
        .order('nome');
      
      if (error) throw error;
      setEmpresas(data || []);
    } catch (error) {
      console.error('Erro ao buscar empresas:', error);
      toast.error('Erro ao carregar empresas');
    } finally {
      setLoading(false);
    }
  }

  function handleOpenDialog(empresa?: Empresa) {
    if (empresa) {
      setEditingId(empresa.id);
      setFormData({
        nome: empresa.nome,
        cnpj: empresa.cnpj || '',
        responsavel: empresa.responsavel || '',
        telefone: empresa.telefone || '',
        email: empresa.email || '',
        cidade: empresa.cidade || '',
        uf: empresa.uf || ''
      });
    } else {
      setEditingId(null);
      setFormData({ nome: '', cnpj: '', responsavel: '', telefone: '', email: '', cidade: '', uf: '' });
    }
    setOpen(true);
  }

  async function handleSubmit() {
    try {
      if (!formData.nome) return toast.error('Nome é obrigatório');

      const payload = { 
        nome: formData.nome,
        cnpj: formData.cnpj,
        responsavel: formData.responsavel,
        telefone: formData.telefone,
        email: formData.email,
        cidade: formData.cidade,
        uf: formData.uf || 'BR'
      };

      if (editingId) {
        // Update
        const { error } = await supabase
          .from('empresas')
          .update(payload)
          .eq('id', editingId);
        
        if (error) throw error;
        toast.success('Empresa atualizada com sucesso!');
      } else {
        // Create
        const { error } = await supabase
          .from('empresas')
          .insert([payload]);
        
        if (error) throw error;
        toast.success('Empresa criada com sucesso!');
      }

      setOpen(false);
      setFormData({ nome: '', cnpj: '', responsavel: '', telefone: '', email: '', cidade: '', uf: '' });
      fetchEmpresas();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao salvar empresa');
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Tem a certeza que deseja eliminar esta empresa? Todos os contratos e faturas associados também poderão ser afetados.')) return;
    
    try {
      const { error } = await supabase.from('empresas').delete().eq('id', id);
      if (error) throw error;
      toast.success('Empresa eliminada');
      fetchEmpresas();
    } catch (error) {
      toast.error('Erro ao eliminar. Verifique se existem contratos ativos.');
    }
  }

  const filteredEmpresas = empresas.filter(emp => 
    emp.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (emp.cidade && emp.cidade.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Empresas</h2>
          <p className="text-slate-500">Gerencie os seus clientes e parceiros.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}><Plus className="mr-2 h-4 w-4" /> Nova Empresa</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>{editingId ? 'Editar Empresa' : 'Registar Nova Empresa'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">Nome *</Label>
                <Input id="name" className="col-span-3" value={formData.nome} onChange={e => setFormData({...formData, nome: e.target.value})} />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="cnpj" className="text-right">CNPJ</Label>
                <Input 
                  id="cnpj" 
                  className="col-span-3" 
                  value={formData.cnpj} 
                  onChange={e => setFormData({...formData, cnpj: formatCNPJ(e.target.value)})} 
                  placeholder="00.000.000/0000-00"
                  maxLength={18}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="resp" className="text-right">Responsável</Label>
                <Input id="resp" className="col-span-3" value={formData.responsavel} onChange={e => setFormData({...formData, responsavel: e.target.value})} />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="tel" className="text-right">Telefone</Label>
                <Input 
                  id="tel" 
                  className="col-span-3" 
                  value={formData.telefone} 
                  onChange={e => setFormData({...formData, telefone: formatPhone(e.target.value)})}
                  placeholder="(00) 00000-0000"
                  maxLength={15}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="email" className="text-right">Email</Label>
                <Input id="email" type="email" className="col-span-3" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="city" className="text-right">Cidade</Label>
                <div className="col-span-3 flex gap-2">
                  <Input 
                    id="city" 
                    className="flex-1" 
                    value={formData.cidade} 
                    onChange={e => setFormData({...formData, cidade: e.target.value})} 
                    placeholder="Cidade"
                  />
                  <Input 
                    id="uf" 
                    className="w-16" 
                    value={formData.uf} 
                    onChange={e => setFormData({...formData, uf: e.target.value.toUpperCase()})} 
                    placeholder="UF" 
                    maxLength={2}
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end">
              <Button onClick={handleSubmit}>Guardar</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center py-4 bg-white p-4 rounded-lg border shadow-sm">
        <Search className="mr-2 h-4 w-4 text-slate-500" />
        <Input
          placeholder="Filtrar por nome ou cidade..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm border-none shadow-none focus-visible:ring-0"
        />
      </div>

      <div className="rounded-md border bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>CNPJ</TableHead>
              <TableHead>Contato</TableHead>
              <TableHead>Localização</TableHead>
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
            ) : filteredEmpresas.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                  Nenhuma empresa encontrada.
                </TableCell>
              </TableRow>
            ) : (
              filteredEmpresas.map((empresa) => (
                <TableRow key={empresa.id}>
                  <TableCell className="font-medium">
                    {empresa.nome}
                    <div className="text-xs text-slate-500">{empresa.email}</div>
                  </TableCell>
                  <TableCell>{empresa.cnpj || '-'}</TableCell>
                  <TableCell>
                    <div>{empresa.responsavel}</div>
                    <div className="text-xs text-slate-500">{empresa.telefone}</div>
                  </TableCell>
                  <TableCell>{empresa.cidade ? `${empresa.cidade} - ${empresa.uf || ''}` : '-'}</TableCell>
                  <TableCell>
                    <Badge variant={empresa.status === 'ativa' ? 'default' : 'secondary'}>
                      {empresa.status || 'ativa'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(empresa)}>
                      <Pencil className="h-4 w-4 text-slate-500" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600" onClick={() => handleDelete(empresa.id)}>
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
