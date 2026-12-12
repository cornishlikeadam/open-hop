/**
 * Bridge from tldraw shape components to App handlers.
 * TldrawCanvas registers the real computer-action handler on mount;
 * BoardShapeUtil's live terminal calls it (same pattern as the Pad).
 */
let execHandler = null;

export function registerBoardExecHandler(fn) {
  execHandler = typeof fn === 'function' ? fn : null;
}

export function getBoardExecHandler() {
  return execHandler;
}
