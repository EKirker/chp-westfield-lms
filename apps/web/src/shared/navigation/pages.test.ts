import { describe, expect, it } from 'vitest';
import { coursePath, HIDEABLE_PAGES, navPagesFor, PAGES, pathTo } from './pages';

describe('page registry', () => {
  it('has unique ids and paths', () => {
    expect(new Set(PAGES.map((p) => p.id)).size).toBe(PAGES.length);
    expect(new Set(PAGES.map((p) => p.path)).size).toBe(PAGES.length);
  });

  it('lists hideable pages in the order the user asked for', () => {
    expect(HIDEABLE_PAGES.map((p) => p.nav?.hideable?.label)).toEqual([
      'Schedule',
      'Grades',
      'To Do',
      'My Westfield',
      'Degree Evaluation',
    ]);
  });

  it('never lets Home be hidden', () => {
    expect(HIDEABLE_PAGES.some((p) => p.id === 'home')).toBe(false);
  });

  it('shows student-only pages to students only', () => {
    const forStudent = navPagesFor('student').map((p) => p.id);
    const forProfessor = navPagesFor('professor').map((p) => p.id);
    expect(forStudent).toContain('grades');
    expect(forProfessor).not.toContain('grades');
    expect(forProfessor).toContain('home');
  });

  it('builds links from the registry', () => {
    expect(pathTo('settings')).toBe('/settings');
    expect(coursePath('20114', 'grades')).toBe('/courses/20114/grades');
    expect(coursePath('a/b')).toBe('/courses/a%2Fb');
  });
});
