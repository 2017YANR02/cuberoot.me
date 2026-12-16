// @vitest-environment jsdom
import { act, createElement, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { SpecialAssessment } from '@/components/platform/home/SpecialAssessment';
import {
  parseSpecialEntry, readSpecialAssessment, saveSpecialAssessment, specialAssessmentKey, type SpecialEvent, type SpecialResult,
} from '@/lib/platform-special-assessment';

vi.mock('@/hooks/useT', () => ({ useT: () => (zh: string) => zh }));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
afterEach(() => localStorage.clear());

function attempt(event: SpecialEvent, fields: Record<string, string>) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return parseSpecialEntry(event, form);
}

it('records only positive whole FMC singles, without encoding them as elapsed time', () => {
  for (const moves of ['1', '28', '80']) {
    expect(attempt('333fm', { moves })).toMatchObject({ ok: true, result: { moves: Number(moves) } });
  }
  for (const moves of ['', '0', '28.33', '1e1', '-1', '81']) {
    expect(attempt('333fm', { moves })).toEqual({ ok: false, error: 'moves' });
  }
});

it('preserves valid zero points and rejects DNF and impossible multi-blind inputs', () => {
  const test = (solved: string, attempted: string, minutes = '20', seconds = '0') =>
    attempt('333mbf', { solved, attempted, minutes, seconds });
  expect(test('2', '4')).toMatchObject({ ok: true, result: { points: 0 } });
  expect(test('1', '2')).toEqual({ ok: false, error: 'dnf' });
  expect(test('2', '5')).toEqual({ ok: false, error: 'dnf' });
  expect(test('3', '2')).toEqual({ ok: false, error: 'solved-exceeds-attempted' });
  expect(test('2', '2')).toMatchObject({ ok: true, result: { points: 2, seconds: 1200 } });
  expect(test('2', '2', '20', '1')).toEqual({ ok: false, error: 'limit' });
  expect(test('6', '7', '60')).toMatchObject({ ok: true, result: { points: 5, seconds: 3600 } });
  expect(test('6', '7', '60', '1')).toEqual({ ok: false, error: 'limit' });
  expect(test('2', '2', '0', '60')).toEqual({ ok: false, error: 'time' });
  expect(test('2', '2', '0', '0')).toEqual({ ok: false, error: 'time' });
  expect(test('2', '2', '0', '1.5')).toEqual({ ok: false, error: 'time' });
});

it('validates device records, derives points afresh and isolates scores by event and owner', () => {
  const record: SpecialResult = {
    eventId: '333mbf', solved: 5, attempted: 6, seconds: 1234, points: 4, measuredAt: new Date().toISOString(),
  };
  expect(saveSpecialAssessment('u1', '333mbf', record)).toBe(true);
  expect(saveSpecialAssessment('u1', '333fm', record)).toBe(false);
  expect(readSpecialAssessment('guest', '333mbf')).toBeUndefined();
  expect(readSpecialAssessment('u1', '333fm')).toBeUndefined();
  expect(readSpecialAssessment('u1', '333mbf')).toEqual(record);
  const key = specialAssessmentKey('u1', '333mbf');
  localStorage.setItem(key, JSON.stringify({ ...record, points: 100 }));
  expect(readSpecialAssessment('u1', '333mbf')).toEqual(record);
  localStorage.setItem(key, JSON.stringify({ ...record, attempted: 3 }));
  expect(readSpecialAssessment('u1', '333mbf')).toBeUndefined();
  localStorage.setItem(key, '{');
  expect(readSpecialAssessment('u1', '333mbf')).toBeUndefined();
  expect(saveSpecialAssessment('u1', '333mbf', undefined)).toBe(true);
  expect(localStorage.getItem(key)).toBeNull();
});

it('preserves the previous score until a valid edit or confirmed removal', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  function Profile() {
    const [result, setResult] = useState<SpecialResult>();
    return createElement(SpecialAssessment, { eventId: '333fm', result, onChange: next => { setResult(next); return true; } });
  }
  const click = (label: string) => act(() => {
    [...host.querySelectorAll('button')].find(button => button.textContent === label)!.click();
  });
  try {
    act(() => root.render(createElement(Profile)));
    host.querySelector('input')!.value = '31';
    click('保存成绩');
    expect(host.querySelector('strong')?.textContent).toBe('31步');
    click('更新成绩');
    expect(host.querySelector('input')?.value).toBe('31');
    host.querySelector('input')!.value = '82';
    click('保存成绩');
    expect(host.querySelector('[role=alert]')).not.toBeNull();
    click('取消');
    expect(host.querySelector('strong')?.textContent).toBe('31步');
    click('清除成绩');
    click('取消');
    expect(host.querySelector('strong')?.textContent).toBe('31步');
    click('清除成绩');
    click('确认清除');
    expect(host.querySelector('input')?.value).toBe('');
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});
