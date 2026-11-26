import React, { useEffect, useRef, useState } from 'react';
import { Terminal as TerminalIcon, Cpu, RefreshCw } from 'lucide-react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';

// Singleton WebContainer instance per browser tab (WebContainer API allows 1 boot per origin)
let sharedWcPromise = null;

async function getOrBootWebContainer() {
  if (typeof window === 'undefined' || !window.crossOriginIsolated) {
    return null;
  }
  if (!sharedWcPromise) {
    sharedWcPromise = import('@webcontainer/api')
      .then(({ WebContainer }) => WebContainer.boot())
      .catch(() => {
        sharedWcPromise = null;
        return null;
      });
  }
  return sharedWcPromise;
}

function buildFileTree(files = {}) {
  const tree = {};
  for (const [rawPath, contents] of Object.entries(files)) {
    const clean = String(rawPath).replace(/^\/+/, '');
    if (!clean) continue;
    const parts = clean.split('/');
    let cursor = tree;
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (i === parts.length - 1) {
        cursor[part] = { file: { contents: String(contents ?? '') } };
      } else {
        if (!cursor[part] || !cursor[part].directory) {
          cursor[part] = { directory: {} };
        }
        cursor = cursor[part].directory;
      }
    }
  }
  return tree;
}

export default function RealTerminal({
  thread,
  onExecFallback,
  onOutputChange,
  disabled = false,
}) {
  const hostRef = useRef(null);
  const termRef = useRef(null);
  const outputBufRef = useRef('');
  const [engine, setEngine] = useState('booting'); // 'booting' | 'webcontainer' | 'sandbox-repl'
  const [restartTick, setRestartTick] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !thread) return;

    let disposed = false;
    let shellProc = null;
    let lineBuffer = '';

    const term = new Terminal({
      cursorBlink: true,
      fontFamily: '"JetBrains Mono", "SFMono-Regular", Menlo, monospace',
      fontSize: 12.5,
      lineHeight: 1.38,
      theme: {
        background: '#111318',
        foreground: '#e2f8ea',
        cursor: '#34d399',
        selectionBackground: 'rgba(52, 211, 153, 0.25)',
        green: '#34d399',
        cyan: '#38bdf8',
        yellow: '#facc15',
        red: '#f87171',
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(host);
    try {
      fitAddon.fit();
    } catch {
      // ignore initial layout race
    }
    termRef.current = term;

    const pushOut = (chunk) => {
      outputBufRef.current = (outputBufRef.current + chunk).slice(-2400);
      onOutputChange?.(outputBufRef.current);
    };

    const onResize = () => {
      try {
        fitAddon.fit();
        if (shellProc?.resize) {
          shellProc.resize({ cols: term.cols, rows: term.rows });
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('resize', onResize);

    const startReplFallback = () => {
      if (disposed) return;
      setEngine('sandbox-repl');
      const prompt = () => term.write(`\r\n\x1b[32m${thread.computerId || 'vm'}@open-hop\x1b[0m:\x1b[36m~/workspace\x1b[0m$ `);
      term.writeln(`\x1b[36mOpen Hop Live Terminal (${thread.computerId || 'VM'})\x1b[0m`);
      term.writeln('Type real workspace commands (ls, pwd, cat README.md, grep, wc, echo, help).');
      prompt();

      term.onData(async (data) => {
        if (disabled) return;
        if (data === '\r') {
          const cmd = lineBuffer.trim();
          lineBuffer = '';
          term.write('\r\n');
          if (!cmd) {
            prompt();
            return;
          }
          if (cmd === 'clear') {
            term.clear();
            prompt();
            return;
          }
          if (cmd === 'help') {
            term.writeln('Commands: ls, pwd, cat <file>, head <file>, grep <term> <file>, wc <file>, echo <text>, clear');
            prompt();
            return;
          }
          pushOut(`$ ${cmd}\n`);
          try {
            const res = await onExecFallback?.(cmd);
            if (res?.waiting) {
              const msg = `PAUSED BY APPROVAL GATE (${res.approval?.id}): ${res.approval?.reason}`;
              term.writeln(`\x1b[33m${msg}\x1b[0m`);
              pushOut(`${msg}\n`);
            } else if (res?.result) {
              const out = [res.result.stdout, res.result.stderr].filter(Boolean).join('\n') || '(exit 0)';
              out.split('\n').forEach((line) => term.writeln(line));
              pushOut(`${out}\n`);
            }
          } catch (err) {
            term.writeln(`\x1b[31mError: ${err.message}\x1b[0m`);
          }
          prompt();
        } else if (data === '\u007F') {
          if (lineBuffer.length > 0) {
            lineBuffer = lineBuffer.slice(0, -1);
            term.write('\b \b');
          }
        } else if (data >= ' ') {
          lineBuffer += data;
          term.write(data);
        }
      });
    };

    (async () => {
      term.writeln('\x1b[90mBooting real in-browser WebContainer shell…\x1b[0m');
      const wc = await getOrBootWebContainer();
      if (disposed) return;
      if (!wc) {
        term.clear();
        startReplFallback();
        return;
      }
      try {
        await wc.mount(buildFileTree(thread.files || { 'README.md': `# ${thread.title}\n` }));
        shellProc = await wc.spawn('jsh', {
          terminal: { cols: term.cols || 80, rows: term.rows || 20 },
        });
        if (disposed) {
          shellProc.kill();
          return;
        }
        setEngine('webcontainer');
        term.clear();
        term.writeln(`\x1b[32m● Real WebContainer Linux/Node shell live (${thread.computerId || 'VM'})\x1b[0m`);
        shellProc.output.pipeTo(
          new WritableStream({
            write(chunk) {
              if (disposed) return;
              term.write(chunk);
              pushOut(chunk);
            },
          })
        );
        const writer = shellProc.input.getWriter();
        term.onData((data) => {
          if (!disabled) writer.write(data).catch(() => {});
        });
      } catch {
        term.clear();
        startReplFallback();
      }
    })();

    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      try {
        shellProc?.kill();
      } catch {
        // ignore
      }
      term.dispose();
    };
  }, [thread?.id, restartTick]);

  return (
    <div className="real-term-wrap">
      <div className="real-term-bar">
        <span className="real-term-bar__title">
          <TerminalIcon size={13} />
          <span>{thread?.computerId || 'VM'} Live Terminal</span>
        </span>
        <div className="real-term-bar__right">
          <span className={`mono-tag ${engine === 'webcontainer' ? 'mono-tag--sage' : 'mono-tag--cobalt'}`}>
            <Cpu size={11} />
            {engine === 'webcontainer'
              ? 'WEBCONTAINER (REAL NODE/SHELL)'
              : engine === 'sandbox-repl'
                ? 'XTERM LIVE SANDBOX'
                : 'BOOTING…'}
          </span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setRestartTick((n) => n + 1)}
            title="Restart terminal session"
          >
            <RefreshCw size={12} />
          </button>
        </div>
      </div>
      <div ref={hostRef} className="real-term-screen" />
    </div>
  );
}
