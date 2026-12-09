import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  CircleDashed,
  ListTree,
  Minus,
  PauseCircle,
  RefreshCw,
  Square,
} from 'lucide-react';
import NativeDialog from './NativeDialog';
import { fetchRuns, stopRun } from '../lib/api';
import { rankRuns } from '../lib/desk-recap';

const STATUS_LABEL = {
  running: 'Running',
  waiting: 'Waiting for approval',
  done: 'Finished',
  stopped: 'Stopped',
  blocked: 'Blocked',
  failed: 'Failed',
};

function StepIcon({ status }) {
  if (status === 'done') return <CheckCircle2 size={13} aria-hidden="true" />;
  if (status === 'blocked') return <AlertTriangle size={13} aria-hidden="true" />;
  if (status === 'waiting') return <PauseCircle size={13} aria-hidden="true" />;
  if (status === 'skipped') return <Minus size={13} aria-hidden="true" />;
  if (status === 'running') return <RefreshCw size={13} className="oh-spin" aria-hidden="true" />;
  return <CircleDashed size={13} aria-hidden="true" />;
}

/**
 * Task runs, ranked by finished work (docs/research/legal-ethical-gamification.md §4):
 * what a run produced, not that it merely started. Every step shows its truthful
 * status; Stop takes over and skips what never ran.
 */
export default function TaskRunsPanel({ onClose, onError }) {
  const [runs, setRuns] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const data = await fetchRuns(20);
      setRuns(Array.isArray(data.runs) ? data.runs : []);
    } catch (err) {
      setError(err.message || 'Could not load runs. Click Refresh to try again.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const ranked = runs ? rankRuns(runs) : null;
  const finishedToday = ranked
    ? ranked.filter((r) => r.status === 'done').length
    : 0;
  const needingYou = ranked ? ranked.filter((r) => r.status === 'waiting' || r.status === 'blocked').length : 0;

  async function handleStop(runId) {
    setBusy(true);
    try {
      const data = await stopRun(runId);
      if (data?.run) setRuns((prev) => (prev || []).map((r) => (r.id === runId ? data.run : r)));
    } catch (err) {
      const message = err.message || 'Stop failed. Try again.';
      setError(message);
      onError?.(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <NativeDialog label="Task runs" onClose={onClose} className="modal-backdrop runs-dialog">
      <div className="runs-shell">
        <header className="runs-topbar">
          <div className="runs-topbar__id">
            <span className="mono-tag mono-tag--cobalt"><ListTree size={12} /> TASK RUNS</span>
            <h2>What the desk finished</h2>
          </div>
          <div className="runs-topbar__tools" role="group" aria-label="Run list tools">
            <button type="button" className="btn btn-sm" onClick={() => void load()} disabled={busy} aria-busy={busy}>
              <RefreshCw size={13} className={busy ? 'oh-spin' : undefined} aria-hidden="true" /> Refresh
            </button>
            <button type="button" className="btn btn-sm" onClick={onClose}>Close</button>
          </div>
        </header>

        {ranked && (
          <p className="runs-digest">
            <Activity size={13} aria-hidden="true" />
            <span>
              {finishedToday} finished · {needingYou} needing a person · {ranked.length} recent run{ranked.length === 1 ? '' : 's'}
            </span>
          </p>
        )}

        {error && (
          <p className="runs-error" role="alert">{error}</p>
        )}

        {!ranked && !error && (
          <div className="runs-empty">
            <p>Loading runs…</p>
          </div>
        )}

        {ranked && ranked.length === 0 && (
          <div className="runs-empty">
            <p>No runs yet.</p>
            <p>Ask a computer on the Pad to do something — every step shows up here with its real status.</p>
          </div>
        )}

        {ranked && ranked.length > 0 && (
          <ol className="runs-list" aria-label="Task runs, finished work first">
            {ranked.map((run) => {
              const live = run.status === 'running' || run.status === 'waiting';
              return (
                <li key={run.id} className={`runs-item runs-item--${run.status}`}>
                  <div className="runs-item__head">
                    <span className={`status-badge status-badge--${run.status === 'done' ? 'live' : run.status === 'running' ? 'live' : 'sample'}`}>
                      {STATUS_LABEL[run.status] || run.status}
                    </span>
                    <strong className="runs-item__title">{run.threadTitle}</strong>
                    <code className="runs-item__cmd">{run.command}</code>
                    {live && (
                      <button
                        type="button"
                        className="btn btn-sm runs-item__stop"
                        onClick={() => void handleStop(run.id)}
                        disabled={busy}
                        title="Stop this run and take over; steps that never ran are skipped, not faked"
                      >
                        <Square size={12} aria-hidden="true" /> Stop
                      </button>
                    )}
                  </div>
                  <ul className="runs-steps" aria-label="Steps">
                    {run.steps.map((step, i) => (
                      <li key={`${run.id}-${i}`} className={`runs-step runs-step--${step.status}`}>
                        <StepIcon status={step.status} />
                        <code>{step.action}</code>
                        {step.detail ? <span>{step.detail}</span> : null}
                      </li>
                    ))}
                  </ul>
                  {run.engine && (
                    <p className="runs-item__meta">
                      {run.engine} · requested by @{run.requestedBy} · {run.stoppedBy ? `stopped by @${run.stoppedBy} · ` : ''}
                      {new Date(run.startedAt).toLocaleTimeString()}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </NativeDialog>
  );
}
