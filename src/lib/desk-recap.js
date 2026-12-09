/**
 * Desk recap: turns what a session actually finished into a shareable artifact.
 * Design rules (docs/research/legal-ethical-gamification.md §4):
 *  - rank by finished work, never presence;
 *  - no points, no streaks, no badges — counts of real things;
 *  - sources keep their attribution (title + URL) in every export.
 */

import { isStarterNode } from './first-win.js';

const SOURCE_KINDS = new Set(['source', 'video']);
const NOTE_KINDS = new Set(['note', 'ai-note']);

function countByKind(nodes, kinds) {
  return (nodes || []).filter((n) => kinds.has(n.kind)).length;
}

function sourceList(nodes) {
  return (nodes || [])
    .filter((n) => SOURCE_KINDS.has(n.kind))
    .map((n) => ({
      id: n.id,
      title: String(n.title || 'Untitled source').slice(0, 120),
      url: typeof n.sourceUrl === 'string' && /^https?:\/\//i.test(n.sourceUrl) ? n.sourceUrl : null,
      kind: n.kind,
    }));
}

const CHECKLIST_LABELS = [
  ['watched', 'Watched the study media'],
  ['pinned', 'Pinned a source'],
  ['aiSaved', 'Asked and saved a note'],
  ['partnerJoined', 'Invited a partner'],
  ['played', 'Played a round'],
];

/**
 * Build a recap of finished work for a study room.
 * @param {{ room: any, completedSteps?: Record<string, boolean>, nowMs?: number }} input
 * @returns {{
 *   at: number,
 *   roomTitle: string,
 *   finished: Array<{ label: string, count: number }>,
 *   finishedCount: number,
 *   checklist: Array<{ key: string, label: string, done: boolean }>,
 *   sources: Array<{ id: string, title: string, url: string | null, kind: string }>,
 *   notesCount: number,
 *   participants: number,
 *   nextStep: string,
 * }}
 */
export function buildSessionRecap({ room, completedSteps = {}, nowMs = Date.now() }) {
  // The source a room ships with is not the viewer's work: it is shown in the
  // map, but it never counts as something a person finished.
  const nodes = (room?.nodes || []).filter((n) => !isStarterNode(n, room));
  const sources = sourceList(nodes);
  const notesCount = countByKind(nodes, NOTE_KINDS);
  const checklist = CHECKLIST_LABELS.map(([key, label]) => ({ key, label, done: Boolean(completedSteps[key]) }));
  const checklistDone = checklist.filter((s) => s.done).length;
  const participants = (room?.members || []).filter((m) => !m.isSample).length;
  const messagesSent = (room?.messages || []).filter((m) => !m.isSystem).length;

  // Presence is never work: who is in the room is reported separately and never
  // ranked. These four are things a person actually produced and kept.
  const finished = [
    { label: 'Sources pinned', count: sources.length },
    { label: 'Notes written and saved', count: notesCount },
    { label: 'Checklist steps done', count: checklistDone },
    { label: 'Messages sent', count: messagesSent },
  ].filter((item) => item.count > 0);

  const finishedCount = finished.reduce((sum, item) => sum + item.count, 0);
  const nextUndone = checklist.find((s) => !s.done);
  const nextStep =
    finished.length === 0
      ? 'Pin your first source — one tap from the map column.'
      : nextUndone
        ? nextUndone.label
        : notesCount > 0
          ? 'Share this recap with your partner, or save it as a linked note.'
          : 'Ask the study coach a focused question and save the answer as a note.';

  return {
    at: nowMs,
    roomTitle: String(room?.title || 'Study room').slice(0, 120),
    finished,
    finishedCount,
    checklist,
    sources,
    notesCount,
    participants,
    messagesSent,
    nextStep,
  };
}

/**
 * Render a recap as markdown, attribution first.
 * @param {ReturnType<typeof buildSessionRecap>} recap
 */
export function recapMarkdown(recap) {
  const lines = [];
  lines.push(`# Session recap — ${recap.roomTitle}`);
  lines.push('');
  lines.push('## Finished');
  if (recap.finished.length === 0) {
    lines.push('- Nothing saved yet.');
  } else {
    for (const item of recap.finished) lines.push(`- ${item.label}: ${item.count}`);
  }
  if (recap.sources.length > 0) {
    lines.push('');
    lines.push('## Sources');
    for (const s of recap.sources) {
      lines.push(s.url ? `- ${s.title} — ${s.url}` : `- ${s.title} (local source)`);
    }
  }
  lines.push('');
  lines.push(`## Next step`);
  lines.push(recap.nextStep);
  return lines.join('\n');
}

/**
 * Rank task runs by finished work: completed runs first (newest first), then
 * running, then stopped/blocked. Presence (a run merely started) never outranks
 * a run that produced something.
 */
export function rankRuns(runs = []) {
  const rank = { done: 0, running: 1, waiting: 2, stopped: 3, blocked: 4, failed: 5 };
  return [...runs]
    .map((run, index) => ({ run, index }))
    .sort((a, b) => {
      const ra = rank[a.run.status] ?? 6;
      const rb = rank[b.run.status] ?? 6;
      if (ra !== rb) return ra - rb;
      const ta = a.run.endedAt || a.run.startedAt || 0;
      const tb = b.run.endedAt || b.run.startedAt || 0;
      return tb - ta;
    })
    .map(({ run }) => run);
}
