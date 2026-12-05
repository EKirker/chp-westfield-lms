// @ts-check
'use strict';

// Kept in one place so every endpoint (and the mock in the web app) agrees on the scale.
const LETTER_CUTOFFS = /** @type {const} */ ([
  [93, 'A'],
  [90, 'A-'],
  [87, 'B+'],
  [83, 'B'],
  [80, 'B-'],
  [77, 'C+'],
  [73, 'C'],
  [70, 'C-'],
  [60, 'D'],
]);

/** @param {number} percent */
const letterFor = (percent) => LETTER_CUTOFFS.find(([min]) => percent >= min)?.[1] ?? 'F';

/** Quality points per credit. W (withdrawn) and I (incomplete) don't count toward GPA. */
const GRADE_POINTS = /** @type {Record<string, number>} */ ({
  A: 4.0,
  'A-': 3.7,
  'B+': 3.3,
  B: 3.0,
  'B-': 2.7,
  'C+': 2.3,
  C: 2.0,
  'C-': 1.7,
  'D+': 1.3,
  D: 1.0,
  'D-': 0.7,
  F: 0,
});

/**
 * @param {Array<{ finalGrade: string, creditHours: number }>} completed
 * @returns {{ cumulativeGpa: number | null, creditsEarned: number }}
 */
function gpaAndCredits(completed) {
  let points = 0;
  let attempted = 0;
  let earned = 0;
  for (const { finalGrade, creditHours } of completed) {
    if (!(finalGrade in GRADE_POINTS)) continue; // W, I
    points += GRADE_POINTS[finalGrade] * creditHours;
    attempted += creditHours;
    if (finalGrade !== 'F') earned += creditHours;
  }
  return { cumulativeGpa: attempted ? Math.round((points / attempted) * 100) / 100 : null, creditsEarned: earned };
}

module.exports = { letterFor, gpaAndCredits };
