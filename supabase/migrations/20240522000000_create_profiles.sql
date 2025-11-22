/*
  # Criação de Perfis de Usuário e Roles

  ## Query Description: 
  Esta migração cria a tabela 'profiles' para estender a tabela 'auth.users' do Supabase.
  Ela armazena a 'role' (função) do usuário para controle de acesso.
  
  ## Metadata:
  - Schema-Category: "Structural"
  - Impact-Level: "High"
  - Requires-Backup: false
  - Reversible: true
  
  ## Structure Details:
  - Tabela: public.profiles
  - Colunas: id (FK auth.users), email, role, created_at
  - Trigger: on_auth_user_created (insere perfil automaticamente)
  
  ## Security Implications:
  - RLS Enabled
  - Policies: Admins podem ver e editar tudo. Usuários podem ver apenas seu próprio perfil.
*/

-- Criar tabela de perfis
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  email TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policy: Admins podem fazer tudo
CREATE POLICY "Admins can do everything on profiles" 
  ON public.profiles 
  FOR ALL 
  USING (auth.uid() IN (SELECT id FROM public.profiles WHERE role = 'admin'));

-- Policy: Usuários podem ver seus próprios perfis (necessário para o login inicial)
CREATE POLICY "Users can read own profile" 
  ON public.profiles 
  FOR SELECT 
  USING (auth.uid() = id);

-- Função para criar perfil automaticamente ao se registrar
CREATE OR REPLACE FUNCTION public.handle_new_user() 
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (new.id, new.email, 'user');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
