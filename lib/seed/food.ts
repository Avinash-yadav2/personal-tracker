import type { Food, Menu, Slot } from '../types.ts';

const f = (id: string, name: string, unit: string, kcal: number, protein: number, carbs: number, fat: number, cost: number, veg = true, free = false): Food =>
  ({ id, name, unit, kcal, protein, carbs, fat, cost, veg, free });

// Approximate home-cooked values per unit. `free` foods come from the home kitchen and never count in the budget.
export const FOODS: Food[] = [
  f('roti', 'Roti', '1 medium', 105, 3.5, 21, 0.7, 0, true, true),
  f('rice', 'Rice', '1 katori cooked (140 g)', 180, 3.5, 40, 0.3, 0, true, true),
  f('dal', 'Dal', '1 katori', 115, 7, 18, 1.5, 6),
  f('rajma', 'Rajma or chole', '1 katori', 160, 8.5, 24, 3, 9),
  f('soya', 'Soya chunks', '30 g dry', 104, 15.5, 10, 0.2, 5),
  f('sabzi', 'Green sabzi', '1 katori', 110, 2.5, 12, 6, 9),
  f('aloo', 'Aloo sabzi', '1 katori', 150, 3, 26, 4, 6),
  f('salad', 'Salad', '1 small plate', 35, 1.5, 7, 0, 5),
  f('milk', 'Full cream milk', '1 glass (250 ml)', 160, 8, 12, 9, 17),
  f('curd', 'Curd', '1 katori (100 g)', 65, 3.5, 5, 3.5, 8),
  f('paneer', 'Paneer', '50 g', 145, 9, 2, 11, 21),
  f('egg', 'Boiled egg', '1 egg', 72, 6.3, 0.5, 5, 8, false),
  f('chicken', 'Chicken', '100 g cooked', 190, 26, 1, 9, 35, false),
  f('fish', 'Fish', '100 g cooked', 170, 22, 0, 9, 35, false),
  f('banana', 'Banana', '1 medium', 105, 1.3, 27, 0.4, 6),
  f('fruit', 'Seasonal fruit', '1 serving', 70, 1, 17, 0.3, 10),
  f('peanut', 'Peanuts', '1 handful (30 g)', 170, 7.7, 5, 14, 5),
  f('pbutter', 'Peanut butter', '1 tbsp (16 g)', 95, 4, 3, 8, 7),
  f('chana', 'Roasted chana', '1 handful (30 g)', 110, 6, 17, 2, 5),
  f('sattu', 'Sattu', '4 tbsp (40 g)', 160, 9, 24, 2.5, 6),
  f('jaggery', 'Jaggery', '20 g', 76, 0.1, 19, 0, 1.5),
  f('poha', 'Poha', '1 plate', 270, 5, 48, 7, 9),
  f('daliya', 'Daliya', '1 bowl', 180, 6, 36, 1.5, 5),
  f('oats', 'Oats', '40 g', 155, 5, 27, 3, 10),
  f('sprouts', 'Moong sprouts', '1 katori', 135, 9.5, 23, 0.6, 7),
  f('ghee', 'Ghee', '1 tsp', 45, 0, 0, 5, 3.5),
  f('dates', 'Dates', '3 pieces', 70, 0.6, 18, 0.1, 6),
  f('bread', 'Brown bread', '2 slices', 140, 5, 26, 2, 7),
];

export const SLOTS: { id: Slot; label: string }[] = [
  { id: 'early', label: 'After waking' }, { id: 'breakfast', label: 'Breakfast' }, { id: 'desk', label: 'Desk snack' },
  { id: 'lunch', label: 'Lunch tiffin' }, { id: 'evening', label: 'Before training' }, { id: 'dinner', label: 'Dinner' }, { id: 'night', label: 'Before bed' },
];

const m = (id: string, name: string, veg: boolean, order: number, slots: Menu['slots']): Menu => ({ id, name, veg, order, slots });
export const MENUS: Menu[] = [
  m('v1', 'Soya and sattu', true, 1, {
    early: [['chana', 1], ['jaggery', 1]], breakfast: [['daliya', 1], ['milk', 1], ['banana', 1]], desk: [['peanut', 1], ['banana', 1]],
    lunch: [['roti', 4], ['dal', 1], ['sabzi', 1]], evening: [['sattu', 1.5]], dinner: [['rice', 2], ['soya', 1.5], ['roti', 1]], night: [['milk', 1]] }),
  m('v2', 'Rajma rice', true, 2, {
    early: [['peanut', 1], ['jaggery', 1]], breakfast: [['roti', 2], ['aloo', 1], ['milk', 1]], desk: [['chana', 1], ['banana', 1]],
    lunch: [['rice', 2], ['rajma', 1.5], ['roti', 1]], evening: [['sattu', 1.5], ['banana', 1]], dinner: [['roti', 4], ['soya', 1.5]], night: [['milk', 1]] }),
  m('v3', 'Poha and sprouts', true, 3, {
    early: [['chana', 1], ['jaggery', 1]], breakfast: [['poha', 1], ['milk', 1]], desk: [['peanut', 1], ['banana', 1]],
    lunch: [['roti', 4], ['dal', 1], ['soya', 1]], evening: [['sattu', 1.5], ['banana', 1]], dinner: [['rice', 2], ['dal', 1], ['soya', 1], ['roti', 1]], night: [['milk', 1]] }),
  m('n1', 'Egg breakfast', false, 4, {
    early: [['chana', 1], ['jaggery', 1]], breakfast: [['egg', 3], ['roti', 3]], desk: [['peanut', 1], ['banana', 1]],
    lunch: [['roti', 4], ['dal', 1], ['sabzi', 1]], evening: [['sattu', 1.5], ['banana', 1]], dinner: [['rice', 2], ['soya', 1.5], ['roti', 1]], night: [['milk', 1]] }),
  m('n2', 'Egg curry night', false, 5, {
    early: [['peanut', 1], ['jaggery', 1]], breakfast: [['daliya', 1], ['milk', 1], ['banana', 1]], desk: [['chana', 1], ['banana', 1]],
    lunch: [['rice', 2], ['dal', 1], ['soya', 1], ['roti', 1]], evening: [['sattu', 1.5]], dinner: [['roti', 4], ['egg', 3], ['aloo', 0.5]], night: [['peanut', 1]] }),
  m('n3', 'Chicken night', false, 6, {
    early: [['chana', 1], ['jaggery', 1]], breakfast: [['roti', 3], ['aloo', 1], ['banana', 1]], desk: [['peanut', 1]],
    lunch: [['roti', 4], ['dal', 1], ['soya', 1]], evening: [['sattu', 1.5], ['banana', 1]], dinner: [['rice', 3], ['chicken', 1]], night: [['peanut', 1]] }),
];
