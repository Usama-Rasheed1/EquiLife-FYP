/** The one list of challenges. Points and lengths always come from here, never from the client. */
const challenge = (id, badgeName, title, description, xp, totalDays) =>
  ({ id, title, description, xp_points: xp, xp, badgeName, totalDays, status: 'active' });

module.exports = [
  challenge(1, 'physical', 'Extra Workout Day', 'Add an additional workout session to your weekly routine', 50, 1),
  challenge(2, 'physical', '10K Steps Daily', 'Walk 10,000 steps every day for a week', 100, 7),
  challenge(3, 'physical', '7-Day Stretch Routine', 'Complete a stretching routine for 7 consecutive days', 75, 7),
  challenge(4, 'physical', 'No Sugar Day', 'Avoid all added sugars for one full day', 40, 1),
  challenge(5, 'physical', 'Hydration Streak', 'Drink 8 glasses of water daily for 5 days', 60, 5),
  challenge(6, 'mental', 'Meditation Streak', 'Meditate for 10 minutes daily for 7 days', 80, 7),
  challenge(7, 'mental', 'Gratitude Journaling', "Write three things you're grateful for daily for 5 days", 55, 5),
  challenge(8, 'mental', 'No Social Media Before Bed', 'Avoid social media 2 hours before bedtime for 7 days', 70, 7),
  challenge(9, 'mental', 'Deep Breathing Practice', 'Practice deep breathing exercises for 5 minutes daily for 5 days', 50, 5),
  challenge(10, 'mental', 'Digital Detox Hour', 'Spend one hour without any digital devices daily for 3 days', 45, 3),
];
