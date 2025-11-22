/*
  # Auto Admin Setup
  Configura a lógica para garantir que o utilizador admin@a2.com seja sempre criado como Administrador.

  ## Metadata:
  - Schema-Category: "Safe"
  - Impact-Level: "Low"
  - Requires-Backup: false
  - Reversible: true

  ## Changes:
  1. Atualiza a função trigger handle_new_user para verificar o email específico.
  2. Atualiza qualquer perfil existente com esse email para 'admin'.
*/

-- 1. Atualizar a função de trigger para novos registos
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (
    new.id,
    new.email,
    CASE 
      WHEN new.email = 'admin@a2.com' THEN 'admin' 
      ELSE 'user' 
    END
  );
  RETURN new;
END;
$$;

-- 2. Garantir que, se o utilizador já existir, ele se torna admin
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'admin@a2.com';
