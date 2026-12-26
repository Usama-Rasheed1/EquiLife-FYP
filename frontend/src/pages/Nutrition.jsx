import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Plus, Trash2 } from 'lucide-react';
import useLoad from '../hooks/useLoad';
import { useToast } from '../hooks/useToast';
import { addDays, readable, today } from '../lib/dates';
import { deleteMeal, getCustomFoods, getDay, getPredefinedFoods, logMeal, updateMeal } from '../services/nutritionService';
import FoodDialog from '../components/FoodDialog';
import DateNav from '../components/DateNav';
import { Button, ErrorState, IconButton, Loaded, Meter, PageHeader, Stepper } from '../components/ui';

const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const MACROS = [['Protein', 'totalProtein', 4], ['Carbs', 'totalCarbs', 4], ['Fat', 'totalFat', 9]];
const kcal = (items) => Math.round(items.reduce((sum, i) => sum + i.calories * i.quantity, 0));

function Totals({ log, need }) {
  const eaten = Math.round(log?.totalCalories || 0);
  const energy = MACROS.reduce((sum, [, field, perGram]) => sum + (log?.[field] || 0) * perGram, 0);
  return (
    <section aria-labelledby="totals" className="panel lg:order-last lg:sticky lg:top-8">
      <h2 id="totals" className="heading">{eaten.toLocaleString('en')} kcal eaten</h2>
      {need ? (
        <>
          <p className="mb-2 text-ink-soft">You need about {need.toLocaleString('en')} on a day with moderate exercise.</p>
          <Meter label="Calories eaten" tone="food" value={eaten} max={need} text={`${eaten} of about ${need} kcal`} />
        </>
      ) : (
        <p className="text-ink-soft"><Link className="link" to="/fitness/calculations">Add your body numbers</Link> to see how much you need.</p>
      )}
      <dl className="mt-6 space-y-4">
        {MACROS.map(([name, field, perGram]) => {
          const grams = Math.round(log?.[field] || 0);
          const share = energy ? Math.round(((log[field] * perGram) / energy) * 100) : 0;
          return (
            <div key={name}>
              <div className="mb-1.5 flex justify-between"><dt>{name}</dt><dd><strong className="tabular-nums">{grams} g</strong> <span className="text-sm text-ink-soft">{share}% of energy</span></dd></div>
              <Meter label={`${name}, share of energy`} tone="food" value={share} text={`${share}%`} />
            </div>
          );
        })}
      </dl>
    </section>
  );
}

export default function Nutrition() {
  const profile = useSelector((s) => s.user.profile);
  const toast = useToast();
  const [date, setDate] = useState(today);
  const [dialog, setDialog] = useState(null); // { meal, item? }
  const day = useLoad(() => getDay(date), date);
  const foods = useLoad(async () => {
    const [builtIn, own] = await Promise.all([getPredefinedFoods(), getCustomFoods()]);
    return [...own, ...builtIn];
  });

  const attempt = async (action, message) => {
    try {
      await action();
      if (message) toast.done(message);
      return true;
    } catch (err) {
      toast.failed(err.message);
      return false;
    } finally {
      day.reload();
    }
  };

  const save = async ({ food, quantity }) => {
    const { meal, item } = dialog;
    const same = day.data.meals[meal].find((i) => i.foodId === food._id);
    if (item && item.foodId === food._id) await updateMeal(item._id, quantity);
    else {
      // The same food twice in one meal becomes one line with a larger quantity
      if (same) await updateMeal(same._id, same.quantity + quantity);
      else await logMeal({ date, mealType: meal, foodId: food._id, quantity });
      if (item) await deleteMeal(item._id);
    }
    toast.done(item ? 'Food changed' : `${food.name} added to ${meal.toLowerCase()}`);
    setDialog(null);
    day.reload();
  };

  const isToday = date >= today();
  return (
    <>
      <PageHeader title="Food">Log what you eat. Calories and nutrients are typical values.</PageHeader>
      <div className="mb-4">
        <DateNav unit="day" label={isToday ? 'Today' : readable(date)} atEnd={isToday} onBack={() => setDate(addDays(date, -1))} onForward={() => setDate(addDays(date, 1))} onToday={() => setDate(today())} />
      </div>
      {foods.error && <ErrorState error={foods.error} onRetry={foods.reload} className="mb-4" />}

      <Loaded state={day} label="Loading your meals" lines={8}>
        {({ meals, dailyLog }) => (
          <div className="grid gap-8 lg:grid-cols-[3fr_2fr] lg:items-start">
            <Totals log={dailyLog} need={profile.dailyCalories?.moderateActivity} />
            <div className="divide-y divide-line rounded-panel border border-line bg-surface">
              {MEALS.map((meal) => (
                <section key={meal} aria-label={meal} className="px-5 py-4 sm:px-6">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="subheading">{meal}{meals[meal].length > 0 && <span className="font-normal text-ink-soft"> {kcal(meals[meal]).toLocaleString('en')} kcal</span>}</h2>
                    <Button kind="quiet" small className="-mr-3" aria-label={`Add food to ${meal.toLowerCase()}`} onClick={() => setDialog({ meal })}><Plus size={16} aria-hidden="true" />Add food</Button>
                  </div>
                  {meals[meal].length === 0 ? <p className="text-sm text-ink-soft">Nothing logged</p> : (
                    <ul className="divide-y divide-line">
                      {meals[meal].map((item) => (
                        <li key={item._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                          <div className="min-w-40 flex-1">
                            <p>{item.foodName}</p>
                            <p className="text-sm text-ink-soft">{Math.round(item.calories * item.quantity)} kcal{item.isCustom && ', your own food'}</p>
                          </div>
                          <Stepper label={item.foodName} unit="×" min={0.25} max={100} value={item.quantity} onCommit={(n) => attempt(() => updateMeal(item._id, n))} />
                          <div className="flex">
                            <Button kind="quiet" small aria-label={`Change ${item.foodName}`} onClick={() => setDialog({ meal, item })}>Change</Button>
                            <IconButton label={`Remove ${item.foodName}`} className="text-bad" onClick={() => attempt(() => deleteMeal(item._id), `${item.foodName} removed`)}><Trash2 size={18} /></IconButton>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          </div>
        )}
      </Loaded>

      {dialog && <FoodDialog meal={dialog.meal} item={dialog.item} state={foods} onClose={() => setDialog(null)} onSave={save} />}
    </>
  );
}
