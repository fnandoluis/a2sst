import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { Loader2, AlertTriangle, Info, ExternalLink } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export function Login() {
  const [email, setEmail] = useState('admin@a2.com');
  const [password, setPassword] = useState('a22026');
  
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [errorState, setErrorState] = useState<{type: 'error' | 'warning' | 'info', message: string, detail?: string} | null>(null);
  
  const navigate = useNavigate();
  const { session } = useAuth();

  useEffect(() => {
    if (session) {
      navigate('/');
    }
  }, [session, navigate]);

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrorState(null);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              role: 'admin' // Tenta passar metadata, mas o trigger no banco é que garante
            }
          }
        });
        
        if (error) throw error;

        if (data.user && !data.session) {
          setErrorState({
            type: 'warning',
            message: 'Conta criada, mas requer confirmação.',
            detail: 'Se estiver a usar um email fictício, vá ao painel do Supabase > Authentication > Providers > Email e desative a opção "Confirm email".'
          });
          setIsSignUp(false);
        } else {
          toast.success('Conta criada e login efetuado!');
          navigate('/');
        }

      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        
        if (error) {
          if (error.message.includes("Email not confirmed")) {
            setErrorState({
              type: 'warning',
              message: 'Email não confirmado.',
              detail: 'O Supabase está a exigir confirmação de email. Como este é um email de teste, vá ao painel do Supabase e desative "Confirm email" nas configurações de Autenticação.'
            });
            return;
          }
          
          if (error.message.includes("Invalid login credentials")) {
             if (email === 'admin@a2.com') {
                setErrorState({
                  type: 'info',
                  message: 'Conta não encontrada.',
                  detail: 'Esta conta de administrador padrão ainda não existe. Clique em "Registar Admin" abaixo para criá-la.'
                });
             } else {
                throw new Error("Email ou senha incorretos.");
             }
          } else {
            throw error;
          }
        } else {
          toast.success('Bem-vindo de volta!');
          navigate('/');
        }
      }
    } catch (error: any) {
      setErrorState({
        type: 'error',
        message: 'Erro na autenticação',
        detail: error.message
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center pb-2">
          <CardTitle className="text-2xl font-bold text-blue-700">A2 SST MicroSaaS</CardTitle>
          <CardDescription>
            {isSignUp ? 'Criar nova conta de Administrador' : 'Aceder ao Sistema'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {errorState && (
            <Alert variant={errorState.type === 'error' ? 'destructive' : 'default'} className={`mb-4 text-left ${errorState.type === 'warning' ? 'border-amber-500 bg-amber-50 text-amber-900' : ''} ${errorState.type === 'info' ? 'border-blue-500 bg-blue-50 text-blue-900' : ''}`}>
              {errorState.type === 'error' && <AlertTriangle className="h-4 w-4" />}
              {errorState.type === 'warning' && <AlertTriangle className="h-4 w-4 text-amber-600" />}
              {errorState.type === 'info' && <Info className="h-4 w-4 text-blue-600" />}
              <AlertTitle>
                {errorState.type === 'error' ? 'Erro' : errorState.type === 'warning' ? 'Atenção' : 'Informação'}
              </AlertTitle>
              <AlertDescription className="text-xs mt-1">
                <p className="font-medium mb-1">{errorState.message}</p>
                <p>{errorState.detail}</p>
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="admin@a2sst.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input 
                id="password" 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            
            <Button type="submit" className="w-full font-bold" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {isSignUp ? 'Criar Conta' : 'Entrar'}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <p className="text-slate-500 mb-2">
              {isSignUp ? 'Já tem uma conta?' : 'Ainda não tem acesso?'}
            </p>
            <Button 
              variant="outline" 
              className="w-full"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setErrorState(null);
              }}
            >
              {isSignUp ? 'Voltar para Login' : 'Registar Admin (Primeiro Acesso)'}
            </Button>
          </div>
        </CardContent>
        <CardFooter className="bg-slate-50 border-t p-4 flex flex-col gap-2 text-xs text-center text-slate-400">
          <p>Sistema de Gestão A2 SST - Versão 1.0</p>
          <a 
            href="https://supabase.com/dashboard/project/_/auth/providers" 
            target="_blank" 
            rel="noreferrer"
            className="flex items-center justify-center gap-1 text-blue-500 hover:underline"
          >
            <ExternalLink className="h-3 w-3" /> Painel Supabase (Configurações)
          </a>
        </CardFooter>
      </Card>
    </div>
  );
}
