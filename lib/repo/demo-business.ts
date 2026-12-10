import type { BusinessRepository } from '@/lib/repo/business-types';
import { generateId, readStorage, writeStorage } from '@/lib/repo/demo-storage';
import { ExpenseInputSchema, ProductCostSchema } from '@/lib/schemas';
import type { Expense } from '@/lib/types';

export const expensesKey = (slug: string) => `expenses:${slug}`;
export const costsKey = (slug: string) => `costs:${slug}`;

/** Demo books, kept in this browser per shop. */
export function createDemoBusinessRepository(): BusinessRepository {
  return {
    async listExpenses(slug) {
      return readStorage<Expense[]>(expensesKey(slug), []);
    },
    async addExpense(slug, input) {
      const parsed = ExpenseInputSchema.parse(input);
      const expense: Expense = { id: generateId(), ...parsed, createdAt: new Date().toISOString() };
      writeStorage(expensesKey(slug), [expense, ...readStorage<Expense[]>(expensesKey(slug), [])]);
      return expense;
    },
    async deleteExpense(slug, expenseId) {
      writeStorage(
        expensesKey(slug),
        readStorage<Expense[]>(expensesKey(slug), []).filter((e) => e.id !== expenseId),
      );
    },
    async listProductCosts(slug) {
      return readStorage<Record<string, number>>(costsKey(slug), {});
    },
    async setProductCost(slug, productId, costPaise) {
      const costs = { ...readStorage<Record<string, number>>(costsKey(slug), {}) };
      if (costPaise === null) delete costs[productId];
      else costs[productId] = ProductCostSchema.parse(costPaise);
      writeStorage(costsKey(slug), costs);
    },
  };
}
