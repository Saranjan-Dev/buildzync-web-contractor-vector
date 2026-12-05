import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendCommandReceipt,
  BackendContractorCostingSummaryResponse,
  BackendContractorExpenseResponse,
  BackendCostPlanLineResponse,
  BackendMachineryRentalResponse,
} from '../../core/http/backend-dtos';
import {
  lkrToMinorUnitsNumber,
  mapCommandReceipt,
  mapContractorExpenseResponse,
  mapCostPlanLineResponse,
  mapCostingSummaryResponse,
  mapMachineryRentalResponse,
  nullableLkrToMinorUnitsNumber,
} from '../../core/http/backend-mappers';
import { CostingService, type ListExpensesQuery } from '../../core/services/costing.service';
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
} from '../models';

@Injectable()
export class HttpCostingService extends CostingService {
  private readonly api = inject(ApiService);

  override getCostingSummary(projectId: string): Observable<ContractorCostingSummary | null> {
    return this.api
      .get<BackendContractorCostingSummaryResponse>(
        `/contractor/projects/${projectId}/costing/summary`,
      )
      .pipe(
        map(mapCostingSummaryResponse),
        catchError(() => of(null)),
      );
  }

  override listCostPlan(
    projectId: string,
    category?: string,
    milestoneId?: string,
  ): Observable<readonly CostPlanItem[]> {
    return this.api
      .get<readonly BackendCostPlanLineResponse[]>(
        `/contractor/projects/${projectId}/cost-plan`,
        {
          params: {
            category: category?.trim() || undefined,
            milestoneId: milestoneId || undefined,
          },
        },
      )
      .pipe(
        map((items) => (items ?? []).map(mapCostPlanLineResponse)),
        catchError(() => of([] as readonly CostPlanItem[])),
      );
  }

  override createCostPlanLine(
    projectId: string,
    payload: CreateCostPlanItemPayload,
  ): Observable<CostPlanItem> {
    return this.api
      .post<BackendCostPlanLineResponse>(`/contractor/projects/${projectId}/cost-plan`, {
        category: payload.category.trim(),
        subcategory: payload.subcategory.trim(),
        milestoneId: payload.milestoneId || null,
        plannedCostMinorUnits: lkrToMinorUnitsNumber(payload.plannedCostLkr),
        committedCostMinorUnits: lkrToMinorUnitsNumber(payload.committedCostLkr),
        actualCostMinorUnits: lkrToMinorUnitsNumber(payload.actualCostLkr),
        notes: payload.notes?.trim() || null,
      })
      .pipe(map(mapCostPlanLineResponse));
  }

  override updateCostPlanLine(
    projectId: string,
    itemId: string,
    payload: UpdateCostPlanItemPayload,
  ): Observable<CostPlanItem> {
    return this.api
      .patch<BackendCostPlanLineResponse>(
        `/contractor/projects/${projectId}/cost-plan/${itemId}`,
        {
          category: payload.category !== undefined ? payload.category.trim() : undefined,
          subcategory: payload.subcategory !== undefined ? payload.subcategory.trim() : undefined,
          milestoneId: payload.milestoneId !== undefined ? payload.milestoneId || null : undefined,
          plannedCostMinorUnits:
            payload.plannedCostLkr !== undefined
              ? nullableLkrToMinorUnitsNumber(payload.plannedCostLkr)
              : undefined,
          committedCostMinorUnits:
            payload.committedCostLkr !== undefined
              ? nullableLkrToMinorUnitsNumber(payload.committedCostLkr)
              : undefined,
          actualCostMinorUnits:
            payload.actualCostLkr !== undefined
              ? nullableLkrToMinorUnitsNumber(payload.actualCostLkr)
              : undefined,
          notes: payload.notes !== undefined ? payload.notes.trim() || null : undefined,
          expectedRowVersion: payload.expectedRowVersion,
        },
      )
      .pipe(map(mapCostPlanLineResponse));
  }

  override listExpenses(
    projectId: string,
    query?: ListExpensesQuery,
  ): Observable<readonly InternalContractorExpense[]> {
    return this.api
      .get<readonly BackendContractorExpenseResponse[]>(
        `/contractor/projects/${projectId}/expenses`,
        {
          params: {
            category: query?.category?.trim() || undefined,
            vendorId: query?.vendorId || undefined,
            fromDate: query?.fromDate || undefined,
            toDate: query?.toDate || undefined,
          },
        },
      )
      .pipe(
        map((items) => (items ?? []).map(mapContractorExpenseResponse)),
        catchError(() => of([] as readonly InternalContractorExpense[])),
      );
  }

  override createExpense(
    projectId: string,
    payload: CreateExpensePayload,
  ): Observable<InternalContractorExpense> {
    return this.api
      .post<BackendContractorExpenseResponse>(`/contractor/projects/${projectId}/expenses`, {
        category: payload.category.trim(),
        description: payload.description.trim(),
        amountMinorUnits: lkrToMinorUnitsNumber(payload.amountLkr),
        expenseDate: payload.expenseDate || null,
        paymentMode: payload.paymentMode,
        vendorId: payload.vendorId || null,
        paidTo: payload.paidTo?.trim() || null,
        paymentReference: payload.paymentReference?.trim() || null,
        fileUrl: payload.fileUrl?.trim() || null,
        milestoneId: payload.milestoneId || null,
        costPlanLineId: payload.costPlanLineId || null,
        notes: payload.notes?.trim() || null,
      })
      .pipe(map(mapContractorExpenseResponse));
  }

  override deleteExpense(projectId: string, expenseId: string): Observable<CommandReceipt> {
    return this.api
      .delete<BackendCommandReceipt>(
        `/contractor/projects/${projectId}/expenses/${expenseId}`,
      )
      .pipe(map(mapCommandReceipt));
  }

  override listMachineryRentals(
    projectId: string,
    status?: MachineryRentalStatus,
  ): Observable<readonly MachineryRentalItem[]> {
    return this.api
      .get<readonly BackendMachineryRentalResponse[]>(
        `/contractor/projects/${projectId}/machinery-rentals`,
        {
          params: status ? { status } : undefined,
        },
      )
      .pipe(
        map((items) => (items ?? []).map(mapMachineryRentalResponse)),
        catchError(() => of([] as readonly MachineryRentalItem[])),
      );
  }

  override createMachineryRental(
    projectId: string,
    payload: CreateMachineryRentalPayload,
  ): Observable<MachineryRentalItem> {
    return this.api
      .post<BackendMachineryRentalResponse>(
        `/contractor/projects/${projectId}/machinery-rentals`,
        {
          equipmentType: payload.equipmentType.trim(),
          equipmentCategory: payload.equipmentCategory?.trim() || null,
          vendorId: payload.vendorId || null,
          vendorName: payload.vendorName?.trim() || null,
          milestoneId: payload.milestoneId || null,
          rateUnit: payload.rateUnit,
          dailyRateMinorUnits: lkrToMinorUnitsNumber(payload.dailyRateLkr),
          hourlyRateMinorUnits: nullableLkrToMinorUnitsNumber(payload.hourlyRateLkr),
          startDate: payload.startDate,
          endDate: payload.endDate || null,
          unitsUsed: payload.unitsUsed ?? null,
          operatorIncluded: payload.operatorIncluded,
          status: payload.status ?? 'Active',
          notes: payload.notes?.trim() || null,
        },
      )
      .pipe(map(mapMachineryRentalResponse));
  }

  override updateMachineryRental(
    projectId: string,
    rentalId: string,
    payload: UpdateMachineryRentalPayload,
  ): Observable<MachineryRentalItem> {
    return this.api
      .patch<BackendMachineryRentalResponse>(
        `/contractor/projects/${projectId}/machinery-rentals/${rentalId}`,
        {
          equipmentType:
            payload.equipmentType !== undefined ? payload.equipmentType.trim() : undefined,
          equipmentCategory:
            payload.equipmentCategory !== undefined
              ? payload.equipmentCategory.trim() || null
              : undefined,
          vendorId: payload.vendorId !== undefined ? payload.vendorId || null : undefined,
          vendorName:
            payload.vendorName !== undefined ? payload.vendorName.trim() || null : undefined,
          milestoneId:
            payload.milestoneId !== undefined ? payload.milestoneId || null : undefined,
          rateUnit: payload.rateUnit,
          dailyRateMinorUnits:
            payload.dailyRateLkr !== undefined
              ? nullableLkrToMinorUnitsNumber(payload.dailyRateLkr)
              : undefined,
          hourlyRateMinorUnits:
            payload.hourlyRateLkr !== undefined
              ? nullableLkrToMinorUnitsNumber(payload.hourlyRateLkr)
              : undefined,
          startDate: payload.startDate,
          endDate: payload.endDate !== undefined ? payload.endDate || null : undefined,
          unitsUsed: payload.unitsUsed,
          operatorIncluded: payload.operatorIncluded,
          status: payload.status,
          notes: payload.notes !== undefined ? payload.notes.trim() || null : undefined,
          expectedRowVersion: payload.expectedRowVersion,
        },
      )
      .pipe(map(mapMachineryRentalResponse));
  }
}
