import type { PreparedConnection } from "./model.ts";
import type { RpcSession } from "../rpc/session.ts";

// A route upgrade opens the new session before it retires the old one, so data
// that followed the old session can resume from its cursor instead of reloading.
// Neither end should retain a chain of retired sockets through earlier handoffs.
const handoffs = new WeakMap<RpcSession, WeakSet<RpcSession>>();
const handoffPrepared = new WeakSet<PreparedConnection>();

export function recordHandoff(
  next: RpcSession,
  previous: RpcSession,
  prepared?: PreparedConnection,
): void {
  handoffs.set(next, new WeakSet([previous]));
  if (prepared !== undefined) handoffPrepared.add(prepared);
}

/** True when `next` replaced `previous` in a route upgrade, with no gap between them. */
export function continuesSession(next: RpcSession, previous: RpcSession): boolean {
  return handoffs.get(next)?.has(previous) === true;
}

/** True when `prepared` came from a seamless route upgrade rather than a fresh reconnect. */
export function isHandoffPrepared(prepared: PreparedConnection): boolean {
  return handoffPrepared.has(prepared);
}
