import { useCallback, useEffect, useState } from "react";

import { MenuItem } from "../types/menuData";

import { ApiError, getApiErrorMessage } from "../services/api/client";

import {
  enterDiningSession,
  DiningSessionContext,
} from "../services/customer/dining_session.service";

import type { DiningSessionCredentials } from "../services/customer/dining_session_auth.service";

import {
  clearDiningSessionCredentials,
  getDiningSessionCredentials,
  getMyDiningSession,
  joinDiningSession,
} from "../services/customer/dining_session_auth.service";

import { getCurrentGroupOrder } from "../features/cart/services/cart.service";

import type {
  CurrentGroupOrder,
  GroupOrderParticipantState,
} from "../features/cart/services/cart.service";

import { getCustomerMenuItems } from "../services/customer/menu.service";

import { getTableQrToken } from "../utils/customerQr";

import {
  subscribeToCustomerDiningSession,
  type CustomerSessionSettledBroadcast,
} from "../services/websocket/customer-realtime.service";

import { subscribeToMenuViewerDiningSession } from "../services/websocket/menu-viewer-realtime.service";

/**
 * State required by the customer menu page.
 */
interface CustomerMenuState {
  qrToken: string | null;
  session: DiningSessionContext | null;
  menuItems: MenuItem[];

  credentials: DiningSessionCredentials | null;

  currentGroupOrder: CurrentGroupOrder | null;
  participantState: GroupOrderParticipantState | null;

  isLoading: boolean;
  error: string | null;
  isSessionExpired: boolean;

  isJoinModalOpen: boolean;
  isJoining: boolean;
  joinError: string | null;
  groupOrderError: string | null;

  sessionSettlement: CustomerSessionSettledBroadcast | null;

  reload: () => Promise<void>;
  rejoinCurrentSession: () => Promise<void>;

  updateCredentials: (credentials: DiningSessionCredentials | null) => void;

  joinActiveSession: () => Promise<void>;
  continueAsMenuViewer: () => void;
  openJoinModal: () => void;

  refreshCurrentGroupOrder: () => Promise<void>;
  isCredentialValidationBlocked: boolean;
}

// Helper function to get session key name.
function getDiningSessionStorageKey(qrToken: string): string {
  return `customer:dining-session:${qrToken}`;
}

function getJoinModalStorageKey(
  qrToken: string,
  diningSessionId: string,
): string {
  return `customer:join-modal-dismissed:${qrToken}:${diningSessionId}`;
}

function hasDismissedJoinModal(
  qrToken: string,
  diningSessionId: string,
): boolean {
  try {
    return (
      sessionStorage.getItem(
        getJoinModalStorageKey(qrToken, diningSessionId),
      ) === "true"
    );
  } catch {
    return false;
  }
}

function dismissJoinModal(qrToken: string, diningSessionId: string): void {
  try {
    sessionStorage.setItem(
      getJoinModalStorageKey(qrToken, diningSessionId),
      "true",
    );
  } catch {
    // The modal can still be dismissed for the current render.
  }
}

/**
 * Handles customer QR bootstrap, authentication,
 * menu loading and shared group-order state.
 */
export function useCustomerMenu(): CustomerMenuState {
  const [qrToken, setQrToken] = useState<string | null>(null);

  const [session, setSession] = useState<DiningSessionContext | null>(null);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);

  const [credentials, setCredentials] =
    useState<DiningSessionCredentials | null>(null);

  const [currentGroupOrder, setCurrentGroupOrder] =
    useState<CurrentGroupOrder | null>(null);

  const [participantState, setParticipantState] =
    useState<GroupOrderParticipantState | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);

  const [error, setError] = useState<string | null>(null);

  const [isSessionExpired, setIsSessionExpired] = useState<boolean>(false);

  const [isJoinModalOpen, setIsJoinModalOpen] = useState<boolean>(false);

  const [isJoining, setIsJoining] = useState<boolean>(false);

  const [joinError, setJoinError] = useState<string | null>(null);

  const [groupOrderError, setGroupOrderError] = useState<string | null>(null);

  const [sessionSettlement, setSessionSettlement] =
    useState<CustomerSessionSettledBroadcast | null>(null);

  const [isCredentialValidationBlocked, setIsCredentialValidationBlocked] =
    useState(false);

  /**
   * Fetch the latest shared group order for a verified
   * host or guest credential.
   */
  const fetchCurrentGroupOrder = useCallback(
    async (customerCredentials: DiningSessionCredentials) => {
      const response = await getCurrentGroupOrder({
        restaurantId: customerCredentials.restaurantId,
        diningSessionId: customerCredentials.diningSessionId,
        accessToken: customerCredentials.accessToken,
      });

      setCurrentGroupOrder(response.data.order);
      setParticipantState(response.data.participant);
      setSession((currentSession) =>
        currentSession
          ? {
              ...currentSession,
              hasGroupOrder:
                currentSession.hasGroupOrder || response.data.order !== null,
            }
          : currentSession,
      );
    },
    [],
  );

  /**
   * Refresh the current shared group order.
   *
   * Call this after successful order creation or contribution.
   */
  const refreshCurrentGroupOrder = useCallback(async () => {
    if (!credentials) {
      setCurrentGroupOrder(null);
      setParticipantState(null);
      return;
    }

    setGroupOrderError(null);
    setSession((currentSession) =>
      currentSession
        ? { ...currentSession, hasGroupOrder: true }
        : currentSession,
    );

    try {
      await fetchCurrentGroupOrder(credentials);
    } catch (requestError) {
      setGroupOrderError(
        getApiErrorMessage(requestError, "Unable to refresh the group order."),
      );
    }
  }, [credentials, fetchCurrentGroupOrder]);

  /**
   * Subscribe the authenticated host or guest to their
   * own dining-session order events.
   *
   * Whenever Laravel broadcasts an order event,
   * fetch the latest order through the REST API.
   */
  useEffect(() => {
    if (!credentials) return;

    let isActive = true;
    let unsubscribe: (() => void) | undefined;

    try {
      unsubscribe = subscribeToCustomerDiningSession(
        credentials,
        () => {
          if (!isActive) return;

          void refreshCurrentGroupOrder();
        },
        (event) => {
          if (!isActive) return;

          // Store the final payment confirmation.
          setSessionSettlement(event);

          // Update the current QR order only if it was included
          // in the backend's completed order IDs.
          setCurrentGroupOrder((currentOrder) => {
            if (
              !currentOrder ||
              !event.completed_order_ids.some(
                (id) => Number(id) === Number(currentOrder.id),
              )
            ) {
              return currentOrder;
            }

            return {
              ...currentOrder,
              status: "completed",
            };
          });

          // Prevent further ordering in the settled session.
          setParticipantState((currentParticipant) =>
            currentParticipant
              ? {
                  ...currentParticipant,
                  can_contribute: false,
                  can_start_next_round: false,
                }
              : currentParticipant,
          );

          setGroupOrderError(null);
        },
      );
    } catch (subscriptionError) {
      setGroupOrderError(
        getApiErrorMessage(
          subscriptionError,
          "Unable to connect to live order updates.",
        ),
      );
    }

    return () => {
      isActive = false;
      unsubscribe?.();
    };
  }, [credentials, refreshCurrentGroupOrder]);

  /**
   * Subscribe anonymous menu viewers to group-order availability.
   *
   * The channel sends no order details. When notified, the frontend
   * fetches the latest dining-session state through the REST API.
   */
  useEffect(() => {
    if (
      isLoading ||
      !qrToken ||
      !session ||
      credentials ||
      session.hasGroupOrder ||
      isCredentialValidationBlocked
    ) {
      return;
    }

    let isActive = true;
    let unsubscribe: (() => void) | undefined;

    // Prevent overlapping availability requests.
    // If another event arrives during a request, check again afterward.
    let refreshInProgress = false;
    let refreshAgain = false;

    const refreshAvailability = async () => {
      if (!isActive) return;

      if (refreshInProgress) {
        refreshAgain = true;
        return;
      }

      refreshInProgress = true;

      do {
        refreshAgain = false;

        try {
          const latestSession = await enterDiningSession(
            qrToken,
            session.diningSessionId,
          );

          if (!isActive) break;

          setGroupOrderError(null);

          setSession((currentSession) => {
            if (
              !currentSession ||
              currentSession.diningSessionId !== session.diningSessionId ||
              currentSession.restaurantId !== session.restaurantId
            ) {
              return currentSession;
            }

            const hasGroupOrder =
              currentSession.hasGroupOrder || latestSession.hasGroupOrder;

            if (hasGroupOrder === currentSession.hasGroupOrder) {
              return currentSession;
            }

            return {
              ...currentSession,
              hasGroupOrder,
            };
          });
        } catch (requestError) {
          if (!isActive) break;

          setGroupOrderError(
            getApiErrorMessage(
              requestError,
              "Unable to refresh group-order availability.",
            ),
          );
        }
      } while (refreshAgain && isActive);

      refreshInProgress = false;
    };

    try {
      unsubscribe = subscribeToMenuViewerDiningSession(
        {
          qrToken,
          restaurantId: session.restaurantId,
          diningSessionId: session.diningSessionId,
        },

        // A group-order availability event arrived.
        () => {
          void refreshAvailability();
        },

        // Subscription succeeded. Check once to cover the
        // interval between initial QR entry and subscription.
        () => {
          void refreshAvailability();
        },
        (error) => {
          if (!isActive) return;

          setGroupOrderError(
            "Unable to authorize live group-order notifications. Please refresh the menu.",
          );
        },
      );
    } catch (subscriptionError) {
      setGroupOrderError(
        getApiErrorMessage(
          subscriptionError,
          "Unable to connect to group-order notifications.",
        ),
      );
    }

    return () => {
      isActive = false;
      unsubscribe?.();
    };
  }, [isLoading, qrToken, session, credentials, isCredentialValidationBlocked]);

  /**
   * Update host/guest credentials.
   *
   * This is used by the host OTP flow after verification
   * and also refreshes the current order.
   */
  const updateCredentials = useCallback(
    (nextCredentials: DiningSessionCredentials | null) => {
      // Validate before putting credentials into React state.
      if (
        nextCredentials &&
        session &&
        (nextCredentials.restaurantId !== session.restaurantId ||
          nextCredentials.diningSessionId !== session.diningSessionId)
      ) {
        clearDiningSessionCredentials(
          nextCredentials.restaurantId,
          nextCredentials.diningSessionId,
        );

        setGroupOrderError(
          "Customer credentials do not match the current dining session.",
        );
        return;
      }

      setCredentials(nextCredentials);
      setIsCredentialValidationBlocked(false);

      if (!nextCredentials) {
        setCurrentGroupOrder(null);
        setParticipantState(null);
        return;
      }

      setGroupOrderError(null);

      void fetchCurrentGroupOrder(nextCredentials).catch((requestError) => {
        setGroupOrderError(
          getApiErrorMessage(
            requestError,
            "Unable to load the current group order.",
          ),
        );
      });
    },
    [session, fetchCurrentGroupOrder],
  );

  /**
   * Loads the customer's dining context, credentials
   * and restaurant menu.
   */
  const load = useCallback(async () => {
    setIsLoading(true);
    setIsCredentialValidationBlocked(false);
    setError(null);
    setIsSessionExpired(false);
    setIsJoinModalOpen(false);
    setJoinError(null);
    setGroupOrderError(null);

    setCurrentGroupOrder(null);
    setParticipantState(null);
    setSessionSettlement(null);

    /*
     * Step 1: Read the QR token from the current URL.
     */
    const token = getTableQrToken();

    setQrToken(token);

    if (!token) {
      setSession(null);
      setMenuItems([]);
      setCredentials(null);

      setError(
        "This menu link is missing a table QR token. Please scan the table QR code again.",
      );

      setIsLoading(false);
      return;
    }

    let savedSessionId: string | null = null;
    let enteringSession = true;

    try {
      /*
       * Step 2: Resolve the dining session through Laravel.
       */
      const storageKey = getDiningSessionStorageKey(token);

      savedSessionId = sessionStorage.getItem(storageKey);

      const diningSession = await enterDiningSession(
        token,
        savedSessionId ?? undefined,
      );

      sessionStorage.setItem(storageKey, diningSession.diningSessionId);

      setSession(diningSession);
      setCredentials(null);

      /*
       * Step 3: Restore and validate an existing credential.
       */
      let credentialValidationFailed = false;

      const storedCredentials = getDiningSessionCredentials(
        diningSession.restaurantId,
        diningSession.diningSessionId,
      );

      let verifiedCredentials: DiningSessionCredentials | null = null;

      if (storedCredentials) {
        try {
          verifiedCredentials = await getMyDiningSession(
            diningSession.restaurantId,
            diningSession.diningSessionId,
          );
        } catch (credentialError) {
          if (
            credentialError instanceof ApiError &&
            [401, 403, 409].includes(credentialError.status)
          ) {
            clearDiningSessionCredentials(
              diningSession.restaurantId,
              diningSession.diningSessionId,
            );
          } else {
            // Preserve credentials and don't offer another login
            // while temporary connectivity/server errors occur.
            credentialValidationFailed = true;
            setIsCredentialValidationBlocked(true);
          }
        }
      }

      setCredentials(verifiedCredentials);

      /*
       * Step 4: Fetch the current shared order for authenticated
       * participants.
       */
      if (verifiedCredentials) {
        try {
          await fetchCurrentGroupOrder(verifiedCredentials);
        } catch (requestError) {
          setGroupOrderError(
            getApiErrorMessage(
              requestError,
              "Unable to load the current group order.",
            ),
          );
        }
      } else {
        /*
         * A fresh browser entering an existing dining session
         * should receive the join option.
         *
         * A browser refreshing its own session should not
         * receive the modal again.
         */

        const shouldShowJoinModal =
          diningSession.hasGroupOrder === true &&
          !credentialValidationFailed &&
          !hasDismissedJoinModal(token, diningSession.diningSessionId);

        setIsJoinModalOpen(shouldShowJoinModal);
      }

      enteringSession = false;

      /*
       * Step 5: Load the restaurant menu.
       */
      const items = await getCustomerMenuItems({
        qrToken: token,
      });

      setMenuItems(items);
    } catch (requestError) {
      const sessionExpired =
        enteringSession &&
        savedSessionId !== null &&
        requestError instanceof ApiError &&
        requestError.status === 409;

      setIsSessionExpired(sessionExpired);

      setSession(null);
      setMenuItems([]);
      setCredentials(null);
      setCurrentGroupOrder(null);
      setParticipantState(null);

      setError(
        getApiErrorMessage(
          requestError,
          "Unable to load this restaurant menu.",
        ),
      );
    } finally {
      setIsLoading(false);
    }
  }, [fetchCurrentGroupOrder]);

  /**
   * Join the current dining session as an anonymous guest.
   *
   * No OTP is required.
   */
  const joinActiveSession = useCallback(async () => {
    if (!qrToken || !session) {
      setJoinError(
        "Dining session information is missing. Please scan the QR code again.",
      );
      return;
    }

    if (!session.hasGroupOrder) {
      setJoinError("The host has not placed the first group order yet.");
      return;
    }
    if (isCredentialValidationBlocked) return;

    if (isJoining) return;

    setIsJoining(true);
    setJoinError(null);

    try {
      const result = await joinDiningSession(qrToken, session.diningSessionId);

      const guestCredentials = result.credentials;

      /*
       * Never accept a credential for a different session.
       */
      if (
        guestCredentials.role !== "guest" ||
        guestCredentials.restaurantId !== session.restaurantId ||
        guestCredentials.diningSessionId !== session.diningSessionId
      ) {
        clearDiningSessionCredentials(
          guestCredentials.restaurantId,
          guestCredentials.diningSessionId,
        );

        throw new Error(
          "The server returned credentials for a different dining session.",
        );
      }

      try {
        sessionStorage.removeItem(
          getJoinModalStorageKey(qrToken, session.diningSessionId),
        );
      } catch {
        // Credential storage remains independent of modal dismissal.
      }

      setCredentials(guestCredentials);
      setIsJoinModalOpen(false);

      /*
       * Joining and fetching the shared order are separate operations.
       * A successful join must remain valid even if order retrieval fails.
       */
      try {
        setGroupOrderError(null);
        await fetchCurrentGroupOrder(guestCredentials);
      } catch (requestError) {
        setGroupOrderError(
          getApiErrorMessage(
            requestError,
            "You joined successfully, but the shared order could not be loaded.",
          ),
        );
      }
    } catch (requestError) {
      setJoinError(
        getApiErrorMessage(requestError, "Unable to join this dining session."),
      );
    } finally {
      setIsJoining(false);
    }
  }, [
    qrToken,
    session,
    isJoining,
    fetchCurrentGroupOrder,
    isCredentialValidationBlocked,
  ]);

  /**
   * Continue browsing without joining the dining session.
   */
  const continueAsMenuViewer = useCallback(() => {
    if (qrToken && session) {
      dismissJoinModal(qrToken, session.diningSessionId);
    }

    setIsJoinModalOpen(false);
    setJoinError(null);
  }, [qrToken, session]);

  /**
   * Allow a menu viewer to open the join modal later.
   */
  const openJoinModal = useCallback(() => {
    if (!session?.hasGroupOrder || credentials || isCredentialValidationBlocked)
      return;

    setJoinError(null);
    setIsJoinModalOpen(true);
  }, [session, credentials, isCredentialValidationBlocked]);

  /**
   * Clear the previous session ID only after explicit user action.
   */
  const rejoinCurrentSession = useCallback(async () => {
    const token = getTableQrToken();

    if (token) {
      const storageKey = getDiningSessionStorageKey(token);
      sessionStorage.removeItem(storageKey);
    }

    await load();
  }, [load]);

  // const diningSessionId = session?.diningSessionId ?? null;
  // const hasGroupOrder = session?.hasGroupOrder === true;

  // useEffect(() => {
  //   if (
  //     isLoading ||
  //     !qrToken ||
  //     !diningSessionId ||
  //     credentials ||
  //     hasGroupOrder ||
  //     isCredentialValidationBlocked
  //   ) {
  //     return;
  //   }

  //   let cancelled = false;

  //   const checkGroupOrderAvailability = async () => {
  //     try {
  //       const latestSession = await enterDiningSession(
  //         qrToken,
  //         diningSessionId,
  //       );

  //       if (cancelled) return;

  //       setSession((currentSession) => {
  //         if (
  //           !currentSession ||
  //           currentSession.diningSessionId !== latestSession.diningSessionId
  //         ) {
  //           return currentSession;
  //         }

  //         return {
  //           ...currentSession,
  //           hasGroupOrder:
  //             currentSession.hasGroupOrder || latestSession.hasGroupOrder,
  //         };
  //       });
  //     } catch {
  //       // A temporary polling failure should not interrupt menu browsing.
  //     }
  //   };

  //   // Check immediately when polling starts.
  //   void checkGroupOrderAvailability();

  //   const intervalId = window.setInterval(
  //     () => void checkGroupOrderAvailability(),
  //     15000,
  //   );

  //   return () => {
  //     cancelled = true;
  //     window.clearInterval(intervalId);
  //   };
  // }, [
  //   isLoading,
  //   qrToken,
  //   diningSessionId,
  //   credentials,
  //   hasGroupOrder,
  //   isCredentialValidationBlocked,
  // ]);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    qrToken,
    session,
    menuItems,
    credentials,

    currentGroupOrder,
    participantState,

    isLoading,
    error,
    isSessionExpired,

    isJoinModalOpen,
    isJoining,
    joinError,
    groupOrderError,

    reload: load,
    rejoinCurrentSession,

    updateCredentials,

    joinActiveSession,
    continueAsMenuViewer,
    openJoinModal,

    refreshCurrentGroupOrder,
    isCredentialValidationBlocked,
    sessionSettlement,
  };
}
