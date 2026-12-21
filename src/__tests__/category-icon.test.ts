import { describe, expect, it } from 'vitest';
import { Droplets, ShoppingBag, Smartphone, Soup, Utensils, Waves } from 'lucide-react';
import { categoryIcon, fieldIcon } from '@/lib/category-icon';

describe('종류별 아이콘', () => {
  it('식당 종류와 물건 종류에 맞는 아이콘을 고른다', () => {
    expect(categoryIcon({ kind: 'restaurant', categoryKey: 'places-dining-chinese' })).toBe(Soup);
    expect(categoryIcon({ kind: 'product', categoryKey: 'products-food-water' })).toBe(Droplets);
    expect(categoryIcon({ kind: 'product', categoryKey: 'products-sports-water' })).toBe(Waves);
  });

  it('처음 보는 종류는 분야 아이콘, 분야도 모르면 기본 아이콘을 쓴다', () => {
    expect(categoryIcon({ kind: 'product', categoryKey: 'products-electronics-new' })).toBe(Smartphone);
    expect(categoryIcon({ kind: 'product' })).toBe(ShoppingBag);
    expect(categoryIcon({ kind: 'restaurant', categoryKey: 'places-new' })).toBe(Utensils);
    expect(fieldIcon({ kind: 'product', categoryKey: 'products-electronics-tvs' })).toBe(Smartphone);
  });
});
