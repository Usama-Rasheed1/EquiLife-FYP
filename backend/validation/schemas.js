const { z } = require('zod');
const GROUPS = require('../config/groups');

const id = z.string('An id is required').regex(/^[0-9a-fA-F]{24}$/, 'That id is not valid');
const params = (name) => z.object({ [name]: id });
const isRealDate = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
const date = z
  .string('Date is required')
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must look like YYYY-MM-DD')
  .refine(isRealDate, 'That date does not exist');
const num = (min, max, label) =>
  z.coerce.number(`${label} must be a number`)
    .min(min, `${label} must be at least ${min}`)
    .max(max, `${label} must be at most ${max}`);
/** Numbers that must be present: '' and null are not read as 0. */
const required = (schema, label) =>
  z.union([z.number(), z.string().trim().min(1)], `${label} is required`).pipe(schema);
const positive = (max, label) => required(num(0.01, max, label), label);
const page = (max, dflt) =>
  z.object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(max).default(dflt),
  });

/* ---------- auth ---------- */
const email = z.string('Email is required').trim().toLowerCase().max(254).pipe(z.email('Enter a valid email address'));
const otp = z.union([z.string(), z.number()], 'The code is required')
  .transform((v) => String(v).trim())
  .pipe(z.string().regex(/^\d{6}$/, 'The code is six digits'));
/** bcrypt only reads the first 72 bytes, so longer passwords are refused. */
const newPassword = z.string('Password is required')
  .min(8, 'Password must be at least 8 characters')
  .refine((v) => Buffer.byteLength(v) <= 72, 'Password must be at most 72 characters');
const anyPassword = z.string('Password is required').min(1, 'Password is required').max(200);
const fullName = z.string('Name is required').trim().min(1, 'Name is required').max(80, 'Name is too long');

const auth = {
  register: z.object({ fullName, email, password: newPassword }),
  emailOnly: z.object({ email }),
  emailAndOtp: z.object({ email, otp }),
  verifyEmail: z.object({ email, otp, password: anyPassword.optional() }),
  resetPassword: z.object({ email, otp, newPassword }),
  login: z.object({ email, password: anyPassword }),
  changePassword: z.object({ currentPassword: anyPassword, newPassword }),
};

/* ---------- profile ---------- */
const emptyToUndefined = (schema) => z.preprocess((v) => (v === '' || v === null ? undefined : v), schema.optional());
const dob = z.string().refine((v) => {
  const d = new Date(v);
  return !Number.isNaN(d.getTime()) && d < new Date() && d.getFullYear() >= 1900;
}, 'Enter a valid date of birth');
const gender = z.enum(['male', 'female'], 'Choose male or female');
const heightCm = num(50, 272, 'Height (cm)');
const weightKg = num(20, 500, 'Weight (kg)');
const photo = z
  .string()
  .max(700000, 'That photo is too large')
  .regex(/^(data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)?$/, 'Upload a PNG, JPEG, WebP or GIF image');
const profile = {
  update: z.object({
    fullName: fullName.optional(),
    gender: emptyToUndefined(gender),
    dob: z.union([dob, z.literal(''), z.null()]).optional(),
    heightCm: emptyToUndefined(heightCm),
    weightKg: emptyToUndefined(weightKg),
    profilePhoto: z.union([photo, z.null()]).optional(),
  }),
  fitness: z.object({
    weight: emptyToUndefined(weightKg),
    height: emptyToUndefined(heightCm),
    dob: emptyToUndefined(dob),
    gender: emptyToUndefined(gender),
  }),
};

/* ---------- chat ---------- */
const groupName = z.enum(GROUPS, 'That group does not exist');
const messageText = z.string('Write a message first').trim().min(1, 'Write a message first').max(2000, 'Messages can be up to 2,000 characters');
const chat = {
  create: z.object({ groupName, content: messageText }),
  list: z.object({
    groupName,
    before: id.optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
  }),
  group: z.object({ groupName }),
  send: z.object({
    groupName,
    message: messageText,
    clientTempId: z.union([z.string().max(100), z.number()]).nullish(),
  }),
};

/* ---------- assessments ---------- */
const ASSESSMENT_NAMES = ['GAD-7', 'PHQ-9', 'GHQ-12'];
const assessments = {
  ref: z.object({ assessmentId: z.string().min(1).max(60) }),
  submit: z.object({
    answers: z.record(z.string().regex(/^\d{1,2}$/, 'Answers are not valid'), z.number('Answers are not valid').int().min(0).max(20), 'Answers are required'),
  }),
  weeks: z.object({ weeks: z.coerce.number().int().min(1).max(52).default(5) }),
  suggestion: z.object({ assessmentType: z.enum(ASSESSMENT_NAMES, 'That assessment does not exist') }),
};

/* ---------- goals and challenges ---------- */
const goals = {
  start: z.object({
    goalType: z.enum(['weight', 'gad7', 'phq9', 'ghq12', 'protein', 'calories_burned'], 'That goal does not exist'),
    improvementDirection: z.enum(['increase', 'decrease']).optional(),
  }),
};
const challenge = z.object({
  challengeId: z.preprocess(
    // Older clients send the whole challenge; only its id is ever used.
    (v) => (v && typeof v === 'object' ? v.id : v),
    z.coerce.number('That challenge does not exist').int().min(1).max(1000)
  ),
});

/* ---------- food ---------- */
const mealType = z.enum(['Breakfast', 'Lunch', 'Dinner', 'Snacks'], 'Choose a meal');
const macro = (max, label) => required(num(0, max, label), label);
const food = {
  custom: z.object({
    name: z.string('Name is required').trim().min(1, 'Name is required').max(100),
    calories: macro(10000, 'Calories'),
    protein: macro(1000, 'Protein'),
    carbs: macro(2000, 'Carbs'),
    fat: macro(1000, 'Fat'),
    grams: positive(10000, 'Grams'),
  }),
  log: z.object({ date, mealType, foodId: id, quantity: positive(100, 'Quantity') }),
  quantity: z.object({ quantity: positive(100, 'Quantity') }),
  day: z.object({ date }),
  history: z.object({ range: z.enum(['week', 'month', 'year'], 'Range must be week, month or year'), date }),
};
const dietMeal = z.object({
  description: z.string().max(20000).default(''),
  carbs: z.coerce.number().min(0).max(5000).catch(0).default(0),
  fats: z.coerce.number().min(0).max(5000).catch(0).default(0),
  protein: z.coerce.number().min(0).max(5000).catch(0).default(0),
}).default({ description: '', carbs: 0, fats: 0, protein: 0 });
const diet = {
  save: z.object({ breakfast: dietMeal, lunch: dietMeal, dinner: dietMeal }),
  history: z.object({ limit: z.coerce.number().int().min(1).max(50).default(7) }),
};

/* ---------- fitness ---------- */
const exerciseType = z.enum(['continuous', 'discrete'], 'Type must be continuous or discrete');
const exerciseFields = {
  name: z.string('Name is required').trim().min(1, 'Name is required').max(100),
  type: exerciseType,
  caloriesPerMinute: num(0, 100, 'Calories per minute').nullish(),
  caloriesPerRep: num(0, 100, 'Calories per rep').nullish(),
  intensity: z.enum(['low', 'moderate', 'high']).nullish(),
  notes: z.string().max(500).nullish(),
  tags: z.array(z.string().max(40)).max(20).nullish(),
};
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const amount = (max, label) => num(0.01, max, label).nullish();
const fitness = {
  create: z.object(exerciseFields),
  update: z.object(exerciseFields).partial(),
  log: z.object({
    exerciseId: id,
    exerciseModel: z.enum(['ExercisePredefined', 'ExerciseCustom'], 'That exercise type is not valid'),
    day: z.enum(DAYS, 'Choose a day'),
    date,
    duration: amount(1440, 'Duration'),
    reps: amount(10000, 'Reps'),
  }),
  updateLog: z.object({ duration: amount(1440, 'Duration'), reps: amount(10000, 'Reps') }),
  week: z.object({ weekStart: date.optional(), date: date.optional() })
    .refine((v) => v.weekStart || v.date, 'A weekStart or date is required'),
};

/* ---------- admin ---------- */
const admin = {
  users: page(200, 50).extend({ search: z.string().trim().max(100).optional() }),
};

module.exports = {
  id, params, page, auth, profile, chat, assessments, goals, challenge, food, diet, fitness, admin, ASSESSMENT_NAMES, DAYS,
};
