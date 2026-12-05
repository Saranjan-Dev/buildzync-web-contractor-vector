import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { ApiService } from '../../core/http/api.service';
import type {
  BackendMaterialRequestResponse,
  BackendPurchaseOrderDetailResponse,
  BackendVendorResponse,
} from '../../core/http/backend-dtos';
import {
  lkrToMinorUnits,
  mapMaterialRequestResponse,
  mapPurchaseOrderDetailResponse,
  mapVendorResponse,
} from '../../core/http/backend-mappers';
import {
  type ListVendorsQuery,
  ProcurementService,
} from '../../core/services/procurement.service';
import type {
  ApproveMaterialRequestPayload,
  CreateMaterialRequestPayload,
  CreatePurchaseOrderPayload,
  CreateVendorPayload,
  LiveMaterialRequestStatus,
  LivePurchaseOrderStatus,
  ProcurementPurchaseOrder,
  ProcurementVendor,
  ProjectMaterialRequest,
  RejectMaterialRequestPayload,
  UpdatePurchaseOrderStatusPayload,
  UpdateVendorPayload,
} from '../models';

@Injectable()
export class HttpProcurementService extends ProcurementService {
  private readonly api = inject(ApiService);

  override listVendors(query?: ListVendorsQuery): Observable<readonly ProcurementVendor[]> {
    return this.api
      .get<readonly BackendVendorResponse[]>('/contractor/vendors', {
        params: {
          category: query?.category?.trim() || undefined,
          search: query?.search?.trim() || undefined,
          includeInactive: query?.includeInactive ?? false,
        },
      })
      .pipe(
        map((items) => (items ?? []).map(mapVendorResponse)),
        catchError(() => of([] as readonly ProcurementVendor[])),
      );
  }

  override createVendor(payload: CreateVendorPayload): Observable<ProcurementVendor> {
    return this.api
      .post<BackendVendorResponse>('/contractor/vendors', {
        name: payload.name.trim(),
        phone: payload.phone.trim(),
        category: payload.category.trim(),
        contactPerson: payload.contactPerson?.trim() || null,
        email: payload.email?.trim() || null,
        address: payload.address?.trim() || null,
        taxRegNo: payload.taxRegNo?.trim() || null,
        notes: payload.notes?.trim() || null,
      })
      .pipe(map(mapVendorResponse));
  }

  override updateVendor(
    vendorId: string,
    payload: UpdateVendorPayload,
  ): Observable<ProcurementVendor> {
    return this.api
      .patch<BackendVendorResponse>(`/contractor/vendors/${vendorId}`, {
        name: payload.name !== undefined ? payload.name.trim() : undefined,
        contactPerson:
          payload.contactPerson !== undefined ? payload.contactPerson.trim() || null : undefined,
        phone: payload.phone !== undefined ? payload.phone.trim() : undefined,
        email: payload.email !== undefined ? payload.email.trim() || null : undefined,
        category: payload.category !== undefined ? payload.category.trim() : undefined,
        address: payload.address !== undefined ? payload.address.trim() || null : undefined,
        taxRegNo: payload.taxRegNo !== undefined ? payload.taxRegNo.trim() || null : undefined,
        notes: payload.notes !== undefined ? payload.notes.trim() || null : undefined,
        isActive: payload.isActive,
        expectedRowVersion: payload.expectedRowVersion,
      })
      .pipe(map(mapVendorResponse));
  }

  override listMaterialRequests(
    projectId: string,
    status?: LiveMaterialRequestStatus,
  ): Observable<readonly ProjectMaterialRequest[]> {
    return this.api
      .get<readonly BackendMaterialRequestResponse[]>(
        `/projects/${projectId}/materials/requests`,
        {
          params: status ? { status } : undefined,
        },
      )
      .pipe(
        map((items) => (items ?? []).map(mapMaterialRequestResponse)),
        catchError(() => of([] as readonly ProjectMaterialRequest[])),
      );
  }

  override createMaterialRequest(
    projectId: string,
    payload: CreateMaterialRequestPayload,
  ): Observable<ProjectMaterialRequest> {
    return this.api
      .post<BackendMaterialRequestResponse>(`/projects/${projectId}/materials/requests`, {
        materialName: payload.materialName.trim(),
        specification: payload.specification?.trim() || null,
        quantity: payload.quantity,
        unit: payload.unit.trim(),
        needByDate: payload.needByDate || null,
        taskId: payload.taskId || null,
        linkedDecisionId: payload.linkedDecisionId || null,
        notes: payload.notes?.trim() || null,
      })
      .pipe(map(mapMaterialRequestResponse));
  }

  override approveMaterialRequest(
    projectId: string,
    requestId: string,
    payload?: ApproveMaterialRequestPayload,
  ): Observable<ProjectMaterialRequest> {
    return this.api
      .post<BackendMaterialRequestResponse>(
        `/projects/${projectId}/materials/requests/${requestId}/approve`,
        {
          reviewNotes: payload?.reviewNotes?.trim() || null,
          expectedRowVersion: payload?.expectedRowVersion,
        },
      )
      .pipe(map(mapMaterialRequestResponse));
  }

  override rejectMaterialRequest(
    projectId: string,
    requestId: string,
    payload: RejectMaterialRequestPayload,
  ): Observable<ProjectMaterialRequest> {
    return this.api
      .post<BackendMaterialRequestResponse>(
        `/projects/${projectId}/materials/requests/${requestId}/reject`,
        {
          rejectionReason: payload.rejectionReason.trim(),
          expectedRowVersion: payload.expectedRowVersion,
        },
      )
      .pipe(map(mapMaterialRequestResponse));
  }

  override listPurchaseOrders(
    projectId: string,
    status?: LivePurchaseOrderStatus,
  ): Observable<readonly ProcurementPurchaseOrder[]> {
    return this.api
      .get<readonly BackendPurchaseOrderDetailResponse[]>(
        `/contractor/projects/${projectId}/purchase-orders`,
        {
          params: status ? { status } : undefined,
        },
      )
      .pipe(
        map((items) => (items ?? []).map(mapPurchaseOrderDetailResponse)),
        catchError(() => of([] as readonly ProcurementPurchaseOrder[])),
      );
  }

  override getPurchaseOrder(
    projectId: string,
    poId: string,
  ): Observable<ProcurementPurchaseOrder> {
    return this.api
      .get<BackendPurchaseOrderDetailResponse>(
        `/contractor/projects/${projectId}/purchase-orders/${poId}`,
      )
      .pipe(map(mapPurchaseOrderDetailResponse));
  }

  override createPurchaseOrder(
    projectId: string,
    payload: CreatePurchaseOrderPayload,
  ): Observable<ProcurementPurchaseOrder> {
    return this.api
      .post<BackendPurchaseOrderDetailResponse>(
        `/contractor/projects/${projectId}/purchase-orders`,
        {
          vendorId: payload.vendorId,
          materialRequestId: payload.materialRequestId || null,
          expectedDeliveryDate: payload.expectedDeliveryDate || null,
          deliveryAddress: payload.deliveryAddress?.trim() || null,
          notes: payload.notes?.trim() || null,
          taxMinorUnits: lkrToMinorUnits(payload.taxLkr),
          lineItems: payload.lineItems.map((line) => ({
            description: line.description.trim(),
            unit: line.unit.trim(),
            quantity: line.quantity,
            unitPriceMinorUnits: lkrToMinorUnits(line.unitPriceLkr),
          })),
        },
      )
      .pipe(map(mapPurchaseOrderDetailResponse));
  }

  override updatePurchaseOrderStatus(
    projectId: string,
    poId: string,
    payload: UpdatePurchaseOrderStatusPayload,
  ): Observable<ProcurementPurchaseOrder> {
    return this.api
      .patch<BackendPurchaseOrderDetailResponse>(
        `/contractor/projects/${projectId}/purchase-orders/${poId}/status`,
        {
          status: payload.status,
          reason: payload.reason?.trim() || null,
          expectedRowVersion: payload.expectedRowVersion,
        },
      )
      .pipe(map(mapPurchaseOrderDetailResponse));
  }
}
