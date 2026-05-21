-- ============================================================
-- FinFam — PostgreSQL initialization
-- Executa uma vez na criação do container
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- FUNÇÃO RLS
-- ============================================================
CREATE OR REPLACE FUNCTION current_tenant_id()
RETURNS UUID AS $$
  SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::UUID
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE plan_type AS ENUM (
  'trial', 'starter', 'family', 'lifetime'
);

CREATE TYPE income_type AS ENUM (
  'fixed', 'variable'
);

CREATE TYPE payment_day_type AS ENUM (
  'fixed', 'business_day'
);

CREATE TYPE payment_method AS ENUM (
  'pix', 'credit_card', 'debit_card', 'cash',
  'meal_voucher', 'food_voucher', 'bank_transfer'
);

CREATE TYPE expense_category AS ENUM (
  'food', 'transport', 'health', 'education',
  'leisure', 'housing', 'clothing', 'subscriptions',
  'investment', 'other'
);

CREATE TYPE investment_type AS ENUM (
  'fixed_income', 'crypto', 'stocks', 'real_estate'
);

CREATE TYPE bank_name AS ENUM (
  'nubank', 'itau', 'bradesco', 'santander', 'bb',
  'caixa', 'inter', 'c6', 'xp', 'btg', 'other'
);

-- ============================================================
-- TENANTS
-- ============================================================
CREATE TABLE tenants (
  id                UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  name              VARCHAR(100) NOT NULL,
  slug              VARCHAR(50)  NOT NULL UNIQUE,
  plan              plan_type    NOT NULL DEFAULT 'trial',
  max_members       SMALLINT     NOT NULL DEFAULT 1,
  extra_members     SMALLINT     NOT NULL DEFAULT 0,
  trial_expires_at  TIMESTAMPTZ,
  plan_expires_at   TIMESTAMPTZ,
  stripe_customer_id VARCHAR(100),
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tenants_slug ON tenants(slug);

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE users (
  id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id     UUID         NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url    VARCHAR(500),
  is_owner      BOOLEAN      NOT NULL DEFAULT false,
  is_active     BOOLEAN      NOT NULL DEFAULT true,
  last_seen_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY users_tenant_isolation ON users
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_users_email     ON users(email);

-- ============================================================
-- REFRESH TOKENS
-- ============================================================
CREATE TABLE refresh_tokens (
  id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id   UUID         NOT NULL,
  token_hash  VARCHAR(255) NOT NULL UNIQUE,
  expires_at  TIMESTAMPTZ  NOT NULL,
  revoked     BOOLEAN      NOT NULL DEFAULT false,
  user_agent  VARCHAR(500),
  ip_address  INET,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE refresh_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY refresh_tokens_tenant_isolation ON refresh_tokens
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

CREATE INDEX idx_refresh_tokens_user_id    ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_tokens_expires    ON refresh_tokens(expires_at) WHERE revoked = false;

-- ============================================================
-- SALARY GROUPS
-- ============================================================
CREATE TABLE salary_groups (
  id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id   UUID         NOT NULL,
  user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description VARCHAR(200) NOT NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE salary_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY salary_groups_tenant_isolation ON salary_groups
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- ============================================================
-- SALARIES
-- ============================================================
CREATE TABLE salaries (
  id               UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id        UUID             NOT NULL,
  user_id          UUID             NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  salary_group_id  UUID             REFERENCES salary_groups(id) ON DELETE SET NULL,
  year             SMALLINT         NOT NULL,
  month            SMALLINT         NOT NULL CHECK (month BETWEEN 1 AND 12),
  amount           NUMERIC(12, 2)   NOT NULL CHECK (amount > 0),
  company          VARCHAR(200),
  income_type      income_type      NOT NULL DEFAULT 'fixed',
  payment_day      SMALLINT         CHECK (payment_day BETWEEN 1 AND 31),
  payment_day_type payment_day_type NOT NULL DEFAULT 'fixed',
  received         BOOLEAN          NOT NULL DEFAULT false,
  created_at       TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

ALTER TABLE salaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY salaries_tenant_isolation ON salaries
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

CREATE INDEX idx_salaries_tenant_user ON salaries(tenant_id, user_id);
CREATE INDEX idx_salaries_year_month  ON salaries(tenant_id, year, month);

-- ============================================================
-- INSTALLMENT GROUPS
-- ============================================================
CREATE TABLE installment_groups (
  id               UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id        UUID           NOT NULL,
  user_id          UUID           NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description      VARCHAR(300)   NOT NULL,
  total_amount     NUMERIC(12, 2) NOT NULL CHECK (total_amount > 0),
  num_installments SMALLINT       NOT NULL CHECK (num_installments >= 2),
  bank             bank_name,
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

ALTER TABLE installment_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY installment_groups_tenant_isolation ON installment_groups
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- ============================================================
-- RECURRING GROUPS
-- ============================================================
CREATE TABLE recurring_groups (
  id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id   UUID         NOT NULL,
  user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description VARCHAR(300) NOT NULL,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

ALTER TABLE recurring_groups ENABLE ROW LEVEL SECURITY;
CREATE POLICY recurring_groups_tenant_isolation ON recurring_groups
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

-- ============================================================
-- EXPENSES
-- ============================================================
CREATE TABLE expenses (
  id                   UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id            UUID             NOT NULL,
  user_id              UUID             NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  installment_group_id UUID             REFERENCES installment_groups(id) ON DELETE CASCADE,
  recurring_group_id   UUID             REFERENCES recurring_groups(id) ON DELETE CASCADE,
  installment_number   SMALLINT,
  recurring_number     SMALLINT,
  description          VARCHAR(300)     NOT NULL,
  amount               NUMERIC(12, 2)   NOT NULL CHECK (amount > 0),
  category             expense_category NOT NULL DEFAULT 'other',
  payment_method       payment_method   NOT NULL,
  bank                 bank_name,
  year                 SMALLINT         NOT NULL,
  month                SMALLINT         NOT NULL CHECK (month BETWEEN 1 AND 12),
  day                  SMALLINT         NOT NULL CHECK (day BETWEEN 1 AND 31),
  paid                 BOOLEAN          NOT NULL DEFAULT false,
  notes                TEXT,
  created_at           TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

ALTER TABLE expenses ADD COLUMN IF NOT EXISTS external_hash VARCHAR(64);

ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY expenses_tenant_isolation ON expenses
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

CREATE INDEX idx_expenses_tenant_user     ON expenses(tenant_id, user_id);
CREATE INDEX idx_expenses_year_month      ON expenses(tenant_id, year, month);
CREATE INDEX idx_expenses_category        ON expenses(tenant_id, category);
CREATE INDEX idx_expenses_unpaid          ON expenses(tenant_id, paid) WHERE paid = false;
CREATE INDEX idx_expenses_installment_grp ON expenses(installment_group_id);
CREATE INDEX idx_expenses_recurring_grp   ON expenses(recurring_group_id);
CREATE UNIQUE INDEX uniq_expense_hash ON expenses(tenant_id, external_hash)
  WHERE external_hash IS NOT NULL;

-- ============================================================
-- INVESTMENTS
-- ============================================================
CREATE TABLE investments (
  id               UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id        UUID            NOT NULL,
  user_id          UUID            NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description      VARCHAR(300)    NOT NULL,
  amount           NUMERIC(14, 2)  NOT NULL CHECK (amount > 0),
  investment_type  investment_type NOT NULL,
  annual_rate      NUMERIC(6, 4),
  crypto_coin      VARCHAR(50),
  crypto_buy_price NUMERIC(18, 8),
  crypto_quantity  NUMERIC(18, 8),
  year             SMALLINT        NOT NULL,
  month            SMALLINT        NOT NULL CHECK (month BETWEEN 1 AND 12),
  notes            TEXT,
  created_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

ALTER TABLE investments ENABLE ROW LEVEL SECURITY;
CREATE POLICY investments_tenant_isolation ON investments
  USING (tenant_id = current_tenant_id())
  WITH CHECK (tenant_id = current_tenant_id());

CREATE INDEX idx_investments_tenant_user ON investments(tenant_id, user_id);
CREATE INDEX idx_investments_year_month  ON investments(tenant_id, year, month);
CREATE INDEX idx_investments_type        ON investments(tenant_id, investment_type);

-- ============================================================
-- NOTIFICATION SETTINGS
-- ============================================================
CREATE TABLE notification_settings (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id    UUID        NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
  enabled      BOOLEAN     NOT NULL DEFAULT false,
  bot_token    VARCHAR(200),
  chat_id      VARCHAR(100),
  send_hour    SMALLINT    NOT NULL DEFAULT 8 CHECK (send_hour BETWEEN 0 AND 23),
  send_minute  SMALLINT    NOT NULL DEFAULT 0 CHECK (send_minute BETWEEN 0 AND 59),
  last_sent_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notification_schedule ON notification_settings(enabled, send_hour, send_minute);

-- ============================================================
-- TRIGGER: updated_at automático
-- ============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'users','salaries','expenses','investments','notification_settings'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at
       BEFORE UPDATE ON %s
       FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      t, t
    );
  END LOOP;
END $$;

-- ============================================================
-- SEED: Admin tenant
-- ============================================================
DO $$
DECLARE
  v_tenant_id UUID;
BEGIN
  INSERT INTO tenants (name, slug, plan, max_members)
  VALUES ('FinFam Admin', 'finfam-admin', 'lifetime', 10)
  RETURNING id INTO v_tenant_id;

  INSERT INTO users (tenant_id, name, email, password_hash, is_owner)
  VALUES (
    v_tenant_id,
    'Admin',
    'admin@finfam.app',
    -- bcrypt hash de 'FinFam@Admin2025!' — troque em produção
    '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj4oJ5xqVy6q',
    true
  );
END $$;
