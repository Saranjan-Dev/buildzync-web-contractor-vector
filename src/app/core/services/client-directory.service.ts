import { Observable } from 'rxjs';
import type { ClientDirectorySnapshot } from '../../data/models';

/**
 * Injectable Client Directory contract aligned to BuildZync API v2.4.
 *
 * Swap `ClientDirectoryStubService` for the .NET `ClientDirectoryApiService` in `app.config.ts`
 * with a single provider line change.
 */
export abstract class ClientDirectoryService {
  /** GET /v1/contractor/clients */
  abstract getClientDirectory(): Observable<ClientDirectorySnapshot>;
}
