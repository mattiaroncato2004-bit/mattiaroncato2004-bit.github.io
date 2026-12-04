// Figure 1 and Table 1 of "Closing the Say–Do Gap" (working paper v3): each step's name, its question, the key phrase
// of the question and its accent, and the behavioral metric that tells whether the step worked (shortened from Table 1)
export const STEPS = [
  { name: 'Frame the question', question: 'Which behavior must change, for whom, and why hasn’t it happened?', key: 'behavior', accent: 0, metric: 'Target behavior in a time window' },
  { name: 'Diagnose the barrier', question: 'What stops buyers from doing what they say they want?', key: 'stops', accent: 1, metric: 'How often the barrier appears' },
  { name: 'Position the offer', question: 'For whom, against what, and with which proof?', key: 'which proof', accent: 2, metric: 'Win rate against the alternative' },
  { name: 'Map the path', question: 'Where in the real journey is the decision made or lost?', key: 'made or lost', accent: 3, metric: 'Time to first value' },
  { name: 'Test the change', question: 'Will the change move behavior, and what will we do with the result?', key: 'the result', accent: 4, metric: 'Pre-registered primary metric' },
  { name: 'Quantify, then qualify', question: 'What happened, why, and is it worth it?', key: 'worth it', accent: 5, metric: 'The value the company keeps' },
];
export const LOOP_NOTE = 'Observed behavior from Step 6 updates the question in Step 1.';
