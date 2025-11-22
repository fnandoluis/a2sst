import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { supabase, type Profile } from '@/lib/supabase';
import { toast } from 'sonner';
import { Loader2, Shield, User, Copy, UserPlus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function Settings() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  async function fetchUsers() {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setUsers(data || []);
    } catch (error) {
      console.error(error);
      toast.error('Erro ao carregar usuários');
    } finally {
      setLoading(false);
    }
  }

  async function toggleRole(userId: string, currentRole: string) {
    if (userId === profile?.id) {
      return toast.error("Você não pode alterar seu próprio nível de acesso.");
    }

    const newRole = currentRole === 'admin' ? 'user' : 'admin';

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);

      if (error) throw error;
      
      toast.success(`Usuário atualizado para ${newRole === 'admin' ? 'Administrador' : 'Usuário Comum'}`);
      fetchUsers();
    } catch (error) {
      console.error(error);
      toast.error('Erro ao atualizar permissão');
    }
  }

  function copyInviteLink() {
    const link = `${window.location.origin}/login`;
    navigator.clipboard.writeText(link);
    toast.success("Link de registo copiado!", {
      description: "Envie este link para o novo colaborador criar a conta."
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Configurações</h2>
          <p className="text-slate-500">Gerencie usuários e permissões do sistema.</p>
        </div>
        <Button variant="outline" onClick={copyInviteLink}>
          <Copy className="mr-2 h-4 w-4" />
          Copiar Link de Registo
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Usuários do Sistema</CardTitle>
          <CardDescription>
            Controle quem tem acesso ao sistema. Administradores têm acesso total. Usuários comuns não veem o Dashboard nem esta tela.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Email</TableHead>
                <TableHead>Data Cadastro</TableHead>
                <TableHead>Função</TableHead>
                <TableHead className="text-right">Admin?</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-slate-400" />
                  </TableCell>
                </TableRow>
              ) : (
                users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">
                      {user.email}
                      {user.id === profile?.id && <span className="ml-2 text-xs text-slate-400">(Você)</span>}
                    </TableCell>
                    <TableCell>{new Date(user.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge variant={user.role === 'admin' ? 'default' : 'secondary'} className="gap-1">
                        {user.role === 'admin' ? <Shield className="h-3 w-3" /> : <User className="h-3 w-3" />}
                        {user.role === 'admin' ? 'Administrador' : 'Usuário'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Switch 
                        checked={user.role === 'admin'}
                        onCheckedChange={() => toggleRole(user.id, user.role)}
                        disabled={user.id === profile?.id}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 flex gap-3 items-start">
        <div className="bg-blue-100 p-2 rounded-full text-blue-600 mt-1">
          <UserPlus className="h-4 w-4" />
        </div>
        <div>
          <h4 className="font-medium text-blue-900">Como adicionar novos usuários?</h4>
          <p className="text-sm text-blue-800 mt-1">
            1. Copie o <strong>Link de Registo</strong> acima e envie para o colaborador.<br/>
            2. O colaborador cria a conta e entra automaticamente como <strong>Usuário Comum</strong>.<br/>
            3. Se necessário, você (Admin) volta a esta tela e ativa a opção "Admin" para dar acesso total.
          </p>
        </div>
      </div>
    </div>
  );
}
