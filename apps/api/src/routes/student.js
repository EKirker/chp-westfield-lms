// @ts-check
'use strict';
const express = require('express');
const { currentUser, requireRole } = require('../http/auth');
const { dateParam, intParam } = require('../http/params');
const q = require('../queries/student');

/**
 * Endpoints the web app's LmsApi needs (see packages/shared/src/api.ts and
 * apps/web/src/shared/api/httpClient.ts). Mounted at /api.
 * @param {import('../http/auth').Db} db
 */
function studentRouter(db) {
  const r = express.Router();

  r.get('/me', async (req, res) => {
    res.json(await q.getUser(db, currentUser(req).id));
  });

  r.get('/terms', async (_req, res) => {
    res.json(await q.getTerms(db));
  });

  const students = express.Router();
  students.use(requireRole('student'));
  students.get('/profile', async (req, res) => {
    res.json(await q.getProfile(db, currentUser(req).id));
  });
  students.get('/sections', async (req, res) => {
    res.json(await q.getEnrolledSections(db, currentUser(req).id, intParam(req.query.term, 'term')));
  });
  students.get('/todos', async (req, res) => {
    res.json(await q.getTodos(db, currentUser(req).id));
  });
  students.get('/schedule', async (req, res) => {
    res.json(await q.getScheduleForDay(db, currentUser(req).id, dateParam(req.query.date, 'date')));
  });
  r.use('/me', students);

  return r;
}

module.exports = { studentRouter };
