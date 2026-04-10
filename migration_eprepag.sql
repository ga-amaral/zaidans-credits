-- ============================================================
-- ZAIDAN CREDITS — Migration E-Prepag Integration
-- Autor: Gabriel Amaral (https://instagram.com/sougabrielamaral)
-- Data: 09/04/2026 11:46
-- Execute no SQL Editor do painel Supabase self-hosted
-- ============================================================

-- 1. Adicionar colunas E-Prepag nos produtos
ALTER TABLE public.wcoin_products ADD COLUMN IF NOT EXISTS eprepag_opr_codigo integer;
ALTER TABLE public.wcoin_products ADD COLUMN IF NOT EXISTS eprepag_pro_codigo_pdv integer;
ALTER TABLE public.wcoin_products ADD COLUMN IF NOT EXISTS eprepag_valor_pin text;

-- 2. Renomear coluna wcoin_code para code (se existir com nome antigo)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'order_item_codes' AND column_name = 'wcoin_code'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'order_item_codes' AND column_name = 'code'
  ) THEN
    ALTER TABLE public.order_item_codes RENAME COLUMN wcoin_code TO code;
  END IF;
END$$;

-- 3. Tornar coluna code nullable (PINs são preenchidos após pagamento)
ALTER TABLE public.order_item_codes ALTER COLUMN code DROP NOT NULL;

-- 4. Adicionar colunas E-Prepag na tabela de códigos
ALTER TABLE public.order_item_codes ADD COLUMN IF NOT EXISTS serial text;
ALTER TABLE public.order_item_codes ADD COLUMN IF NOT EXISTS eprepag_pedido integer;
ALTER TABLE public.order_item_codes ADD COLUMN IF NOT EXISTS resgate_info text;

-- 5. Garantir que coluna pix_code existe em orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS pix_code text;

-- 6. Adicionar coluna de referência de pagamento se não existir
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_reference text;

-- 7. Inserir credenciais E-Prepag no system_settings
INSERT INTO public.system_settings (key, value, updated_at) VALUES
  ('eprepag_client_id', 'BERZAIDAN', now()),
  ('eprepag_client_secret', 'ETbnocjr2Dfd', now())
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();

-- 8. Limpar tabela de produtos antigos (ignora os que já têm vendas atreladas)
DELETE FROM public.wcoin_products WHERE id NOT IN (SELECT distinct product_id FROM public.order_items);

-- 9. Inserir/atualizar produtos com mapeamento E-Prepag (Exatamente como o Rei dos Coins)
INSERT INTO public.wcoin_products (name_pt, description_pt, amount_wcoin, price_brl, is_most_sold, is_active, eprepag_opr_codigo, eprepag_pro_codigo_pdv, eprepag_valor_pin)
VALUES
  ('MU Online 425 WCoins', 'Produto Digital - 425 WCoins', 425, 19.00, false, true, 34, 45, '19'),
  ('MU Online 850 WCoins', 'Produto Digital - 850 WCoins', 850, 38.00, false, true, 34, 45, '38'),
  ('MU Online 1700 WCoins', 'Produto Digital - 1700 WCoins', 1700, 76.00, true, true, 34, 45, '76'),
  ('MU Online 2550 WCoins', 'Produto Digital - 2550 WCoins', 2550, 114.00, false, true, 34, 45, '114'),
  ('MU Online 4250 WCoins', 'Produto Digital - 4250 WCoins', 4250, 190.00, false, true, 34, 45, '190'),
  ('MU Online 8500 WCoins', 'Produto Digital - 8500 WCoins', 8500, 380.00, false, true, 34, 45, '380')
ON CONFLICT DO NOTHING;

-- 10. Índice para busca rápida por payment_reference
CREATE INDEX IF NOT EXISTS idx_orders_payment_reference ON public.orders (payment_reference);
