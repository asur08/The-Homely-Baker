'use client';

import { useCallback, useEffect, useState } from 'react';
import { getBusinessRepository, type BusinessRepository, type ExpenseInput } from '@/lib/repo';
import type { Expense } from '@/lib/types';
import { pushToast } from '@/components/ui/ToastStack';

export interface BusinessBook {
  ready: boolean;
  expenses: Expense[];
  costs: Record<string, number>;
  addExpense(input: ExpenseInput): Promise<boolean>;
  deleteExpense(id: string): Promise<void>;
  setCost(productId: string, costPaise: number | null): Promise<boolean>;
}

const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/** The baker's expenses and item costs, loaded once for the Money and Insights tabs. */
export function useBusinessBook(slug: string): BusinessBook {
  const [repo, setRepo] = useState<BusinessRepository | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [costs, setCosts] = useState<Record<string, number>>({});
  const [ready, setReady] = useState(false);

  const reload = useCallback(async (r: BusinessRepository) => {
    const [nextExpenses, nextCosts] = await Promise.all([r.listExpenses(slug), r.listProductCosts(slug)]);
    setExpenses(nextExpenses);
    setCosts(nextCosts);
    setReady(true);
  }, [slug]);

  useEffect(() => {
    let active = true;
    getBusinessRepository()
      .then(async (r) => {
        if (!active) return;
        setRepo(r);
        await reload(r);
      })
      .catch(() => pushToast("Couldn't load your expenses and costs", 'accent'));
    return () => {
      active = false;
    };
  }, [reload]);

  return {
    ready,
    expenses,
    costs,
    async addExpense(input) {
      if (!repo) return false;
      try {
        await repo.addExpense(slug, input);
        await reload(repo);
        pushToast('Expense saved', 'success');
        return true;
      } catch (err) {
        pushToast(message(err, "Couldn't save the expense"), 'accent');
        return false;
      }
    },
    async deleteExpense(id) {
      if (!repo) return;
      try {
        await repo.deleteExpense(slug, id);
        await reload(repo);
      } catch (err) {
        pushToast(message(err, "Couldn't remove the expense"), 'accent');
      }
    },
    async setCost(productId, costPaise) {
      if (!repo) return false;
      try {
        await repo.setProductCost(slug, productId, costPaise);
        await reload(repo);
        return true;
      } catch (err) {
        pushToast(message(err, "Couldn't save the cost"), 'accent');
        return false;
      }
    },
  };
}
