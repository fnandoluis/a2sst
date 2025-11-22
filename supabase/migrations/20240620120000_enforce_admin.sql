/*
# Garantir Permissão de Admin
Esta migração garante que o utilizador 'admin@a2.com' tenha sempre acesso total ao sistema.

## Query Description:
1. Atualiza a função de criação de perfil para detetar este email específico.
2. Promove o utilizador caso já exista na base de dados.

## Metadata:
- Schema-Category: "Safe"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true
*/

-- 1. Atualizar a função trigger para garantir que este email seja sempre admin na criação
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (
    new.id,
    new.email,
    CASE 
      WHEN new.email = 'admin@a2.com' THEN 'admin' -- Admin Supremo
      ELSE 'user'
    END
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Caso o utilizador já tenha sido criado antes desta regra, vamos promovê-lo agora
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'admin@a2.com';
