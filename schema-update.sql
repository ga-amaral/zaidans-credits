-- ============================================================
-- SQL Update para AbacatePay
-- Instrução: Execute este arquivo no Painel SQL do Supabase
-- ============================================================

-- Adicionar nova coluna para salvar o PIX Copia e Cola / Chave Aleatória
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pix_code text;

-- Criar tabela de configurações do sistema para a API Key do AbacatePay e outros itens
CREATE TABLE IF NOT EXISTS public.system_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz DEFAULT now()
);

-- Ativar segurança
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

-- Politicas de segurança (Apenas leitura sem restrições ou restrito para admin)
DROP POLICY IF EXISTS "settings_admin_all" ON public.system_settings;
CREATE POLICY "settings_admin_all" ON public.system_settings
  FOR ALL USING (public.is_admin());

-- (Opcional) Aumentar ou ajustar comentários sobre a nova coluna:
-- payment_reference será o ID da transação no AbacatePay
-- pix_code armazenará o qrCode/string Pix
