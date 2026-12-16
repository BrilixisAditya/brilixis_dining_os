import Echo from "laravel-echo";
import Pusher from "pusher-js";

import { API_BASE_URL } from "@/src/services/api/client";

/*
 * Laravel Echo uses Pusher JS internally
 * because Laravel Reverb implements the Pusher protocol.
 */
declare global {
  interface Window {
    Pusher: typeof Pusher;
  }
}

window.Pusher = Pusher;

/*
 * Reusable customer WebSocket connection.
 *
 * We create it only when a verified host/guest
 * credential is available.
 */
let customerEcho: Echo<"reverb"> | null = null;
let activeCustomerToken: string | null = null;

let menuViewerEcho: Echo<"reverb"> | null = null;

let activeMenuViewerQrToken: string | null = null;

let staffEcho: Echo<"reverb"> | null = null;
let activeStaffToken: string | null = null;

/**
 * Create or reuse the authenticated customer Echo connection.
 */
export function getCustomerEcho(accessToken: string): Echo<"reverb"> {
  if (!accessToken.trim()) {
    throw new Error(
      "Dining-session token is required for WebSocket authentication.",
    );
  }

  // Reuse the connection when the credential hasn't changed.
  if (customerEcho && activeCustomerToken === accessToken) {
    return customerEcho;
  }

  // Disconnect an older customer's connection if credentials change.
  customerEcho?.disconnect();

  const appKey = import.meta.env.VITE_REVERB_APP_KEY;
  const wsHost = import.meta.env.VITE_REVERB_HOST;
  const wsPort = Number(import.meta.env.VITE_REVERB_PORT || 8080);
  const scheme = import.meta.env.VITE_REVERB_SCHEME || "http";

  if (!appKey || !wsHost) {
    throw new Error(
      "Reverb configuration is missing. Check the frontend environment variables.",
    );
  }

  if (!Number.isInteger(wsPort) || wsPort < 1 || wsPort > 65535) {
    throw new Error("Invalid Reverb WebSocket port.");
  }

  const forceTLS = scheme === "https";

  /*
   * Reuse the same backend base URL as apiRequest().
   *
   * If VITE_API_BASE_URL is empty, this becomes
   * a same-origin relative endpoint.
   */
  const authEndpoint = `${API_BASE_URL}/api/v1/customer/broadcasting/auth`;

  customerEcho = new Echo<"reverb">({
    broadcaster: "reverb",

    key: appKey,

    wsHost,

    wsPort,
    wssPort: wsPort,

    forceTLS,

    enabledTransports: ["ws", "wss"],

    authEndpoint,

    /*
     * Customer-specific authentication.
     *
     * This is the existing DiningSessionAccess token,
     * NOT the restaurant staff Sanctum token.
     */
    auth: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    },
  });

  activeCustomerToken = accessToken;

  return customerEcho;
}

export function getMenuViewerEcho(qrToken: string): Echo<"reverb"> {
  if (!qrToken.trim()) {
    throw new Error("A valid table QR token is required.");
  }

  // Reuse the existing connection for the same QR token.
  if (menuViewerEcho && activeMenuViewerQrToken === qrToken) {
    return menuViewerEcho;
  }

  // Disconnect a previous menu-viewer connection.
  menuViewerEcho?.disconnect();

  const appKey = import.meta.env.VITE_REVERB_APP_KEY;
  const wsHost = import.meta.env.VITE_REVERB_HOST;
  const wsPort = Number(import.meta.env.VITE_REVERB_PORT || 8080);
  const scheme = import.meta.env.VITE_REVERB_SCHEME || "http";

  if (!appKey || !wsHost) {
    throw new Error("Reverb configuration is incomplete.");
  }

  if (!Number.isInteger(wsPort) || wsPort < 1 || wsPort > 65535) {
    throw new Error("Invalid Reverb WebSocket port.");
  }

  const forceTLS = scheme === "https";

  const authEndpoint = `${API_BASE_URL}/broadcasting/auth`;

  menuViewerEcho = new Echo<"reverb">({
    broadcaster: "reverb",
    key: appKey,

    wsHost,
    wsPort,
    wssPort: wsPort,

    forceTLS,

    enabledTransports: ["ws", "wss"],

    authEndpoint,

    auth: {
      headers: {
        "X-Table-QR-Token": qrToken,
        Accept: "application/json",
      },
    },
  });

  activeMenuViewerQrToken = qrToken;

  return menuViewerEcho;
}

/**
 * Disconnect the customer WebSocket connection.
 */
export function disconnectCustomerEcho(): void {
  customerEcho?.disconnect();

  customerEcho = null;
  activeCustomerToken = null;
}

export function disconnectMenuViewerEcho(): void {
  menuViewerEcho?.disconnect();

  menuViewerEcho = null;
  activeMenuViewerQrToken = null;
}

/**
 * Create or reuse the authenticated staff Echo connection.
 */
export function getStaffEcho(accessToken: string): Echo<"reverb"> {
  if (!accessToken.trim()) {
    throw new Error("Staff authentication token is required.");
  }

  // Reuse the existing connection when the token is unchanged.
  if (staffEcho && activeStaffToken === accessToken) {
    return staffEcho;
  }

  // Disconnect an older staff connection if credentials change.
  staffEcho?.disconnect();

  const appKey = import.meta.env.VITE_REVERB_APP_KEY;
  const wsHost = import.meta.env.VITE_REVERB_HOST;
  const wsPort = Number(import.meta.env.VITE_REVERB_PORT || 8080);
  const scheme = import.meta.env.VITE_REVERB_SCHEME || "http";

  if (!appKey || !wsHost) {
    throw new Error("Reverb configuration is missing.");
  }

  if (!Number.isInteger(wsPort) || wsPort < 1 || wsPort > 65535) {
    throw new Error("Invalid Reverb WebSocket port.");
  }

  const forceTLS = scheme === "https";

  const authEndpoint = `${API_BASE_URL}/broadcasting/auth`;

  staffEcho = new Echo<"reverb">({
    broadcaster: "reverb",

    key: appKey,

    wsHost,

    wsPort,
    wssPort: wsPort,

    forceTLS,

    enabledTransports: ["ws", "wss"],

    authEndpoint,

    auth: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
    },
  });

  activeStaffToken = accessToken;

  return staffEcho;
}

/**
 * Disconnect the staff WebSocket connection.
 */
export function disconnectStaffEcho(): void {
  staffEcho?.disconnect();

  staffEcho = null;
  activeStaffToken = null;
}
