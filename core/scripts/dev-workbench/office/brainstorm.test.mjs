// Runs entirely in memory. No Codex sessions, requests or project storage.
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import { discussionJobs, discussionMessage, floorJobs } from './brainstorm.ts';

function meeting() {
  const members = Array.from({ length: 8 }, (_, i) => ({ id: randomUUID(), name: 'Seat ' + (i + 1) }));
  const first = members.map(({ id, name }) => ({
    id: randomUUID(),
    name,
    threadId: id,
    access: 'inherit',
    text: 'Review the test plan',
    state: 'pending',
  }));
  const jobs = discussionJobs(first, members, 3, import.meta.dirname);
  const index = new Map(jobs.map((j) => [j.id, j]));
  return { jobs, index, prompt: (job) => discussionMessage(job, index, import.meta.dirname) };
}

test('an interjection can only quote its own speaker and share a verified reply with the room', () => {
  const { jobs, index, prompt } = meeting();
  const seats = jobs.slice(0, 8);
  const original = seats[3];
  Object.assign(original, { state: 'completed', answer: 'The original proposal' });
  const planned = seats.map(({ threadId }) => ({
    id: randomUUID(),
    threadId,
    text: 'Where is the evidence?',
    state: 'pending',
  }));
  const floor = { id: planned[3].id, number: 1, target: original.id, quote: original.id };
  const turns = floorJobs(planned, jobs, floor);
  turns.forEach((turn) => index.set(turn.id, turn));
  const [speaker, peer] = turns;
  assert.equal(speaker.threadId, original.threadId);
  assert.equal(turns.length, seats.length);
  assert.equal(JSON.parse(prompt(speaker).split('\n').at(-1)).当前插话.引用.发言, original.answer);
  assert.throws(() => prompt(peer), /discussion_empty/);
  Object.assign(speaker, { state: 'completed', answer: 'Public evidence' });
  const peerInput = JSON.parse(prompt(peer).split('\n').at(-1));
  assert.equal(peerInput.被点名人的回答.发言, speaker.answer);
  assert.deepEqual(peerInput.会中问答, []);
  speaker.answer = '<think>hidden</think>';
  assert.throws(() => prompt(peer), /discussion_empty/);
  speaker.answer = 'Public evidence';
  for (const change of [
    { runId: randomUUID() },
    { discussion: { ...original.discussion, seat: 2 } },
    { state: 'running' },
  ]) {
    index.set(original.id, { ...original, ...change });
    assert.throws(() => prompt(peer), /dependency|discussion_empty/);
  }
});

test('each seat hears its challenger and the chair sees the whole conversation only once', () => {
  const { jobs, prompt } = meeting();
  assert.equal(jobs.length, 25);
  for (const [i, job] of jobs.entries()) {
    const text = prompt(job);
    const input = JSON.parse(text.split('\n').at(-1));
    assert.equal(input.公开发言.length, Math.floor(i / 8));
    assert.deepEqual(
      input.公开发言.flatMap((r) => r.发言人.map((s) => s.发言)),
      jobs.slice(0, 8 * Math.floor(i / 8)).map((j) => j.answer)
    );
    // Test the wraparound in both directions, not just pairs of speakers.
    if (i === 15) assert.match(text, /回应上一轮第 1 席/);
    if (i === 16) assert.match(text, /回应上一轮第 8 席/);
    job.state = 'completed';
    job.answer = 'Public proposal ' + (i + 1);
  }
  assert.equal(jobs.at(-1).threadId, jobs[0].threadId);
});

test('a summary cannot reuse an unrelated meeting, private answer or missing turn', () => {
  const { jobs, index, prompt } = meeting();
  jobs.forEach((job) => Object.assign(job, { state: 'completed', answer: 'Visible' }));
  const chair = jobs.at(-1),
    first = jobs[0];
  for (const change of [
    { runId: randomUUID() },
    { state: 'received' },
    { answer: '<analysis>hidden</analysis>' },
    { answer: 'password = test' },
  ]) {
    index.set(first.id, { ...first, ...change });
    assert.throws(() => prompt(chair), /dependency|discussion_empty/);
  }
  index.delete(first.id);
  assert.throws(() => prompt(chair), /dependency/);
});

test('same-name speakers keep their original desk labels and distinct replies after a move', () => {
  const participants = [17, 26].map((slot) => ({ name: 'Cicero', id: randomUUID(), badge: { slot } }));
  const assignments = participants.map((p) => ({ id: randomUUID(), threadId: p.id, state: 'pending', text: 'Plan' }));
  const jobs = discussionJobs(assignments, participants, 2, import.meta.dirname);
  const index = new Map(jobs.map((j) => [j.id, j]));
  participants[0].badge.slot = 5;
  jobs.slice(0, 2).forEach((j, i) => Object.assign(j, { state: 'completed', answer: 'Idea ' + i }));
  const input = JSON.parse(
    discussionMessage(jobs[2], index, import.meta.dirname)
      .split('\n')
      .at(-1)
  );
  assert.equal(input.你的姓名, '3-02 Cicero');
  assert.deepEqual(
    input.公开发言[0].发言人.map((s) => [s.姓名, s.发言]),
    [
      ['3-02 Cicero', 'Idea 0'],
      ['4-03 Cicero', 'Idea 1'],
    ]
  );
});
