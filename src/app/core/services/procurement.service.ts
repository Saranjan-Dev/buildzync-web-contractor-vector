import { Observable } from 'rxjs';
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
} from '../../data/models';

export interface ListVendorsQuery {
  readonly category?: string;
  readonly search?: string;
  readonly includeInactive?: boolean;
}

/**
 * Injectable service contract for Phase-2 Procurement (Vendors, Material Requests, Purchase Orders).
 */
export abstract class ProcurementService {
  /** GET /v1/contractor/vendors */
  abstract listVendors(query?: ListVendorsQuery): Observable<readonly ProcurementVendor[]>;

  /** POST /v1/contractor/vendors */
  abstract createVendor(payload: CreateVendorPayload): Observable<ProcurementVendor>;

  /** PATCH /v1/contractor/vendors/{vendorId} */
  abstract updateVendor(
    vendorId: string,
    payload: UpdateVendorPayload,
  ): Observable<ProcurementVendor>;

  /** GET /v1/projects/{projectId}/materials/requests */
  abstract listMaterialRequests(
    projectId: string,
    status?: LiveMaterialRequestStatus,
  ): Observable<readonly ProjectMaterialRequest[]>;

  /** POST /v1/projects/{projectId}/materials/requests */
  abstract createMaterialRequest(
    projectId: string,
    payload: CreateMaterialRequestPayload,
  ): Observable<ProjectMaterialRequest>;

  /** POST /v1/projects/{projectId}/materials/requests/{requestId}/approve */
  abstract approveMaterialRequest(
    projectId: string,
    requestId: string,
    payload?: ApproveMaterialRequestPayload,
  ): Observable<ProjectMaterialRequest>;

  /** POST /v1/projects/{projectId}/materials/requests/{requestId}/reject */
  abstract rejectMaterialRequest(
    projectId: string,
    requestId: string,
    payload: RejectMaterialRequestPayload,
  ): Observable<ProjectMaterialRequest>;

  /** GET /v1/contractor/projects/{projectId}/purchase-orders */
  abstract listPurchaseOrders(
    projectId: string,
    status?: LivePurchaseOrderStatus,
  ): Observable<readonly ProcurementPurchaseOrder[]>;

  /** GET /v1/contractor/projects/{projectId}/purchase-orders/{poId} */
  abstract getPurchaseOrder(
    projectId: string,
    poId: string,
  ): Observable<ProcurementPurchaseOrder>;

  /** POST /v1/contractor/projects/{projectId}/purchase-orders */
  abstract createPurchaseOrder(
    projectId: string,
    payload: CreatePurchaseOrderPayload,
  ): Observable<ProcurementPurchaseOrder>;

  /** PATCH /v1/contractor/projects/{projectId}/purchase-orders/{poId}/status */
  abstract updatePurchaseOrderStatus(
    projectId: string,
    poId: string,
    payload: UpdatePurchaseOrderStatusPayload,
  ): Observable<ProcurementPurchaseOrder>;
}
