import { create } from 'zustand';

import { errorMessage, type BeautyApi, type CenterChoice } from './api';
import { getAuthGateway, type AuthGateway, type AuthUser } from './auth';
import { getBeautyApi } from './client';
import { productRoleLabel, shellRoleFor, type BeautyRole } from './models';

export type SessionState = {
  status: 'loading' | 'signedOut' | 'signedIn';
  role?: BeautyRole;
  productRole?: string;
  displayName?: string;
  tenantId?: string;
  tenantName?: string;
  centerCode?: string;
  branchId?: string;
  branchName?: string;
  customerId?: string;
  staffId?: string;
  error?: string;
  /** Set by the customer sign-in form: link the verified phone to its customer card on sign-in. */
  pendingCustomer?: boolean;
  /** Centres to pick from when the verified phone is registered at more than one. */
  centerChoices?: CenterChoice[];
};

type SessionActions = {
  start(): () => void;
  acceptUser(user: AuthUser): Promise<void>;
  setPendingCustomer(pending: boolean): void;
  chooseCenter(tenantId: string): Promise<void>;
  setError(error: string | undefined): void;
  signOut(): Promise<void>;
};

const signedOut: SessionState = { status: 'signedOut' };

type Deps = { api: () => BeautyApi; gateway: () => AuthGateway | null };

export function createSessionStore(deps: Deps = { api: getBeautyApi, gateway: getAuthGateway }) {
  /** The Firebase user waiting on a centre choice. */
  let choosingUser: AuthUser | undefined;

  return create<SessionState & SessionActions>()((set, get) => {
    /** Runs a sign-in step; on failure the Firebase session is dropped so the next attempt starts clean. */
    const guarded = async (step: () => Promise<void>) => {
      set({ status: 'loading', error: undefined });
      try {
        await step();
      } catch (error) {
        const message = errorMessage(error);
        choosingUser = undefined;
        set({ ...signedOut, error: message });
        await deps
          .gateway()
          ?.signOut()
          .catch(() => undefined);
        set({ error: message });
        throw error;
      }
    };

    const finish = async (user: AuthUser) => {
      // Refresh so tenant claims written by MainApi are part of the next token.
      await user.getIdToken(true);
      const profile = await deps.api().session();
      if (!profile.assigned || !profile.productRole) {
        throw new Error(
          'Hesabınız bir güzellik merkezi profiline bağlanmamış. Merkez yöneticinizden mobil erişim tanımlamasını isteyin.',
        );
      }
      choosingUser = undefined;
      set({
        status: 'signedIn',
        role: shellRoleFor(profile.productRole),
        productRole: profile.productRole,
        displayName: profile.displayName || user.displayName || user.phoneNumber || user.email || undefined,
        tenantId: profile.tenantId,
        tenantName: profile.tenantName,
        centerCode: profile.centerCode,
        branchId: profile.branchId,
        branchName: profile.branchName,
        customerId: profile.customerId,
        staffId: profile.staffId,
        error: undefined,
        pendingCustomer: undefined,
        centerChoices: undefined,
      });
    };

    return {
      status: deps.gateway() ? 'loading' : 'signedOut',

      start() {
        const gateway = deps.gateway();
        if (!gateway) {
          set({ ...signedOut, error: undefined });
          return () => undefined;
        }
        gateway.requestPushPermission().catch(() => undefined);
        return gateway.onAuthStateChanged((user) => {
          if (!user) {
            choosingUser = undefined;
            set({
              ...signedOut,
              error: get().error,
              pendingCustomer: get().pendingCustomer,
            });
            return;
          }
          // Errors are surfaced through `error`; the sign-in screen lets the user retry.
          get()
            .acceptUser(user)
            .catch(() => undefined);
        });
      },

      async acceptUser(user) {
        const linkPhone = get().pendingCustomer && Boolean(user.phoneNumber);
        set({ pendingCustomer: undefined, centerChoices: undefined });
        await guarded(async () => {
          if (linkPhone) {
            const result = await deps.api().connectCustomer();
            if (result.status === 'selectCenter') {
              choosingUser = user;
              set({ ...signedOut, centerChoices: result.centers });
              return;
            }
          }
          await finish(user);
        });
      },

      async chooseCenter(tenantId) {
        const user = choosingUser;
        if (!user) return;
        await guarded(async () => {
          await deps.api().connectCustomer(tenantId);
          await finish(user);
        });
      },

      setPendingCustomer(pending) {
        set({ pendingCustomer: pending || undefined });
      },

      setError(error) {
        set({ error });
      },

      async signOut() {
        await deps.gateway()?.signOut();
        choosingUser = undefined;
        set({
          ...signedOut,
          error: undefined,
          pendingCustomer: undefined,
          centerChoices: undefined,
        });
      },
    };
  });
}

export const useSession = createSessionStore();

export const sessionRoleLabel = (state: Pick<SessionState, 'productRole' | 'role'>) =>
  productRoleLabel(state.productRole, state.role);
