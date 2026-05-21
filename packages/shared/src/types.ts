// ── Enums ─────────────────────────────────────────────────────

export type PlanType = 'trial' | 'starter' | 'family' | 'lifetime';

export type IncomeType = 'fixed' | 'variable';

export type PaymentMethod =
  | 'pix' | 'credit_card' | 'debit_card' | 'cash'
  | 'meal_voucher' | 'food_voucher' | 'bank_transfer';

export type ExpenseCategory =
  | 'food' | 'transport' | 'health' | 'education'
  | 'leisure' | 'housing' | 'clothing' | 'subscriptions'
  | 'investment' | 'other';

export type InvestmentType =
  | 'fixed_income' | 'crypto' | 'stocks' | 'real_estate';

export type BankName =
  | 'nubank' | 'itau' | 'bradesco' | 'santander' | 'bb'
  | 'caixa' | 'inter' | 'c6' | 'xp' | 'btg' | 'other';

// ── Entidades ─────────────────────────────────────────────────

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  plan: PlanType;
  maxMembers: number;
  trialExpiresAt: string | null;
  planExpiresAt: string | null;
  createdAt: string;
}

export interface User {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  isOwner: boolean;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface Expense {
  id: string;
  tenantId: string;
  userId: string;
  installmentGroupId: string | null;
  recurringGroupId: string | null;
  installmentNumber: number | null;
  recurringNumber: number | null;
  description: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  bank: BankName | null;
  year: number;
  month: number;
  day: number;
  paid: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Salary {
  id: string;
  tenantId: string;
  userId: string;
  year: number;
  month: number;
  amount: number;
  company: string | null;
  incomeType: IncomeType;
  paymentDay: number | null;
  paymentDayType: 'fixed' | 'business_day';
  received: boolean;
  createdAt: string;
}

export interface Investment {
  id: string;
  tenantId: string;
  userId: string;
  description: string;
  amount: number;
  investmentType: InvestmentType;
  annualRate: number | null;
  cryptoCoin: string | null;
  cryptoBuyPrice: number | null;
  cryptoQuantity: number | null;
  year: number;
  month: number;
  notes: string | null;
  createdAt: string;
}

// ── Auth ──────────────────────────────────────────────────────

export interface AuthResponse {
  accessToken: string;
  user: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl' | 'isOwner'>;
  tenant: Pick<Tenant, 'id' | 'name' | 'plan' | 'trialExpiresAt'>;
}

// ── Paginação ─────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
