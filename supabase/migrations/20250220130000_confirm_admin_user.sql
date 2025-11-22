/*
# Confirm Admin Email & Ensure Profile
Auto-confirms the admin@a2.com user to bypass email verification requirement and ensures admin role.

## Query Description:
This operation updates the auth.users table to set the email as confirmed for the admin user.
It also ensures the user has a profile with 'admin' role.

## Metadata:
- Schema-Category: "Data"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true
*/

-- 1. Confirmar o email do admin na tabela de autenticação
UPDATE auth.users
SET email_confirmed_at = now(),
    updated_at = now()
WHERE email = 'admin@a2.com' AND email_confirmed_at IS NULL;

-- 2. Garantir que o perfil existe e é admin
INSERT INTO public.profiles (id, email, role, created_at)
SELECT id, email, 'admin', created_at
FROM auth.users
WHERE email = 'admin@a2.com'
ON CONFLICT (id) DO UPDATE
SET role = 'admin';
