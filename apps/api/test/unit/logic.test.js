'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig } = require('../../src/config');
const { gpaAndCredits, letterFor } = require('../../src/queries/grading');
const { dateParam, intParam } = require('../../src/http/params');
const { pickTerm } = require('../../src/queries/student');

describe('config', () => {
  it('refuses to run demo sign-in in production', () => {
    assert.throws(() => loadConfig({ NODE_ENV: 'production' }), /must never run in production/);
  });
  it('refuses unknown sign-in modes and bad ports', () => {
    assert.throws(() => loadConfig({ AUTH_MODE: 'sso' }), /not supported yet/);
    assert.throws(() => loadConfig({ PORT: 'abc' }), /PORT/);
  });
  it('has safe defaults for development', () => {
    assert.deepEqual(loadConfig({}), { port: 4000, devUserEmail: 'jellis@example.edu' });
  });
});

describe('grading', () => {
  it('maps percentages to letters at the cutoffs', () => {
    assert.equal(letterFor(93), 'A');
    assert.equal(letterFor(92.4), 'A-');
    assert.equal(letterFor(86.1), 'B');
    assert.equal(letterFor(59.9), 'F');
  });
  it('computes GPA and earned credits; W and I do not count', () => {
    const r = gpaAndCredits([
      { finalGrade: 'A', creditHours: 4 },
      { finalGrade: 'B+', creditHours: 4 },
      { finalGrade: 'A-', creditHours: 3 },
      { finalGrade: 'A', creditHours: 3 },
      { finalGrade: 'W', creditHours: 3 },
    ]);
    assert.deepEqual(r, { cumulativeGpa: 3.74, creditsEarned: 14 });
  });
  it('counts F toward GPA but not toward credits earned', () => {
    assert.deepEqual(
      gpaAndCredits([
        { finalGrade: 'A', creditHours: 3 },
        { finalGrade: 'F', creditHours: 3 },
      ]),
      { cumulativeGpa: 2, creditsEarned: 3 },
    );
  });
  it('has no GPA before any graded course', () => {
    assert.deepEqual(gpaAndCredits([]), { cumulativeGpa: null, creditsEarned: 0 });
  });
});

describe('parameters', () => {
  it('accepts valid values', () => {
    assert.equal(intParam('2', 'term'), 2);
    assert.equal(dateParam('2026-12-04', 'date'), '2026-12-04');
    assert.equal(dateParam('2028-02-29', 'date'), '2028-02-29');
  });
  it('rejects anything else', () => {
    for (const v of [undefined, '', '0', '01', '1.5', '1e3', ' 1', ['1']]) assert.throws(() => intParam(v, 'term'));
    for (const v of [undefined, '2026-2-4', '2027-02-29', '2026-12-04T00:00', ['2026-12-04']])
      assert.throws(() => dateParam(v, 'date'));
  });
});

describe('pickTerm', () => {
  const terms = [
    { termId: 3, name: 'Spring 2027', startDate: '2027-01-25', endDate: '2027-05-14' },
    { termId: 2, name: 'Fall 2026', startDate: '2026-08-31', endDate: '2026-12-18' },
    { termId: 1, name: 'Spring 2026', startDate: '2026-01-26', endDate: '2026-05-15' },
  ];
  it('matches the web app rule', () => {
    assert.equal(pickTerm(terms, '2026-12-04').termId, 2);
    assert.equal(pickTerm(terms, '2026-12-28').termId, 2);
    assert.equal(pickTerm(terms, '2025-01-01').termId, 1);
    assert.equal(pickTerm([], '2026-12-04'), null);
  });
});
