import { useState } from 'react';
import { createCustomFood } from '../services/nutritionService';
import { Button, Dialog, Field, Loaded, Notice } from './ui';

const OWN_FIELDS = [['calories', 'Calories (kcal)', 10000], ['protein', 'Protein (g)', 1000], ['carbs', 'Carbs (g)', 2000], ['fat', 'Fat (g)', 1000], ['grams', 'Weight of one serving (g)', 10000]];

function Form({ foods, item, onSave, onCreated }) {
  const [query, setQuery] = useState('');
  const [choice, setChoice] = useState(item?.foodId || '');
  const [adding, setAdding] = useState(false);
  const [own, setOwn] = useState({ name: '', calories: '', protein: '', carbs: '', fat: '', grams: '100' });
  const [quantity, setQuantity] = useState(String(item?.quantity || 1));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const matches = foods.filter((f) => f.name.toLowerCase().includes(query.trim().toLowerCase()));
  const food = foods.find((f) => f._id === choice);
  const set = (name) => ({ value: own[name], required: true, onChange: (e) => setOwn({ ...own, [name]: e.target.value }) });
  const calories = Math.round(Number(adding ? own.calories : food?.calories || 0) * Number(quantity || 0));

  const submit = async (e) => {
    e.preventDefault();
    if (!adding && !food) { setError('Choose a food first.'); return; }
    setBusy(true);
    setError('');
    try {
      let chosen = food;
      if (adding) {
        chosen = await createCustomFood(own);
        // Kept in the list, so trying again does not create it twice
        onCreated(chosen);
        setChoice(chosen._id);
        setAdding(false);
      }
      await onSave({ food: chosen, quantity: Number(quantity) });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {adding ? (
        <div className="space-y-4">
          <p className="text-ink-soft">Enter the values for one serving. You will find them on the package.</p>
          <Field label="Name" maxLength={100} {...set('name')} />
          <div className="grid gap-4 sm:grid-cols-2">
            {OWN_FIELDS.map(([name, label, max]) => <Field key={name} label={label} type="number" inputMode="decimal" min={name === 'grams' ? '0.1' : '0'} max={max} step="any" {...set(name)} />)}
          </div>
          <Button kind="quiet" className="-ml-4" onClick={() => setAdding(false)}>Choose from the list instead</Button>
        </div>
      ) : (
        <>
          <Field label="Search foods" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          <fieldset>
            <legend className="sr-only">Food</legend>
            <div className="max-h-60 divide-y divide-line overflow-y-auto rounded-control border border-edge">
              {matches.map((f) => (
                <label key={f._id} className="flex min-h-12 cursor-pointer items-center gap-3 px-3 py-2 hover:bg-page has-checked:bg-sky-soft has-checked:font-bold">
                  <input type="radio" name="food" className="size-5 shrink-0 accent-action" checked={choice === f._id} onChange={() => setChoice(f._id)} />
                  <span className="flex-1">{f.name}{f.isCustom && <span className="font-normal text-ink-soft"> (yours)</span>}</span>
                  <span className="text-sm font-normal text-ink-soft">{f.calories} kcal</span>
                </label>
              ))}
              {matches.length === 0 && <p className="p-4 text-ink-soft">No food matches “{query}”.</p>}
            </div>
          </fieldset>
          <Button kind="quiet" className="-ml-4" onClick={() => { setAdding(true); setOwn({ ...own, name: query }); }}>Add my own food</Button>
        </>
      )}
      <Field label="Servings" type="number" inputMode="decimal" required min="0.01" max="100" step="any" value={quantity} onChange={(e) => setQuantity(e.target.value)} hint={calories > 0 ? `${calories.toLocaleString('en')} kcal` : undefined} />
      {error && <Notice kind="bad">{error}</Notice>}
      <div className="flex justify-end pt-2"><Button type="submit" busy={busy}>{item ? 'Save change' : 'Add food'}</Button></div>
    </form>
  );
}

/** Adds a food to a meal, or swaps the one in `item` for another. */
export default function FoodDialog({ meal, item, state, onClose, onSave }) {
  return (
    <Dialog open onClose={onClose} title={item ? 'Change food' : `Add to ${meal.toLowerCase()}`}>
      <Loaded state={state} label="Loading foods" lines={5}>
        {(foods) => <Form foods={foods} item={item} onSave={onSave} onCreated={(f) => state.setData((list) => [f, ...list])} />}
      </Loaded>
    </Dialog>
  );
}
