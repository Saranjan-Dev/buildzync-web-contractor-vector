import { Observable } from 'rxjs';
import type { ContractorDashboardSnapshot } from '../../data/models';

/**
 * Injectable Contractor Dashboard contract aligned to BuildZync API v2.4.
 *
 * Swap `DashboardStubService` for the .NET `DashboardApiService` in `app.config.ts`
 * with a single provider line change.
 */
export abstract class DashboardService {
  /** GET /v1/contractor/dashboard */
  abstract getDashboardSnapshot(): Observable<ContractorDashboardSnapshot>;
}
