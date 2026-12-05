import { Observable } from 'rxjs';
import type {
  CommandReceipt,
  ContractorCostingSummary,
  CostPlanItem,
  CreateCostPlanItemPayload,
  CreateExpensePayload,
  CreateMachineryRentalPayload,
  InternalContractorExpense,
  MachineryRentalItem,
  MachineryRentalStatus,
  UpdateCostPlanItemPayload,
  UpdateMachineryRentalPayload,
} from '../../data/models';

export interface ListExpensesQuery {
  readonly category?: string;
  readonly vendorId?: string;
  readonly fromDate?: string;
  readonly toDate?: string;
}

/**
 * Injectable service contract for Phase-2 Internal Contractor Costing (ContractorPM only).
 */
export abstract class CostingService {
  /** GET /v1/contractor/projects/{projectId}/costing/summary */
  abstract getCostingSummary(projectId: string): Observable<ContractorCostingSummary | null>;

  /** GET /v1/contractor/projects/{projectId}/cost-plan */
  abstract listCostPlan(
    projectId: string,
    category?: string,
    milestoneId?: string,
  ): Observable<readonly CostPlanItem[]>;

  /** POST /v1/contractor/projects/{projectId}/cost-plan */
  abstract createCostPlanLine(
    projectId: string,
    payload: CreateCostPlanItemPayload,
  ): Observable<CostPlanItem>;

  /** PATCH /v1/contractor/projects/{projectId}/cost-plan/{itemId} */
  abstract updateCostPlanLine(
    projectId: string,
    itemId: string,
    payload: UpdateCostPlanItemPayload,
  ): Observable<CostPlanItem>;

  /** GET /v1/contractor/projects/{projectId}/expenses */
  abstract listExpenses(
    projectId: string,
    query?: ListExpensesQuery,
  ): Observable<readonly InternalContractorExpense[]>;

  /** POST /v1/contractor/projects/{projectId}/expenses */
  abstract createExpense(
    projectId: string,
    payload: CreateExpensePayload,
  ): Observable<InternalContractorExpense>;

  /** DELETE /v1/contractor/projects/{projectId}/expenses/{expenseId} */
  abstract deleteExpense(projectId: string, expenseId: string): Observable<CommandReceipt>;

  /** GET /v1/contractor/projects/{projectId}/machinery-rentals */
  abstract listMachineryRentals(
    projectId: string,
    status?: MachineryRentalStatus,
  ): Observable<readonly MachineryRentalItem[]>;

  /** POST /v1/contractor/projects/{projectId}/machinery-rentals */
  abstract createMachineryRental(
    projectId: string,
    payload: CreateMachineryRentalPayload,
  ): Observable<MachineryRentalItem>;

  /** PATCH /v1/contractor/projects/{projectId}/machinery-rentals/{rentalId} */
  abstract updateMachineryRental(
    projectId: string,
    rentalId: string,
    payload: UpdateMachineryRentalPayload,
  ): Observable<MachineryRentalItem>;
}
