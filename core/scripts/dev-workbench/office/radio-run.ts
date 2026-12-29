import type { ToolCall } from './codex-rpc.ts';
import { openRadioLink, type RadioLink } from './radio-link.ts';
import {
  radioKinds,
  type RadioSetup,
  type RadioRoom,
  type RadioMessage,
  type RadioKind,
  type RadioSeat,
  type RadioPost,
  type RadioReceipt,
} from './radio-model.ts';
import { checked, clean, brief, radioTools, sourcePack } from './radio-tools.ts';
import type { Workshop } from './radio-work.ts';

export function newRoom(id: string, setup: RadioSetup): RadioRoom {
  const { roles, ...rest } = setup;
  const seats: RadioSeat[] = roles.map((role, i) => ({
    ...role,
    id: String.fromCharCode(97 + i),
    state: 'joining',
    turns: 0,
    reads: 0,
  }));
  return { ...rest, id, status: 'starting', startedAt: Date.now(), seats, messages: [], revision: 1 };
}
const issue = (err: unknown) =>
  err instanceof Error && /^codex_[a-z_]+$/.test(err.message) ? err.message : 'codex_failed';
function envelope({ id, from, to, mention, kind, text, replyTo }: RadioMessage) {
  return { id, from, to, mention, kind, text, replyTo };
}
function receipt(m: RadioMessage, id: string) {
  return m.receipts.find((r) => r.to === id);
}
function safeQuote(parent: RadioMessage | undefined, from: string, to: string) {
  if (!parent) return false;
  if (parent.to === 'all') return true;
  if (from === 'host') return to !== 'all' && (parent.from === to || parent.to === to);
  return parent.to === from && parent.from === to;
}
export type RunningRadio = ReturnType<typeof runRadio>;

// All writes and route decisions are synchronous, ahead of asynchronous transport.
// A slow peer, source read or final answer never gates another seat's delivery.
export function runRadio(
  room: RadioRoom,
  root: string,
  save: (room: RadioRoom) => void,
  work?: Workshop,
  connect = openRadioLink
) {
  const files = work?.files ?? (room.source === 'office' ? sourcePack() : new Map<string, string[]>());
  const tools = radioTools(room, files);
  const editors = work && [...work.owners.values()].some(Boolean) ? work.owners : undefined;
  if (work && editors) tools.push(work.tool, work.reviewTool);
  const peers = new Map<string, RadioLink>();
  const pending = new Set<Promise<void>>();
  const ready = new Map<string, () => void>();
  // Give a person who is handing over a chance to address new questions
  // immediately, without starting a second turn or re-sending messages.
  const offered = new Map<string, number>();
  const done = new Set<string>();
  const byCall = new Map<string, Promise<string>>();
  const toolCount = new Map<string, number>();
  const nonces = new Map<string, string>();
  let ending = false,
    manual = false,
    terminal = false;
  const completed = Promise.withResolvers<void>();
  let timer = setTimeout(() => shutdown(true), 20 * 60_000);
  function persist() {
    if (terminal) return;
    room.revision++;
    try {
      save(room);
    } catch {
      room.error = 'storage';
      void finish('failed');
      throw Error('storage');
    }
  }
  const posts = (s: RadioSeat) => room.messages.filter((m) => m.from === s.id).length;
  const people = (id: string) => room.seats.find((s) => s.id === id);
  const waiting = (id: string) =>
    room.messages.filter((m) => {
      const r = receipt(m, id);
      return r && !r.acceptedAt && !r.error;
    });
  function acknowledged(who: string, id: number, reply = false) {
    const m = room.messages[id - 1];
    const r = m && receipt(m, who);
    if (!r?.acceptedAt) return;
    r.seenAt ??= Date.now();
    if (reply) r.repliedAt ??= Date.now();
  }
  function mailbox(id: string) {
    return room.messages.filter((m) => {
      const r = receipt(m, id);
      return r?.acceptedAt && !r.seenAt;
    });
  }
  function needsAttention(s: RadioSeat, m: RadioMessage) {
    return (
      !ending &&
      posts(s) < room.budget &&
      m.id > (offered.get(s.id) ?? 0) &&
      (m.from === 'host' || m.mention === s.id || m.to === s.id || m.kind === 'question' || m.kind === 'challenge')
    );
  }
  function flush(m: RadioMessage, r: RadioReceipt) {
    const link = peers.get(r.to);
    if (!link?.active || r.sentAt || terminal) return;
    r.sentAt = Date.now();
    const p = link
      .push('Incoming meeting data: ' + JSON.stringify(envelope(m)))
      .then(
        () => {
          r.via = 'steer';
          r.acceptedAt = Date.now();
        },
        (err) => {
          // Never auto-resubmit an ambiguous RPC. A recipient can explicitly
          // acknowledge the id in its inbox without a second live notification.
          r.error = issue(err);
        }
      )
      .finally(() => {
        pending.delete(p);
        if (!terminal) persist();
      });
    pending.add(p);
    void p.catch(() => {});
  }
  function publish(from: string, body: RadioPost, kind: RadioKind) {
    checked(!terminal && !ending && room.status === 'live', 'codex_busy');
    checked(body && typeof body === 'object' && radioKinds.includes(kind));
    const { to, replyTo, mention } = body;
    const text = clean(body.text, from === 'host' ? 800 : 360, root);
    checked(to === 'all' || (to !== from && (to === 'host' || people(to))));
    checked(mention === undefined || (to === 'all' && mention !== from && people(mention)));
    checked(
      replyTo === undefined || (Number.isSafeInteger(replyTo) && safeQuote(room.messages[replyTo - 1], from, to)),
      'invalid'
    );
    const sent = room.messages.filter((m) => m.from === from);
    checked(sent.length < (from === 'host' ? 80 : room.budget), 'codex_limit');
    if (from !== 'host') checked(!room.messages.some((m) => m.text === text), 'duplicate');
    const targets = room.seats.filter(
      (s) => s.id !== from && (to === 'all' || s.id === to) && s.state !== 'failed' && !s.endedAt
    );
    checked((targets.length > 0 || to === 'host') && (!mention || targets.some((s) => s.id === mention)), 'codex_busy');
    const m: RadioMessage = {
      id: room.messages.length + 1,
      at: Date.now(),
      from,
      to,
      mention,
      replyTo,
      text,
      kind,
      receipts: targets.map((s) => ({ to: s.id })),
    };
    room.messages.push(m);
    if (replyTo) acknowledged(from, replyTo, true);
    persist();
    for (const r of m.receipts) {
      flush(m, r);
      const resume = ready.get(r.to);
      const person = people(r.to)!;
      if (resume && needsAttention(person, m)) {
        // Remove the handover barrier synchronously: the last peer could
        // otherwise close the channel while the push is in flight.
        ready.delete(r.to);
        person.state = 'working';
        resume();
      }
      if (!peers.get(r.to)?.active) void wake(people(r.to)!);
    }
    return m.id;
  }
  function drain() {
    if (!ending && room.seats.every((s) => ready.has(s.id) || done.has(s.id) || s.state === 'failed')) shutdown(false);
  }
  function shutdown(byHost: boolean) {
    if (terminal || ending) return;
    ending = true;
    manual = byHost;
    room.status = 'closing';
    clearTimeout(timer);
    timer = setTimeout(() => {
      void finish('stopped');
    }, 65000);
    for (const [id, link] of peers)
      if (byHost && link.active && !ready.has(id)) {
        void link
          .push(
            'The host has closed the floor. No more sends. Please call office_checkout with a concise handover, acknowledge messages and finish now.'
          )
          .catch(() => {});
      }
    for (const resolve of ready.values()) resolve();
    persist();
    settle();
  }
  function settle() {
    if (terminal || !ending) return;
    if (room.seats.every((s) => done.has(s.id) || s.state === 'failed'))
      void finish(
        room.error || room.seats.some((s) => s.state === 'failed') ? 'failed' : manual ? 'stopped' : 'complete'
      );
  }
  async function checkout(s: RadioSeat, args: Record<string, unknown>) {
    checked(!ready.has(s.id), 'codex_busy');
    s.report = clean(args.report, 1000, root);
    s.reportAt = Date.now();
    s.state = 'idle';
    persist();
    if (
      !ending &&
      !mailbox(s.id).some((m) => needsAttention(s, m)) &&
      !waiting(s.id).some((m) => needsAttention(s, m))
    ) {
      const gate = Promise.withResolvers<void>();
      ready.set(s.id, gate.resolve);
      drain();
      // Stay subscribed while the last colleagues are handing over.
      await gate.promise;
    }
    if (terminal) return { finished: true };
    await Promise.allSettled([...pending]);
    const unread = mailbox(s.id);
    if (!ending) {
      offered.set(s.id, unread.at(-1)?.id ?? offered.get(s.id) ?? 0);
      s.state = 'working';
      return {
        finished: false,
        messages: unread.map(envelope),
        instruction:
          'A colleague contacted you during handover. Acknowledge the messages, address new issues if useful, then call office_checkout again with your updated report. Do not repeat prior posts.',
      };
    }
    return {
      finished: true,
      finalMail: unread.map(envelope),
      instruction: unread.length
        ? 'Read the final messages. Call office_inbox with the seen IDs before your final answer. No more sends.'
        : 'Give your final handover now. No more sends.',
    };
  }
  async function handle(s: RadioSeat, c: ToolCall) {
    checked(!terminal && c.arguments && typeof c.arguments === 'object' && !Array.isArray(c.arguments));
    const args = c.arguments as Record<string, unknown>;
    if (Array.isArray(args.seen))
      for (const id of args.seen.slice(0, 320)) if (Number.isSafeInteger(id)) acknowledged(s.id, id);
    const count = (toolCount.get(s.id) ?? 0) + 1;
    toolCount.set(s.id, count);
    if (count > room.budget * 3 + 24) {
      shutdown(true);
      persist();
      return JSON.stringify({ end: 'Tool budget exhausted. Finish now.' });
    }
    let out: object = {};
    try {
      if (c.tool === 'office_send') {
        const id = publish(s.id, args as RadioPost, args.kind as RadioKind);
        out = { sent: id };
      } else if (c.tool === 'office_edit' && work && !ending) {
        out = work.edit(room, s.id, args, root);
      } else if (c.tool === 'office_changes' && work && !ending) {
        out = work.review(args.file);
      } else if (c.tool === 'office_read') {
        const lines = files.get(String(args.file));
        checked(lines && s.reads < 32 && !ending);
        const first = Number.isInteger(args.line) ? Number(args.line) : 1;
        checked(first >= 1 && first <= lines.length);
        const query = typeof args.find === 'string' ? args.find.slice(0, 80).toLowerCase() : '';
        const text = lines
          .slice(first - 1)
          .filter((l) => l && (!query || l.toLowerCase().includes(query)))
          .slice(0, 65)
          .join('\n')
          .slice(0, 4800);
        s.reads++;
        out = { file: args.file, source: text };
      } else if (c.tool === 'office_checkout') {
        out = await checkout(s, args);
      } else if (c.tool === 'office_inbox') {
        out = { messages: mailbox(s.id).map(envelope) };
      } else throw Error('invalid');
    } catch (err) {
      const code = err instanceof Error ? err.message : 'invalid';
      out = {
        error: ['private_input', 'duplicate', 'codex_limit', 'codex_busy'].includes(code) ? code : 'invalid',
        help: 'Check length, valid recipient, quote scope and id. Never repeat identical text. A directed reply must go to the original sender.',
      };
    }
    persist();
    const remaining = room.budget - posts(s);
    return JSON.stringify({
      ...out,
      remaining,
      unconfirmed: mailbox(s.id)
        .map((m) => m.id)
        .slice(-30),
      ...((ending || remaining === 0) && !s.report
        ? { floor: 'No more sends. Acknowledge any remaining mail, call office_checkout and finish.' }
        : {}),
    });
  }
  async function wake(s: RadioSeat, first = false) {
    const link = peers.get(s.id);
    if (
      !link ||
      terminal ||
      s.endedAt ||
      (!first && (s.state !== 'idle' || ready.has(s.id) || link.active || !waiting(s.id).length))
    )
      return;
    if (s.turns >= 4) {
      s.error = 'codex_limit';
      s.state = 'failed';
      s.endedAt = Date.now();
      persist();
      drain();
      return;
    }
    done.delete(s.id);
    s.state = 'joining';
    const missed = waiting(s.id);
    const prompt = first
      ? 'Project brief: ' + JSON.stringify(room.topic)
      : 'While still on duty, you received new messages. Respond as needed and hand over again: ' +
        JSON.stringify(missed.map(envelope));
    try {
      const { done: answer } = await link.start(prompt);
      if (terminal) return;
      s.startedAt ??= Date.now();
      s.state = 'working';
      s.turns++;
      for (const m of missed) {
        const r = receipt(m, s.id)!;
        r.acceptedAt = Date.now();
        r.via = 'start';
      }
      for (const m of waiting(s.id)) flush(m, receipt(m, s.id)!);
      if (!ending && room.seats.every((s) => s.startedAt || s.state === 'failed')) room.status = 'live';
      persist();
      const report = await answer;
      if (terminal) return;
      if (report && !s.report) {
        s.report = report;
        s.reportAt = Date.now();
      }
      s.state = 'idle';
      if (ending) s.endedAt = Date.now();
      done.add(s.id);
      ready.delete(s.id);
      persist();
      if (!ending && waiting(s.id).length) return void wake(s);
    } catch (err) {
      if (terminal) return;
      s.state = 'failed';
      s.error = issue(err);
      s.endedAt = Date.now();
      room.error ??= s.error;
      if (room.seats.every((p) => p.startedAt || p.state === 'failed') && !ending) room.status = 'live';
      persist();
    }
    drain();
    settle();
  }
  async function finish(status: 'failed' | 'stopped' | 'complete') {
    if (terminal) return;
    terminal = true;
    clearTimeout(timer);
    for (const release of ready.values()) release();
    await Promise.allSettled([...peers.values()].map((l) => l.close()));
    await Promise.allSettled([...pending]);
    room.status = status;
    room.endedAt = Date.now();
    for (const s of room.seats) {
      s.endedAt ??= room.endedAt;
      if (s.state !== 'failed') s.state = done.has(s.id) ? 'done' : 'stopped';
    }
    for (const m of room.messages) for (const r of m.receipts) if (!r.acceptedAt) r.error ??= 'codex_uncertain';
    room.revision++;
    try {
      save(room);
    } catch {
      room.error = 'storage';
      room.status = 'failed';
    }
    completed.resolve();
  }
  async function begin() {
    try {
      if (room.source === 'office') checked(files.size > 0, 'codex_access');
      if (room.source === 'project') checked(work && files.size > 0, 'codex_access');
      for (const s of room.seats) {
        peers.set(
          s.id,
          connect(root, tools, brief(room, s, files, editors), async (c) => {
            const key = s.id + '/' + c.callId;
            if (!byCall.has(key)) byCall.set(key, handle(s, c));
            return byCall.get(key)!;
          })
        );
      }
      await Promise.all([...peers.values()].map((l) => l.join()));
      if (terminal || ending) return void finish('stopped');
      for (const s of room.seats) void wake(s, true);
    } catch (err) {
      room.error = issue(err);
      void finish('failed');
    }
  }
  void begin();
  return {
    room,
    done: completed.promise,
    post(post: RadioPost, nonce: string) {
      const signature = JSON.stringify([post?.to, post?.mention, post?.text, post?.replyTo]);
      if (nonces.has(nonce)) {
        checked(nonces.get(nonce) === signature, 'duplicate');
        return;
      }
      publish('host', post, 'question');
      nonces.set(nonce, signature);
    },
    stop() {
      shutdown(true);
    },
  };
}
