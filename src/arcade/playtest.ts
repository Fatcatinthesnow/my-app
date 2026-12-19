/**
 * For testing the levels: on the dev server, every level is open, play time is unlimited, and nothing played is saved.
 * Never on in tests or on the hosted site. Set it to false, or delete it, to play under the real rules.
 */
export const PLAYTEST_MODE = import.meta.env.DEV && import.meta.env.MODE !== 'test'
