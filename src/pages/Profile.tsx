import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Loader2, User, Shield, Key } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export function Profile() {
  const { profile, session } = useAuth();
  const [loading, setLoading] = useState(false);
  const [passwords, setPasswords] = useState({
    newPassword: '',
    confirmPassword: ''
  });

  async function handleUpdatePassword() {
    if (passwords.newPassword !== passwords.confirmPassword) {
      return toast.error("As palavras-passe não coincidem.");
    }
    if (passwords.newPassword.length < 6) {
      return toast.error("A palavra-passe deve ter pelo menos 6 caracteres.");
    }

    try {
      setLoading(true);
      const { error } = await supabase.auth.updateUser({
        password: passwords.newPassword
      });

      if (error) throw error;
      
      toast.success("Palavra-passe atualizada com sucesso!");
      setPasswords({ newPassword: '', confirmPassword: '' });
    } catch (error: any) {
      toast.error(error.message || "Erro ao atualizar palavra-passe");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900">O Meu Perfil</h2>
        <p className="text-slate-500">Gerencie as suas informações pessoais e segurança.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Dados da Conta
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={profile?.email || ''} disabled className="bg-slate-50" />
            </div>
            <div className="space-y-2">
              <Label>Função / Cargo</Label>
              <div className="flex items-center mt-1">
                <Badge variant={profile?.role === 'admin' ? 'default' : 'secondary'} className="text-sm py-1 px-3 gap-2">
                  {profile?.role === 'admin' ? <Shield className="h-3 w-3" /> : <User className="h-3 w-3" />}
                  {profile?.role === 'admin' ? 'Administrador' : 'Colaborador'}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {profile?.role === 'admin' 
                  ? 'Tem acesso total ao sistema, incluindo Dashboard e Configurações.' 
                  : 'Tem acesso à gestão de Empresas, Contratos, Faturas e Alertas.'}
              </p>
            </div>
            <div className="space-y-2">
              <Label>ID do Utilizador</Label>
              <code className="block bg-slate-100 p-2 rounded text-xs text-slate-600 font-mono">
                {session?.user.id}
              </code>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Segurança
            </CardTitle>
            <CardDescription>Alterar a sua palavra-passe de acesso.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-pass">Nova Palavra-passe</Label>
              <Input 
                id="new-pass" 
                type="password" 
                value={passwords.newPassword}
                onChange={e => setPasswords({...passwords, newPassword: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-pass">Confirmar Palavra-passe</Label>
              <Input 
                id="confirm-pass" 
                type="password" 
                value={passwords.confirmPassword}
                onChange={e => setPasswords({...passwords, confirmPassword: e.target.value})}
              />
            </div>
            <Button onClick={handleUpdatePassword} disabled={loading || !passwords.newPassword} className="w-full">
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Atualizar Palavra-passe
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
