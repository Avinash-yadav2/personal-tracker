# Heft

Your personal coach for weight gain, MCA studies, money, skills and daily routine. Next.js + MongoDB.

## Start on your laptop (about 10 minutes)

You need Node.js 22 or newer from https://nodejs.org

1. **Database (free).** Open https://www.mongodb.com/atlas and create a free cluster.
   - *Database Access*: add a user and a long password.
   - *Network Access*: add your IP. For Vercel you need `0.0.0.0/0`, so keep that password long.
   - *Connect > Drivers*: copy the connection string.
2. **Open this folder in a terminal** and run:
   ```bash
   npm install
   npm run setup
   npm run dev
   ```
   `setup` asks for the connection string and a password for opening the app.
3. Open http://localhost:3000 and sign in.

If you used the old Logbook with the same MongoDB cluster: Profile > Look and data > Copy my old data.

## Put it on your phone (free)

1. Push this folder to a **private** GitHub repository. `.env.local` is ignored on purpose. Never upload it.
2. On https://vercel.com import the repository and add the four values from `.env.local` as Environment Variables (without the outer quotes). Deploy.
3. Open the site on your phone. Android Chrome: menu > Add to Home screen. iPhone Safari: Share > Add to Home Screen.
4. In the app: Profile > Reminders > Allow notifications.
5. For alarms that ring while the app is closed: Profile > Reminders > Add reminders to my phone calendar.

## Your day with Heft

| When | Do this |
| --- | --- |
| Daily plan | On Home, tap the pencil beside Your plan to add, edit or delete items for that date. Restore suggested plan to undo the date’s customization |
| Morning | Today: tick water and first snack. Three times a week, tap Log weight |
| Meals | Tick the meal if you ate the plan. Tap its name to change amounts |
| Evening | Body > Training: type your reps. Study: start the timer |
| Night | Money: add what you spent. Write tomorrow's three tasks |
| Sunday | Progress: read "What to fix next" and change one thing |

## Change anything

Everything is edited inside the app: photo, body data, budget, routine, foods, prices, menus, exercises, subjects, units, exam dates, skills, goals and events. Deleting shows an Undo button.

## How the numbers work

- Resting burn: Mifflin-St Jeor. Daily burn: resting burn x activity.
- Extra food: weekly pace x 7700 / 7. After 4 weigh-ins over 10 or more days, the target moves by 150 to 250 kcal if your real pace is off.
- Protein: 1.7 g per kg.
- Menus are sized with rotis only, because roti and rice are not counted in your budget.
- Food values and prices are estimates. Edit prices to match your shop.
- Exam plan: every unit is placed before its own paper, and the day before a paper is kept for revision.

General fitness guidance, not medical advice.

## Exam dates

From AKTU's **revised tentative** schedule (letter 3544, 24 December 2026). Check https://aktu.ac.in for the final one and edit the dates inside each subject.

## Code map

- `lib/health.ts` calories, menus, workouts. `lib/study.ts` exam planner. `lib/today.ts` daily plan, coach, scores
- `lib/seed/` starter foods, exercises, syllabus, skills
- `lib/clean.ts` checks every value before it is saved
- `app/(app)/` screens. `app/api/` backend. `app/globals.css` design
- `npm test` runs the checks

Take a backup now and then: Profile > Look and data > Download backup.
