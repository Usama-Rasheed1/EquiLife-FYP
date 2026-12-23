/**
 * Severity bands by highest score in the band.
 * GHQ-12 here is scored 0-0-1-1, so its maximum is 12, not 36.
 */
const BANDS = {
  'GAD-7': [[4, 'Minimal'], [9, 'Mild'], [14, 'Moderate'], [21, 'Severe']],
  'PHQ-9': [[4, 'Minimal'], [9, 'Mild'], [14, 'Moderate'], [19, 'Moderately Severe'], [27, 'Severe']],
  'GHQ-12': [[2, 'Low'], [6, 'Moderate'], [12, 'High']],
};

const SCORE_FIELD = { 'GAD-7': 'gadScore', 'PHQ-9': 'phqScore', 'GHQ-12': 'ghqScore' };
const GOAL_TYPE = { 'GAD-7': 'gad7', 'PHQ-9': 'phq9', 'GHQ-12': 'ghq12' };
/** PHQ-9 question 9 asks about thoughts of self-harm. */
const SELF_HARM_QUESTION = { 'PHQ-9': 9 };

const severityFor = (name, score) => {
  const band = (BANDS[name] || []).find(([max]) => score <= max);
  return band ? band[1] : 'Unknown';
};

/**
 * Scores a full set of answers: { "0": optionIndex, ... }.
 * Returns null if any question is unanswered or an answer does not exist.
 */
function scoreAnswers(assessment, answers) {
  const { questions, name } = assessment;
  if (Object.keys(answers).length !== questions.length) return null;

  let totalScore = 0;
  let needsSupport = false;
  const weights = {};
  for (const [index, question] of questions.entries()) {
    const option = question.options[answers[index]];
    if (!option) return null;
    totalScore += option.weight;
    weights[index] = option.weight;
    if (question.questionOrder === SELF_HARM_QUESTION[name] && option.weight > 0) needsSupport = true;
  }
  return { totalScore, weights, needsSupport, severityLabel: severityFor(name, totalScore) };
}

module.exports = { BANDS, SCORE_FIELD, GOAL_TYPE, severityFor, scoreAnswers };
