import { describe, expect, it } from 'vitest';
import {
  addCategory,
  categoriesError,
  categoryIdFor,
  itemCounts,
  MAX_CATEGORIES,
  moveCategory,
  resolveMove,
  visibleCategories,
} from '@/lib/menu-categories';
import type { CategoryDef, Product } from '@/lib/types';

const cats: CategoryDef[] = [
  { id: 'cakes', label: 'Cakes' },
  { id: 'bakes', label: 'Bakes & treats' },
];
const item = (id: string, category: string, active = true) => ({ id, category, active }) as unknown as Product;

describe('menu categories helpers', () => {
  it('makes simple ids from names and never reuses one', () => {
    expect(categoryIdFor('Brownies & Blondies', new Set())).toBe('brownies-blondies');
    expect(categoryIdFor('  Crème brûlée!  ', new Set())).toBe('creme-brulee');
    expect(categoryIdFor('ജാർ കേക്ക്', new Set())).toBe('category');
    expect(categoryIdFor('Cakes', new Set(['cakes', 'cakes-2']))).toBe('cakes-3');
    expect(categoryIdFor('a'.repeat(60), new Set()).length).toBeLessThanOrEqual(30);
  });

  it('adds at the end and refuses blanks, repeats and a 13th', () => {
    const r = addCategory(cats, ' Jar cakes ');
    expect('list' in r && r.list.at(-1)).toEqual({ id: 'jar-cakes', label: 'Jar cakes' });
    expect(addCategory(cats, '  ')).toEqual({ error: 'Type a name for the category' });
    expect(addCategory(cats, 'cakes')).toEqual({ error: 'There are two categories called "cakes"' });
    const full = Array.from({ length: MAX_CATEGORIES }, (_, i) => ({ id: `c${i}`, label: `Cat ${i}` }));
    expect(addCategory(full, 'One more')).toEqual({ error: 'You can have up to 12 categories' });
  });

  it('does not reuse an id that items still point at', () => {
    const r = addCategory([{ id: 'bakes', label: 'Bakes' }], 'Cakes', ['cakes']);
    expect('list' in r && r.list.at(-1)?.id).toBe('cakes-2');
  });

  it('checks names and the overall list', () => {
    expect(categoriesError(cats)).toBeNull();
    expect(categoriesError([])).toBe('Keep at least one category');
    expect(categoriesError([{ id: 'cakes', label: '' }])).toBe('Give each category a name');
    expect(categoriesError([{ id: 'cakes', label: 'x'.repeat(41) }])).toBe('Keep category names under 40 characters');
    expect(categoriesError([{ id: 'Bad Id', label: 'Cakes' }])).toBe('Category id is not valid');
  });

  it('moves up and down, and stays put at the ends', () => {
    expect(moveCategory(cats, 'bakes', -1).map((c) => c.id)).toEqual(['bakes', 'cakes']);
    expect(moveCategory(cats, 'cakes', -1)).toBe(cats);
    expect(moveCategory(cats, 'bakes', 1)).toBe(cats);
  });

  it('follows chains of moves and counts items after them', () => {
    const moves = { a: 'b', b: 'c' };
    expect(resolveMove('a', moves)).toBe('c');
    expect(resolveMove('x', moves)).toBe('x');
    expect(resolveMove('a', { a: 'b', b: 'a' })).toBe('a'); // never loops forever
    const counts = itemCounts([item('1', 'a'), item('2', 'b'), item('3', 'c'), item('4', 'cakes')], moves);
    expect(counts.get('c')).toBe(3);
    expect(counts.get('cakes')).toBe(1);
  });

  it('shows customers only categories with items on show, in the baker order', () => {
    const list = [{ id: 'bakes', label: 'Bakes' }, { id: 'empty', label: 'Empty' }, { id: 'cakes', label: 'Cakes' }, { id: 'hidden', label: 'Hidden' }];
    const products = [item('1', 'cakes'), item('2', 'bakes'), item('3', 'hidden', false)];
    expect(visibleCategories(list, products).map((c) => c.id)).toEqual(['bakes', 'cakes']);
  });
});
