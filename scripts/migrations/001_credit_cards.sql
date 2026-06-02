-- ============================================================
-- Migration 001 — Credit Cards
-- Execute: psql -U finfam -d finfam -f scripts/migrations/001_credit_cards.sql
-- ============================================================

-- 1. Tabela de cartões de crédito
CREATE TABLE IF NOT EXISTS credit_cards (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        UUID         NOT NULL,
  user_id          UUID         NOT NULL,
  name             VARCHAR(100) NOT NULL,
  bank             VARCHAR(30),
  closing_day      SMALLINT     NOT NULL CHECK (closing_day BETWEEN 1 AND 28),
  due_day          SMALLINT     NOT NULL CHECK (due_day     BETWEEN 1 AND 28),
  last_four_digits CHAR(4),
  color            VARCHAR(20)  NOT NULL DEFAULT 'gray',
  is_active        BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credit_cards_tenant ON credit_cards (tenant_id);

-- 2. Colunas novas na tabela expenses
ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS credit_card_id UUID        REFERENCES credit_cards(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS billing_year   SMALLINT,
  ADD COLUMN IF NOT EXISTS billing_month  SMALLINT;

CREATE INDEX IF NOT EXISTS idx_expenses_billing ON expenses (tenant_id, billing_year, billing_month)
  WHERE billing_year IS NOT NULL;
