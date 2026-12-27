// lib/powersync/SupabaseConnector.ts
import { isFatalSyncError } from "./sync-errors";
import { addRejection } from "./sync-rejections";
import {
  AbstractPowerSyncDatabase,
  CrudEntry,
  PowerSyncBackendConnector,
  PowerSyncCredentials,
} from '@powersync/web';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser-client';
import type { SupabaseClient } from '@supabase/supabase-js';


export class SupabaseConnector implements PowerSyncBackendConnector {
  readonly client: SupabaseClient;

  constructor() {
    // localStorage-backed client (see browser-client.ts) — cookie-based
    // sessions are blocked when the app is embedded in a preview iframe.
    this.client = getSupabaseBrowserClient();
  }

  // ============ PowerSync Required Methods ============
  
  async fetchCredentials(): Promise<PowerSyncCredentials | null> {
    const endpoint = process.env.NEXT_PUBLIC_POWERSYNC_URL || "";
    if (!/^https?:\/\//.test(endpoint) || endpoint.includes("YOUR_")) {
      // Offline-first local mode — no sync server configured.
      return null;
    }
    const {
      data: { session },
      error,
    } = await this.client.auth.getSession();

    if (error || !session) {
      console.error('Could not fetch Supabase credentials:', error);
      return null;
    }

    if (process.env.NODE_ENV !== 'production') console.log('✅ PowerSync session active');

    return {
      endpoint,
      token: session.access_token ?? '',
      expiresAt: session.expires_at
        ? new Date(session.expires_at * 1000)
        : undefined,
    };
  }

  async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
    const transaction = await database.getNextCrudTransaction();

    if (!transaction) {
      return;
    }

    let lastOp: CrudEntry | null = null;

    try {
      for (const op of transaction.crud) {
        lastOp = op;
        const table = this.client.from(op.table);
        let result: { error?: { message: string; code: string } | null } | undefined;

        switch (op.op) {
          case 'PUT':
            const record = { ...op.opData, id: op.id };
            result = await table.upsert(record);
            break;

          case 'PATCH':
            result = await table.update(op.opData ?? {}).eq('id', op.id);
            break;

          case 'DELETE':
            result = await table.delete().eq('id', op.id);
            break;
        }

        if (result?.error) {
          console.error('❌ Supabase operation error:', result.error);
          // Keep the PostgREST/Postgres code on the thrown error: without it,
          // FATAL_RESPONSE_CODES never matches and one rejected write (e.g. an
          // RLS denial, code 42501) retries forever and blocks every later upload.
          const err = new Error(
            `Could not update Supabase. Error: ${result.error.message}`
          ) as Error & { code?: string };
          err.code = result.error.code;
          throw err;
        }
      }

      await transaction.complete();
      if (process.env.NODE_ENV !== 'production') console.log('✅ Local changes synced to Supabase');
    } catch (ex) {
      const code = (ex as { code?: unknown } | null)?.code;
      console.debug('⚠️ Upload error:', ex);

      if (isFatalSyncError(code)) {
        console.error(`❌ Fatal error - discarding transaction:`, lastOp, ex);
        // Surface the drop so the UI / audit can show it (a rejected register
        // write must never disappear silently).
        if (typeof window !== 'undefined' && lastOp) {
          // Persist directly: the banner may not be mounted yet during startup sync.
          addRejection({ table: lastOp.table, op: lastOp.op, id: lastOp.id, code: String(code) });
        }
        await transaction.complete();
      } else {
        throw ex;
      }
    }
  }
}

// That's it! No auth methods here!
