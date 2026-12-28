import type { Exercise } from '../types.ts';

const list: Exercise[] = [];
const add = (place: Exercise['place'], day: Exercise['day'], rows: [string, number, number, number, string, ('seconds')?][]) =>
  rows.forEach(([name, sets, lo, hi, cue, unit], i) => list.push({
    id: `${place}-${day}-${i + 1}`, name, day, place, sets, lo, hi, unit: unit ?? 'reps', cue, order: i + 1 }));

add('home', 'A', [
  ['Push-up', 3, 8, 15, 'Body in one straight line, chest almost to the floor. Too hard? Put your hands on a bed or chair.'],
  ['Backpack row', 3, 10, 15, 'Fill a bag with books or bottles. Flat back, pull the bag to your stomach.'],
  ['Pike push-up', 3, 6, 12, 'Hips high, lower the top of your head in front of your hands.'],
  ['Backpack curl', 3, 10, 15, 'Elbows stay at your sides. Take three seconds to lower.'],
  ['Plank', 3, 30, 60, 'Squeeze your glutes, keep breathing, stop when your back sags.', 'seconds'],
]);
add('home', 'B', [
  ['Goblet squat with bag', 3, 12, 20, 'Hug the bag, heels down, sit between your knees.'],
  ['Split squat', 3, 8, 12, 'Per leg. Long stance, back knee travels straight down.'],
  ['Romanian deadlift with bag', 3, 12, 15, 'Push hips back, back flat, feel the back of your thighs stretch.'],
  ['Calf raise on a step', 3, 15, 25, 'Full stretch at the bottom, one-second pause at the top.'],
  ['Leg raise', 3, 8, 15, 'Lower back stays pressed to the floor.'],
]);
add('home', 'C', [
  ['Feet-raised push-up', 3, 6, 12, 'Feet on a bed or chair, same straight body line.'],
  ['One-arm bag row', 3, 8, 12, 'Per side. Free hand on a chair, elbow brushes your ribs.'],
  ['Chair dips', 3, 8, 15, 'Use a chair that cannot slide. Skip this if the front of your shoulder hurts.'],
  ['Backpack overhead press', 3, 8, 12, 'Ribs down, press straight up, do not lean back.'],
  ['Side plank', 2, 20, 45, 'Per side. Hips high, body straight.', 'seconds'],
]);
add('home', 'D', [
  ['Slow squat with bag', 3, 10, 15, 'Three seconds down, one-second pause at the bottom.'],
  ['Single-leg glute bridge', 3, 8, 15, 'Per leg. Drive through the heel, hold the top for a second.'],
  ['Reverse lunge', 3, 8, 12, 'Per leg. Step back softly, chest tall.'],
  ['Superman hold', 3, 20, 40, 'Lift chest and thighs gently, look at the floor.', 'seconds'],
  ['Bicycle crunch', 3, 12, 20, 'Per side. Slow, do not pull on your neck.'],
]);
add('gym', 'A', [
  ['Dumbbell bench press', 3, 8, 12, 'Shoulder blades pinched, lower to the side of your chest.'],
  ['Lat pulldown', 3, 8, 12, 'Pull elbows to your back pockets, no swinging.'],
  ['Seated dumbbell press', 3, 8, 12, 'Ribs down, do not lock out hard.'],
  ['Seated cable row', 3, 10, 12, 'Chest tall, pause when the handle touches you.'],
  ['Dumbbell curl', 2, 10, 15, 'Elbows still, slow on the way down.'],
]);
add('gym', 'B', [
  ['Squat', 3, 6, 10, 'Learn it with an empty bar first. Whole foot down, knees follow toes.'],
  ['Romanian deadlift', 3, 8, 12, 'Hips back, bar close to your legs, flat back.'],
  ['Leg press', 3, 10, 15, 'Lower only as far as your lower back stays on the pad.'],
  ['Standing calf raise', 3, 12, 20, 'Full stretch, one-second pause at the top.'],
  ['Plank', 3, 30, 60, 'Squeeze glutes, keep breathing.', 'seconds'],
]);
add('gym', 'C', [
  ['Incline dumbbell press', 3, 8, 12, 'Bench at about 30 degrees.'],
  ['Chest-supported row', 3, 8, 12, 'Chest stays on the pad, pull with your elbows.'],
  ['Lateral raise', 3, 12, 20, 'Light weight, lead with your elbows.'],
  ['Assisted pull-up', 3, 6, 10, 'Full hang at the bottom, chin over the bar.'],
  ['Triceps pushdown', 2, 10, 15, 'Elbows glued to your sides.'],
]);
add('gym', 'D', [
  ['Trap bar or dumbbell deadlift', 3, 6, 10, 'Brace first, then push the floor away.'],
  ['Split squat', 3, 8, 12, 'Per leg. Hold dumbbells, back knee straight down.'],
  ['Leg curl', 3, 10, 15, 'Slow lowering, no bouncing.'],
  ['Leg extension', 2, 12, 15, 'Pause for a second at the top.'],
  ['Hanging knee raise', 3, 8, 15, 'Curl your pelvis up, no swinging.'],
]);
export const EXERCISES = list;
export const DAY_NAMES = { A: 'Upper body 1', B: 'Lower body 1', C: 'Upper body 2', D: 'Lower body 2' } as const;
