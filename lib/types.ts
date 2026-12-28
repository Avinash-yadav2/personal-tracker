export type Area = 'eat' | 'train' | 'study' | 'money' | 'grow';
export type Slot = 'early' | 'breakfast' | 'desk' | 'lunch' | 'evening' | 'dinner' | 'night';

export interface Profile {
  name: string; photo: string; about: string;
  sex: 'male' | 'female'; age: number; heightCm: number;
  startWeight: number; goalWeight: number; startDate: string; pace: number; activity: number;
  vegDays: number[]; waterGoal: number; sleepGoal: number; mealTimes: Record<Slot, string>;
  place: 'home' | 'gym'; trainTime: string;
  dailyBudget: number; monthlyIncome: number;
  workDays: number[]; workStart: string; workEnd: string;
  studyTime: string; weekdayStudy: number; weekendStudy: number;
  course: string; college: string;
  reminders: boolean; remindBefore: number; theme: 'auto' | 'light' | 'dark';
}
export interface Meal { id: string; slot: Slot; foodId: string; name: string; qty: number; kcal: number; protein: number; carbs: number; fat: number; cost: number }
export interface SetLog { r: number; w: number }
export interface Day {
  date: string; meals: Meal[]; water: number;
  sleep: number | null; weight: number | null; waist: number | null; chest: number | null; arm: number | null; thigh: number | null;
  mood: number | null; note: string; done: string[]; sets: Record<string, SetLog[]>; plan: PlanEntry[] | null;
}
export interface Food { id: string; name: string; unit: string; kcal: number; protein: number; carbs: number; fat: number; cost: number; veg: boolean; free: boolean }
export interface Menu { id: string; name: string; veg: boolean; order: number; slots: Record<Slot, [string, number][]> }
export interface Habit { id: string; title: string; area: Area; time: string; days: number[]; minutes: number; remind: boolean }
export type PlanKind = 'meal' | 'train' | 'study' | 'habit' | 'event' | 'work' | 'custom';
export interface PlanFood { id: string; qty: number }
export interface PlanEntry {
  id: string; time: string; title: string; sub: string; area: Area | 'work' | 'event';
  kind: PlanKind; ref?: string; minutes: number; remind: boolean; foods?: PlanFood[];
}
export type EventType = 'event' | 'exam' | 'college' | 'work' | 'health' | 'holiday';
export interface CalEvent { id: string; title: string; date: string; time: string; endTime: string; type: EventType; note: string; repeat: 'none' | 'weekly' | 'monthly' | 'yearly' }
export interface Expense { id: string; date: string; amount: number; category: string; note: string; type: 'expense' | 'income'; fixed: boolean }
export interface Exercise { id: string; name: string; day: 'A' | 'B' | 'C' | 'D'; place: 'home' | 'gym'; sets: number; lo: number; hi: number; unit: 'reps' | 'seconds'; cue: string; order: number }
export type UnitStatus = 0 | 1 | 2;
export interface Unit { id: string; title: string; topics: string; status: UnitStatus; minutes: number }
export interface Question { id: string; text: string; ready: boolean }
export interface Subject {
  id: string; code: string; name: string; sem: number; credits: number; examDate: string; examTime: string;
  internal: number | null; target: number; result: number | null; weight: number; color: number;
  units: Unit[]; questions: Question[]; strategy: string; books: string; notes: string; lab: boolean;
}
export interface Step { id: string; title: string; how: string; doneOn: string }
export interface Track { id: string; name: string; why: string; daily: string; order: number; steps: Step[] }
export interface Goal {
  id: string; title: string; kind: 'money' | 'weight' | 'study' | 'other'; target: number; saved: number;
  start: string; deadline: string; why: string; steps: Step[]; price: number; monthlySave: number; order: number;
}
export interface Session { id: string; date: string; minutes: number; area: 'study' | 'grow'; refId: string; label: string }

export interface Items {
  foods: Food[]; menus: Menu[]; habits: Habit[]; events: CalEvent[]; expenses: Expense[]; exercises: Exercise[];
  subjects: Subject[]; tracks: Track[]; goals: Goal[]; sessions: Session[];
}
export type Kind = keyof Items;
export interface AppState extends Items { profile: Profile; days: Day[] }
