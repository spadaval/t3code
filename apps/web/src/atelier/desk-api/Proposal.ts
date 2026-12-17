/**
 * For an item the base does not hold yet: the branch that proposes it, and
 * why it cannot start until that branch merges (core's `proposed`
 * condition).
 */
export type Proposal = { branch: string; reason: string };
