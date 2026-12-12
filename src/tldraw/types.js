/**
 * @typedef {import('tldraw').TLBaseShape<'board', {
 *   w: number, h: number, title: string,
 *   boardType: 'note'|'video'|'terminal'|'prompt'|'inspo'|'utility'|'custom',
 *   content?: string, meta?: Record<string, any>
 * }>} BoardShape
 *
 * @typedef {import('tldraw').TLBaseShape<'room', {
 *   w: number, h: number,
 *   building: 'Sand'|'Sail'|'Surf'|string, unitNumber: string,
 *   status: 'not-visited'|'measured'|'3d-done'|'cant-enter'|'occupied',
 *   beds?: number, notes?: string
 * }>} RoomShape
 */
export {};
