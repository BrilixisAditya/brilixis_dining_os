import { apiRequest } from "../api/client";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type CustomerSessionRole = "host" | "guest";

export interface DiningSessionCredentials {
  restaurantId: string;
  diningSessionId: string;

  role: CustomerSessionRole;

  accessToken: string;
  tokenType: "Bearer";

  expiresInSeconds: number;
  expiresAt: string;

  customerId?: string;
  customerName?: string;

  hostReservationToken?: string;
}

export interface RequestCustomerOtpInput {
  restaurantId: string;
  diningSessionId: string;
  mobileNo: string;
  customerName?: string;
  email?: string;
  hostReservationToken?: string;
}

export interface CustomerOtpRequestResult {
  message: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  reservationExpiresInSeconds: number;
  hostReservationToken: string;
}

export interface VerifyCustomerOtpInput {
  restaurantId: string;
  diningSessionId: string;
  mobileNo: string;
  otp: string;
  hostReservationToken?: string;
}

export interface CustomerSessionCustomer {
  customerId: string;
  restaurantId: string;
  customerName: string;
  mobileNo: string;
  email: string | null;
  verified: boolean;
  verifiedAt: string | null;
}

export interface JoinDiningSessionResult {
  credentials: DiningSessionCredentials;
  restaurantName: string;
  tableName: string;
}

/* -------------------------------------------------------------------------- */
/* Backend response types                                                     */
/* -------------------------------------------------------------------------- */

interface RequestOtpApiResponse {
  success: boolean;
  message: string;

  data: {
    expires_in_seconds: number;
    resend_after_seconds: number;
    reservation_expires_in_seconds: number;
    host_reservation_token: string;
  };
}

interface AuthorizationApiResponse {
  access_token: string;
  token_type: "Bearer";
  expires_in_seconds: number;
  expires_at: string;
}

interface VerifyOtpApiResponse {
  success: boolean;
  message: string;

  // Laravel returns the customer directly inside data.
  data: {
    customer_id: number;
    restaurant_id: number;
    customer_name: string;
    mobile_no: string;
    email: string | null;
    verified: boolean;
    verified_at: string | null;
  };

  authorization: AuthorizationApiResponse;
  host_reservation_token: string;
}

interface JoinDiningSessionApiResponse {
  success: boolean;
  message: string;

  data: {
    restaurant_id: number;
    dining_session_id: number;
    restaurant_name: string;
    table_name: string;
    role: "guest";

    authorization: AuthorizationApiResponse;
  };
}

/**
 * Response returned by Laravel's dining-session/me endpoint.
 */
interface DiningSessionMeApiResponse {
  success: boolean;
  message: string;

  data: {
    role: CustomerSessionRole;
    restaurant_id: number;
    dining_session_id: number;
    customer_id: number | null;
    expires_at: string;
  };
}

/**
 * Response returned when a dining-session credential is revoked.
 */
interface LeaveDiningSessionApiResponse {
  success: boolean;
  message: string;
}

/* -------------------------------------------------------------------------- */
/* Session credential storage                                                 */
/* -------------------------------------------------------------------------- */

const STORAGE_VERSION = 1;

const STORAGE_PREFIX = "brilixis:customer-session-auth";

interface StoredDiningSessionRecord {
  version: number;

  restaurantId: string;
  diningSessionId: string;

  role?: CustomerSessionRole;

  accessToken?: string;
  tokenType?: "Bearer";

  expiresInSeconds?: number;
  expiresAt?: string;

  customerId?: string;
  customerName?: string;

  hostReservationToken?: string;
  hostReservationExpiresAt?: string;
}

function getStorageKey(restaurantId: string, diningSessionId: string): string {
  return `${STORAGE_PREFIX}:v${STORAGE_VERSION}:${restaurantId}:${diningSessionId}`;
}

function readStoredRecord(
  restaurantId: string,
  diningSessionId: string,
): StoredDiningSessionRecord | null {
  const key = getStorageKey(restaurantId, diningSessionId);

  try {
    const storedValue = sessionStorage.getItem(key);

    if (!storedValue) return null;

    const parsed: unknown = JSON.parse(storedValue);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("version" in parsed) ||
      parsed.version !== STORAGE_VERSION ||
      !("restaurantId" in parsed) ||
      parsed.restaurantId !== restaurantId ||
      !("diningSessionId" in parsed) ||
      parsed.diningSessionId !== diningSessionId
    ) {
      sessionStorage.removeItem(key);
      return null;
    }

    const record = parsed as StoredDiningSessionRecord;

    // Do not return an expired access credential.
    if (record.expiresAt && Date.parse(record.expiresAt) <= Date.now()) {
      delete record.accessToken;
      delete record.tokenType;
      delete record.expiresAt;
      delete record.expiresInSeconds;
      delete record.role;
      delete record.customerId;
      delete record.customerName;
    }

    // Host reservation has its own shorter expiry.
    if (
      record.hostReservationExpiresAt &&
      Date.parse(record.hostReservationExpiresAt) <= Date.now()
    ) {
      delete record.hostReservationToken;
      delete record.hostReservationExpiresAt;
    }

    saveStoredRecord(record);

    return record;
  } catch (error) {
    console.warn("Unable to read customer session credentials:", error);

    try {
      sessionStorage.removeItem(key);
    } catch {
      // Browser storage may be unavailable.
    }

    return null;
  }
}

function saveStoredRecord(record: StoredDiningSessionRecord): void {
  try {
    sessionStorage.setItem(
      getStorageKey(record.restaurantId, record.diningSessionId),
      JSON.stringify(record),
    );
  } catch (error) {
    console.warn("Unable to save customer session credentials:", error);
  }
}

/**
 * Get unexpired host or guest credentials for a dining session.
 */
export function getDiningSessionCredentials(
  restaurantId: string,
  diningSessionId: string,
): DiningSessionCredentials | null {
  const record = readStoredRecord(restaurantId, diningSessionId);

  if (
    !record?.accessToken ||
    !record.expiresAt ||
    !record.role ||
    Date.parse(record.expiresAt) <= Date.now()
  ) {
    return null;
  }

  return {
    restaurantId: record.restaurantId,
    diningSessionId: record.diningSessionId,

    role: record.role,

    accessToken: record.accessToken,
    tokenType: record.tokenType ?? "Bearer",

    expiresInSeconds: record.expiresInSeconds ?? 0,
    expiresAt: record.expiresAt,

    customerId: record.customerId,
    customerName: record.customerName,

    hostReservationToken:
      getHostReservationToken(restaurantId, diningSessionId) ?? undefined,
  };
}

/**
 * Retrieve the host reservation token while it remains valid.
 */
export function getHostReservationToken(
  restaurantId: string,
  diningSessionId: string,
): string | null {
  const record = readStoredRecord(restaurantId, diningSessionId);

  if (
    !record?.hostReservationToken ||
    !record.hostReservationExpiresAt ||
    Date.parse(record.hostReservationExpiresAt) <= Date.now()
  ) {
    return null;
  }

  return record.hostReservationToken;
}

/**
 * Remove credentials after leaving or ending a customer session.
 */
export function clearDiningSessionCredentials(
  restaurantId: string,
  diningSessionId: string,
): void {
  try {
    sessionStorage.removeItem(getStorageKey(restaurantId, diningSessionId));
  } catch (error) {
    console.warn("Unable to clear customer session credentials:", error);
  }
}

/* -------------------------------------------------------------------------- */
/* ID validation                                                              */
/* -------------------------------------------------------------------------- */

function parseDatabaseId(value: string, fieldName: string): number {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error(`Invalid ${fieldName}.`);
  }

  return id;
}

/* -------------------------------------------------------------------------- */
/* Host OTP request                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Request or resend the host verification OTP.
 *
 * On a resend, the previously stored host reservation
 * token is reused unless an explicit token is supplied.
 */
export async function requestCustomerOtp(
  input: RequestCustomerOtpInput,
): Promise<CustomerOtpRequestResult> {
  const restaurantId = parseDatabaseId(input.restaurantId, "restaurant ID");

  const diningSessionId = parseDatabaseId(
    input.diningSessionId,
    "dining session ID",
  );

  const previousReservation = getHostReservationToken(
    input.restaurantId,
    input.diningSessionId,
  );

  const reservationToken = input.hostReservationToken ?? previousReservation;

  const response = await apiRequest<RequestOtpApiResponse>(
    "/api/v1/customer/request-otp",
    {
      method: "POST",

      body: JSON.stringify({
        restaurant_id: restaurantId,
        dining_session_id: diningSessionId,
        mobile_no: input.mobileNo,

        ...(input.customerName ? { customer_name: input.customerName } : {}),

        ...(input.email ? { email: input.email } : {}),

        ...(reservationToken
          ? { host_reservation_token: reservationToken }
          : {}),
      }),
    },
  );

  if (!response.success || !response.data?.host_reservation_token) {
    throw new Error(response.message || "Unable to request customer OTP.");
  }

  const result: CustomerOtpRequestResult = {
    message: response.message,
    expiresInSeconds: response.data.expires_in_seconds,
    resendAfterSeconds: response.data.resend_after_seconds,
    reservationExpiresInSeconds: response.data.reservation_expires_in_seconds,
    hostReservationToken: response.data.host_reservation_token,
  };

  /*
   * Preserve the reservation between OTP request and verification,
   * including browser refreshes in the same tab.
   */
  const existingRecord = readStoredRecord(
    input.restaurantId,
    input.diningSessionId,
  );

  saveStoredRecord({
    ...existingRecord,

    version: STORAGE_VERSION,

    restaurantId: input.restaurantId,
    diningSessionId: input.diningSessionId,

    hostReservationToken: result.hostReservationToken,

    hostReservationExpiresAt: new Date(
      Date.now() + result.reservationExpiresInSeconds * 1000,
    ).toISOString(),
  });

  return result;
}

/* -------------------------------------------------------------------------- */
/* Host OTP verification                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Verify the host OTP and store the issued host access credential.
 */
export async function verifyCustomerOtp(
  input: VerifyCustomerOtpInput,
): Promise<{
  customer: CustomerSessionCustomer;
  credentials: DiningSessionCredentials;
}> {
  const restaurantId = parseDatabaseId(input.restaurantId, "restaurant ID");

  const diningSessionId = parseDatabaseId(
    input.diningSessionId,
    "dining session ID",
  );

  const reservationToken =
    input.hostReservationToken ??
    getHostReservationToken(input.restaurantId, input.diningSessionId);

  if (!reservationToken) {
    throw new Error(
      "Host reservation is missing or expired. Please request a new OTP.",
    );
  }

  const response = await apiRequest<VerifyOtpApiResponse>(
    "/api/v1/customer/verify-otp",
    {
      method: "POST",

      body: JSON.stringify({
        restaurant_id: restaurantId,
        dining_session_id: diningSessionId,
        mobile_no: input.mobileNo,
        otp: input.otp,
        host_reservation_token: reservationToken,
      }),
    },
  );

  if (!response.success || !response.authorization?.access_token) {
    throw new Error(response.message || "Unable to verify customer OTP.");
  }

  const customer = response.data;
  const authorization = response.authorization;

  const existingRecord = readStoredRecord(
    input.restaurantId,
    input.diningSessionId,
  );

  const credentials: DiningSessionCredentials = {
    restaurantId: String(customer.restaurant_id),
    diningSessionId: input.diningSessionId,

    role: "host",

    accessToken: authorization.access_token,
    tokenType: authorization.token_type,

    expiresInSeconds: authorization.expires_in_seconds,
    expiresAt: authorization.expires_at,

    customerId: String(customer.customer_id),
    customerName: customer.customer_name,

    hostReservationToken: response.host_reservation_token,
  };

  saveStoredRecord({
    ...existingRecord,

    version: STORAGE_VERSION,

    restaurantId: credentials.restaurantId,
    diningSessionId: credentials.diningSessionId,

    role: credentials.role,

    accessToken: credentials.accessToken,
    tokenType: credentials.tokenType,

    expiresInSeconds: credentials.expiresInSeconds,
    expiresAt: credentials.expiresAt,

    customerId: credentials.customerId,
    customerName: credentials.customerName,

    hostReservationToken: response.host_reservation_token,

    // Keep the original reservation expiry.
    hostReservationExpiresAt: existingRecord?.hostReservationExpiresAt,
  });

  return {
    customer: {
      customerId: String(customer.customer_id),
      restaurantId: String(customer.restaurant_id),
      customerName: customer.customer_name,
      mobileNo: customer.mobile_no,
      email: customer.email,
      verified: customer.verified,
      verifiedAt: customer.verified_at,
    },

    credentials,
  };
}

/* -------------------------------------------------------------------------- */
/* Guest dining-session join                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Join an existing open dining session as an anonymous guest.
 *
 * Each guest browser receives its own access credential.
 */
export async function joinDiningSession(
  qrToken: string,
  diningSessionId: string,
): Promise<JoinDiningSessionResult> {
  const parsedSessionId = parseDatabaseId(diningSessionId, "dining session ID");

  const response = await apiRequest<JoinDiningSessionApiResponse>(
    "/api/v1/customer/dining-session/join",
    {
      method: "POST",

      body: JSON.stringify({
        qr_token: qrToken,
        dining_session_id: parsedSessionId,
      }),
    },
  );

  const data = response.data;

  if (
    !response.success ||
    data.role !== "guest" ||
    !data.authorization?.access_token
  ) {
    throw new Error(response.message || "Unable to join the dining session.");
  }

  const credentials: DiningSessionCredentials = {
    restaurantId: String(data.restaurant_id),
    diningSessionId: String(data.dining_session_id),

    role: "guest",

    accessToken: data.authorization.access_token,
    tokenType: data.authorization.token_type,

    expiresInSeconds: data.authorization.expires_in_seconds,
    expiresAt: data.authorization.expires_at,
  };

  // Every guest credential is stored independently for this session.
  saveStoredRecord({
    version: STORAGE_VERSION,

    restaurantId: credentials.restaurantId,
    diningSessionId: credentials.diningSessionId,

    role: credentials.role,

    accessToken: credentials.accessToken,
    tokenType: credentials.tokenType,

    expiresInSeconds: credentials.expiresInSeconds,
    expiresAt: credentials.expiresAt,
  });

  return {
    credentials,
    restaurantName: data.restaurant_name,
    tableName: data.table_name,
  };
}

/**
 * Validate a stored host/guest credential with Laravel.
 *
 * The server remains the authority on whether the credential
 * is valid, revoked or associated with the requested session.
 */
export async function getMyDiningSession(
  restaurantId: string,
  diningSessionId: string,
): Promise<DiningSessionCredentials> {
  /*
   * Retrieve the locally stored credential.
   * Never fall back to the staff Sanctum token.
   */
  const credentials = getDiningSessionCredentials(
    restaurantId,
    diningSessionId,
  );

  if (!credentials) {
    throw new Error("Dining-session credentials are missing or expired.");
  }

  const response = await apiRequest<DiningSessionMeApiResponse>(
    "/api/v1/customer/dining-session/me",
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${credentials.accessToken}`,
      },
    },
  );

  const identity = response.data;

  /*
   * Confirm the server returned the exact session
   * and participant role expected by this browser.
   */
  if (
    !response.success ||
    String(identity.restaurant_id) !== restaurantId ||
    String(identity.dining_session_id) !== diningSessionId ||
    identity.role !== credentials.role
  ) {
    throw new Error(
      "Dining-session credentials do not match the current session.",
    );
  }

  const expiresAt = Date.parse(identity.expires_at);

  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
    clearDiningSessionCredentials(restaurantId, diningSessionId);

    throw new Error("Dining-session access has expired.");
  }

  /*
   * Use the expiration returned by Laravel rather than
   * trusting only the previously stored browser value.
   */
  const updatedCredentials: DiningSessionCredentials = {
    ...credentials,

    customerId:
      identity.customer_id !== null ? String(identity.customer_id) : undefined,

    expiresAt: identity.expires_at,

    expiresInSeconds: Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)),
  };

  const existingRecord = readStoredRecord(restaurantId, diningSessionId);

  if (existingRecord) {
    saveStoredRecord({
      ...existingRecord,
      customerId: updatedCredentials.customerId,
      expiresAt: updatedCredentials.expiresAt,
      expiresInSeconds: updatedCredentials.expiresInSeconds,
    });
  }

  return updatedCredentials;
}

/**
 * Revoke the current customer's dining-session credential.
 *
 * The local credential is removed only after the server
 * confirms successful revocation.
 */
export async function leaveDiningSession(
  restaurantId: string,
  diningSessionId: string,
): Promise<LeaveDiningSessionApiResponse> {
  const credentials = getDiningSessionCredentials(
    restaurantId,
    diningSessionId,
  );

  /*
   * If the credential has already expired locally,
   * there is no valid access token to revoke.
   * Remove the remaining local session data.
   */
  if (!credentials) {
    clearDiningSessionCredentials(restaurantId, diningSessionId);

    return {
      success: true,
      message: "Local dining-session credentials cleared.",
    };
  }

  /*
   * Ask Laravel to revoke the exact bearer credential.
   */
  const response = await apiRequest<LeaveDiningSessionApiResponse>(
    "/api/v1/customer/dining-session/leave",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${credentials.accessToken}`,
      },
    },
  );

  if (!response.success) {
    throw new Error(response.message || "Unable to leave dining session.");
  }

  /*
   * Clear local credentials only after successful server revocation.
   *
   * If a network error occurs, retain the credential so the
   * user can retry instead of leaving inconsistent local state.
   */
  clearDiningSessionCredentials(restaurantId, diningSessionId);

  return response;
}
