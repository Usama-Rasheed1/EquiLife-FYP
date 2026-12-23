import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'

// Nothing in the app uses these files any more. They were kept so you can look
// through them first. To clean up, delete the files and this list.
const UNUSED = [
  'src/pages/{AdminDashboard,Gamification,GamificationImproved,Gamification_fixed,GoalProgress}.jsx',
  'src/pages/admin/community-management.jsx',
  'src/components/{ActionCard,ActivitiesChart,AdminStatCard,Card,CommunitySection,CustomExerciseModal,CustomFoodModal,GamificationTable,GoalRedirect,GoalsList,GroupItem,Navbar,ProgressChart,Sidebar,SummaryCard,WellnessChart,suggestionModal}.jsx',
]

export default [
  { ignores: ['dist', ...UNUSED] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      // Without a JSX plugin, components that are only used as tags look unused
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^([A-Z]|_)' }],
      'react-refresh/only-export-components': [
        'warn',
        { allowConstantExport: true },
      ],
    },
  },
]
