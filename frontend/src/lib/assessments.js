/** What each result means in plain words, by the level the server returns. */
const MEANING = {
  'GAD-7': {
    Minimal: 'Your answers show few signs of anxiety.',
    Mild: 'Your answers show some signs of anxiety. Looking after yourself may help.',
    Moderate: 'Your answers show a fair amount of anxiety. Consider talking to a doctor or counsellor.',
    Severe: 'Your answers show a lot of anxiety. We recommend talking to a mental health professional.',
  },
  'PHQ-9': {
    Minimal: 'Your answers show few signs of low mood.',
    Mild: 'Your answers show some signs of low mood. Looking after yourself may help.',
    Moderate: 'Your answers show a fair amount of low mood. Consider talking to a doctor or counsellor.',
    'Moderately Severe': 'Your answers show strong signs of low mood. We recommend talking to a mental health professional.',
    Severe: 'Your answers show very strong signs of low mood. Please talk to a mental health professional as soon as you can.',
  },
  'GHQ-12': {
    Low: 'Your answers show little distress.',
    Moderate: 'Your answers show some distress. Looking after yourself may help, and so can talking to someone.',
    High: 'Your answers show a lot of distress. We recommend talking to a mental health professional.',
  },
};
export const meaningOf = (name, level) => MEANING[name]?.[level] || '';

const GENERAL = {
  light: 'Keep doing what works for you. Regular sleep, some movement each day and time with people you like all help.',
  some: 'Small steps can help: a short walk, slow breathing for a few minutes, a regular bedtime. Tell someone you trust how you have been.',
  strong: 'You do not have to sort this out alone. A doctor or counsellor can talk through what might help. Until then, keep days simple and stay in touch with someone you trust.',
};
/** Used when the AI service cannot be reached. */
export function generalAdvice(level) {
  if (['Minimal', 'Low'].includes(level)) return GENERAL.light;
  return level === 'Mild' || level === 'Moderate' ? GENERAL.some : GENERAL.strong;
}

/** The server allows one of each check-in a day, counted in UTC. */
export const isTodayOnServer = (date) => Boolean(date) && new Date(date).toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10);
