import type { SupabaseClient } from '@supabase/supabase-js';

export type Op = [method: string, args: unknown[]];
export interface QueryCall {
  table: string;
  ops: Op[];
}
export type Result = { data: unknown; error: { message: string; code?: string } | null };

/** A minimal stand-in for the Supabase query builder: records each chained call, answers via `respond`. */
export function fakeClient(
  respond: (call: QueryCall) => Result,
  rpc: (name: string, args: Record<string, unknown>) => Result = () => ({ data: null, error: null }),
) {
  const calls: QueryCall[] = [];
  const rpcCalls: [string, Record<string, unknown>][] = [];
  const from = (table: string) => {
    const call: QueryCall = { table, ops: [] };
    calls.push(call);
    const builder: object = new Proxy(
      {},
      {
        get(_target, prop) {
          if (prop === 'then') {
            return (resolve: (r: Result) => unknown, reject: (e: unknown) => unknown) =>
              Promise.resolve()
                .then(() => respond(call))
                .then(resolve, reject);
          }
          return (...args: unknown[]) => {
            call.ops.push([String(prop), args]);
            return builder;
          };
        },
      },
    );
    return builder;
  };
  const client = {
    from,
    rpc: async (name: string, args: Record<string, unknown>) => {
      rpcCalls.push([name, args]);
      return rpc(name, args);
    },
  } as unknown as SupabaseClient;
  return { client, calls, rpcCalls };
}
