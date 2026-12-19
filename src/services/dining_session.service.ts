import { apiRequest } from "./api/client";

export type DiningSessionStatus = "open" | "closed" | "cancelled";

type LaravelDiningSessionStatus = 1 | 2 | 3;

interface LaravelDiningSession {
  id: number;
  restaurant_id: number;
  table_id: number;
  status: LaravelDiningSessionStatus;
  started_at: string;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
  table: {
    id: number;
    table_name: string;
    table_code: string;
  };
}

interface LaravelDiningSessionListResponse {
  success: boolean;
  message: string;
  data: LaravelDiningSession[];
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
}

export interface DiningSession {
  id: number;
  restaurantId: number;
  tableId: number;
  tableName: string;
  tableCode: string;
  status: DiningSessionStatus;
  startedAt: string;
  endedAt: string | null;
}

export interface DiningSessionPagination {
  currentPage: number;
  perPage: number;
  total: number;
  lastPage: number;
}

export interface DiningSessionList {
  sessions: DiningSession[];
  pagination: DiningSessionPagination;
}

export interface DiningSessionBillModifier {
  id: number;
  name: string;
  price: string | number;
}

export interface DiningSessionBillItem {
  id: number;
  itemName: string;
  unitPrice: string | number;
  quantity: number;
  subtotalAmount: string | number;
  modifiers: DiningSessionBillModifier[];
}

export interface DiningSessionBillOrder {
  id: number;
  status: string;
  statusCode: number;
  subtotalAmount: string | number;
  taxAmount: string | number;
  discountAmount: string | number;
  totalAmount: string | number;
  placedAt: string | null;
  includedInBill: boolean;
  items: DiningSessionBillItem[];
}

export interface DiningSessionBill {
  sessionId: number;
  table: {
    id: number;
    tableName: string;
  };
  hostCustomerId: number | null;
  orders: DiningSessionBillOrder[];
  totalAmount: string | number;
  canSettle: boolean;
}

interface LaravelDiningSessionBill {
  session_id: number;
  table: {
    id: number;
    table_name: string;
  };
  host_customer_id: number | null;
  orders: Array<{
    id: number;
    status: string;
    status_code: number;
    subtotal_amount: string | number;
    tax_amount: string | number;
    discount_amount: string | number;
    total_amount: string | number;
    placed_at: string | null;
    included_in_bill: boolean;
    items: Array<{
      id: number;
      item_name: string;
      unit_price: string | number;
      quantity: number;
      subtotal_amount: string | number;
      modifiers: Array<{
        id: number;
        name: string;
        price: string | number;
      }>;
    }>;
  }>;
  total_amount: string | number;
  can_settle: boolean;
}

interface LaravelDiningSessionBillResponse {
  success: boolean;
  message: string;
  data: LaravelDiningSessionBill;
}

export interface CashSettlementResult {
  sessionId: number;
  paymentId: number;
  paymentMethod: string;
  amount: string | number;
  hostCustomerId: number | null;
  receivedByUserId: number;
  paidAt: string | null;
  completedOrderIds: number[];
  sessionStatus: number;
  alreadyPaid: boolean;
}

interface LaravelCashSettlementResponse {
  success: boolean;
  message: string;
  data: {
    session_id: number;
    payment_id: number;
    payment_method: string;
    amount: string | number;
    host_customer_id: number | null;
    received_by_user_id: number;
    paid_at: string | null;
    completed_order_ids: number[];
    session_status: number;
    already_paid: boolean;
  };
}

function normalizeStatus(
  status: LaravelDiningSessionStatus,
): DiningSessionStatus {
  switch (status) {
    case 1:
      return "open";
    case 2:
      return "closed";
    case 3:
      return "cancelled";
  }
}

function normalizeSession(session: LaravelDiningSession): DiningSession {
  return {
    id: session.id,
    restaurantId: session.restaurant_id,
    tableId: session.table_id,
    tableName: session.table.table_name,
    tableCode: session.table.table_code,
    status: normalizeStatus(session.status),
    startedAt: session.started_at,
    endedAt: session.ended_at,
  };
}

export class DiningSessionService {
  static async getSessions(options?: {
    status?: LaravelDiningSessionStatus;
    perPage?: number;
  }): Promise<DiningSessionList> {
    const response = await apiRequest<LaravelDiningSessionListResponse>(
      "/api/v1/restaurant/dining-sessions",
      {
        method: "GET",
        query: {
          status: options?.status,
          per_page: options?.perPage ?? 20,
        },
      },
    );

    return {
      sessions: response.data.map(normalizeSession),
      pagination: {
        currentPage: response.pagination.current_page,
        perPage: response.pagination.per_page,
        total: response.pagination.total,
        lastPage: response.pagination.last_page,
      },
    };
  }

  static async getBill(sessionId: number): Promise<DiningSessionBill> {
    const response = await apiRequest<LaravelDiningSessionBillResponse>(
      `/api/v1/restaurant/dining-sessions/${sessionId}/bill`,
      {
        method: "GET",
      },
    );

    if (!response.success) {
      throw new Error(
        response.message || "Unable to fetch the dining session bill.",
      );
    }

    const bill = response.data;

    return {
      sessionId: bill.session_id,
      table: {
        id: bill.table.id,
        tableName: bill.table.table_name,
      },
      hostCustomerId: bill.host_customer_id,
      totalAmount: bill.total_amount,
      canSettle: bill.can_settle,
      orders: bill.orders.map((order) => ({
        id: order.id,
        status: order.status,
        statusCode: order.status_code,
        subtotalAmount: order.subtotal_amount,
        taxAmount: order.tax_amount,
        discountAmount: order.discount_amount,
        totalAmount: order.total_amount,
        placedAt: order.placed_at,
        includedInBill: order.included_in_bill,
        items: order.items.map((item) => ({
          id: item.id,
          itemName: item.item_name,
          unitPrice: item.unit_price,
          quantity: item.quantity,
          subtotalAmount: item.subtotal_amount,
          modifiers: item.modifiers,
        })),
      })),
    };
  }

  static async settleCash(sessionId: number): Promise<CashSettlementResult> {
    const response = await apiRequest<LaravelCashSettlementResponse>(
      `/api/v1/restaurant/dining-sessions/${sessionId}/cash-received`,
      {
        method: "POST",
      },
    );

    if (!response.success) {
      throw new Error(
        response.message || "Unable to settle the dining session.",
      );
    }

    const result = response.data;

    return {
      sessionId: result.session_id,
      paymentId: result.payment_id,
      paymentMethod: result.payment_method,
      amount: result.amount,
      hostCustomerId: result.host_customer_id,
      receivedByUserId: result.received_by_user_id,
      paidAt: result.paid_at,
      completedOrderIds: result.completed_order_ids,
      sessionStatus: result.session_status,
      alreadyPaid: result.already_paid,
    };
  }

  static async closeSession(sessionId: number): Promise<void> {
    const response = await apiRequest<{
      success: boolean;
      message: string;
    }>(`/api/v1/restaurant/dining-sessions/${sessionId}/close`, {
      method: "PATCH",
    });

    if (!response.success) {
      throw new Error(
        response.message || "Unable to close the dining session.",
      );
    }
  }
}
