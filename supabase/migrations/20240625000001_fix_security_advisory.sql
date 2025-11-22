/*
# Security Fix: Set search_path for handle_new_user
Sets the search_path to 'public' for the handle_new_user function to address the security advisory.

## Metadata:
- Schema-Category: "Safe"
- Impact-Level: "Low"
- Requires-Backup: false
- Reversible: true
*/

-- Fix security advisory by setting search_path explicitly
ALTER FUNCTION public.handle_new_user() SET search_path = public;
