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
  /** Centres to pick from when the verified phone is registered at more than one. */
  centerChoices?: CenterChoice[];
};

type SessionActions = {
  start(): () => void;
  acceptUser(user: AuthUser): Promise<void>;
  /** Customer sign-in by phone number alone (temporary, no SMS step). */
  phoneSignIn(phone: string): Promise<void>;
  chooseCenter(tenantId: string): Promise<void>;
  cancelCenterChoice(): void;
  setError(error: string | undefined): void;
  signOut(): Promise<void>;
};

const signedOut: SessionState = { status: 'signedOut' };

type Deps = { api: () => BeautyApi; gateway: () => AuthGateway | null };

export function createSessionStore(deps: Deps = { api: getBeautyApi, gateway: getAuthGateway }) {
  /** The phone number waiting on a centre choice. */
  let choosingPhone: string | undefined;

  return create<SessionState & SessionActions>()((set, get) => {
    /** Runs a sign-in step; on failure the Firebase session is dropped so the next attempt starts clean. */
    /** `quiet` keeps the sign-in screen mounted (its button shows progress) instead of the splash. */
    const guarded = async (step: () => Promise<void>, quiet = false) => {
      set(quiet ? { error: undefined } : { status: 'loading', error: undefined });
      try {
        await step();
      } catch (error) {
        const message = errorMessage(error);
        choosingPhone = undefined;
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
      choosingPhone = undefined;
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
        centerChoices: undefined,
      });
    };

    /** Asks MainApi for a custom token; Firebase then reports the user and `acceptUser` finishes. */
    const loginByPhone = async (phone: string, tenantId?: string) => {
      const gateway = deps.gateway();
      if (!gateway) throw new Error('Firebase mobil yapılandırması etkin değil.');
      const result = await deps.api().phoneLogin(phone, tenantId);
      if (result.status === 'selectCenter') {
        choosingPhone = phone;
        set({ ...signedOut, centerChoices: result.centers });
        return;
      }
      choosingPhone = undefined;
      set({ centerChoices: undefined });
      await gateway.signInWithCustomToken(result.customToken);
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
            set({ ...signedOut, error: get().error, centerChoices: get().centerChoices });
            return;
          }
          // Errors are surfaced through `error`; the sign-in screen lets the user retry.
          get()
            .acceptUser(user)
            .catch(() => undefined);
        });
      },

      async acceptUser(user) {
        set({ centerChoices: undefined });
        await guarded(() => finish(user));
      },

      async phoneSignIn(phone) {
        set({ centerChoices: undefined });
        await guarded(() => loginByPhone(phone), true);
      },

      async chooseCenter(tenantId) {
        const phone = choosingPhone;
        if (!phone) return;
        await guarded(() => loginByPhone(phone, tenantId), true);
      },

      cancelCenterChoice() {
        choosingPhone = undefined;
        set({ centerChoices: undefined, error: undefined });
      },

      setError(error) {
        set({ error });
      },

      async signOut() {
        await deps.gateway()?.signOut();
        choosingPhone = undefined;
        set({ ...signedOut, error: undefined, centerChoices: undefined });
      },
    };
  });
}

export const useSession = createSessionStore();

export const sessionRoleLabel = (state: Pick<SessionState, 'productRole' | 'role'>) =>
  productRoleLabel(state.productRole, state.role);
