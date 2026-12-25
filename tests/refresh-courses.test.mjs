import assert from 'node:assert/strict';
import test from 'node:test';
import { parseCourses } from '../scripts/refresh-courses.mjs';

const card = `<a class="cmp-authorcontent__card" href="/courses/example">
  <div class="cmp-authorcontent__card-type-label">Course</div>
  <div class="cmp-authorcontent__card-title">Code &amp; containers</div>
  <div class="cmp-authorcontent__card-level"><!-- icon --><span>signal_cellular_alt</span><div>Beginner</div></div>
  <span class="cmp-authorcontent__card-duration-label">1h 15m</span>
  <div class="cmp-authorcontent__updated-date">Nov 2026</div>
</a>`;

test('merges repeated listings from the author tabs and preserves the course details', () => {
  const html = `<div class="cmp-authorstats__content-value">1</div>${card}${card}`;
  assert.deepEqual(parseCourses(html), [
    {
      title: 'Code & containers',
      level: 'Beginner',
      duration: '1h 15m',
      updated: 'Nov 2026',
      url: 'https://www.pluralsight.com/courses/example',
    },
  ]);
});

test('rejects incomplete catalogs and invalid course destinations before replacing saved courses', () => {
  const html = `<div class="cmp-authorstats__content-value">2</div>${card}${card}`;
  assert.throws(() => parseCourses(html), /expected 2/);
  assert.throws(
    () => parseCourses(html.replace('/courses/example', '//other.example')),
    /Unexpected course path/,
  );
});
