import type { Expense } from '@/lib/types';

export interface ExpenseInput {
  day: string;
  item: string;
  amountPaise: number;
}

/**
 * The baker's private books: expenses and what each item costs to make. Staff only, never shown
 * to customers. Demo mode keeps them in this browser; live mode runs as the signed-in baker.
 */
export interface BusinessRepository {
  listExpenses(slug: string): Promise<Expense[]>;
  /** Validates with ExpenseInputSchema. */
  addExpense(slug: string, input: ExpenseInput): Promise<Expense>;
  deleteExpense(slug: string, expenseId: string): Promise<void>;
  /** Cost to make one unit, by product id (paise). */
  listProductCosts(slug: string): Promise<Record<string, number>>;
  /** null removes the cost. */
  setProductCost(slug: string, productId: string, costPaise: number | null): Promise<void>;
}
