import type { BeautyApi } from '@/core/api';
import type { AuthGateway, AuthUser } from '@/core/auth';
import { createSessionStore } from '@/core/session';

jest.mock('@/core/client', () => ({ getBeautyApi: jest.fn() }));

const user: AuthUser = {
  uid: 'u1',
  displayName: null,
  email: 'uzman@example.com',
  phoneNumber: null,
  getIdToken: jest.fn(async () => 'token'),
};

function fakeApi(profile: Partial<Awaited<ReturnType<BeautyApi['session']>>>): BeautyApi {
  return {
    session: jest.fn(async () => ({
      uid: 'u1',
      tenantId: 't1',
      tenantName: 'Merkez',
      productRole: '',
      assigned: false,
      displayName: '',
      ...profile,
    })),
    connectCustomer: jest.fn(async () => ({ status: 'connected' })),
    phoneLogin: jest.fn(async () => ({ status: 'connected', customToken: 'custom-1' })),
  } as unknown as BeautyApi;
}

const fakeGateway = {
  signOut: jest.fn(async () => undefined),
  signInWithCustomToken: jest.fn(async () => undefined),
} as unknown as AuthGateway;

describe('session store', () => {
  it('resolves the shell role from the server profile', async () => {
    const api = fakeApi({ productRole: 'receptionist', assigned: true });
    const store = createSessionStore({ api: () => api, gateway: () => fakeGateway });
    await store.getState().acceptUser(user);
    expect(store.getState()).toMatchObject({
      status: 'signedIn',
      role: 'specialist',
      productRole: 'receptionist',
      displayName: 'uzman@example.com',
    });
    expect(api.connectCustomer).not.toHaveBeenCalled();
  });

  it('signs a customer in by phone alone with the custom token from MainApi', async () => {
    const api = fakeApi({ productRole: 'customer', assigned: true });
    const store = createSessionStore({ api: () => api, gateway: () => fakeGateway });
    await store.getState().phoneSignIn('+905321234567');
    expect(api.phoneLogin).toHaveBeenCalledWith('+905321234567', undefined);
    expect(fakeGateway.signInWithCustomToken).toHaveBeenCalledWith('custom-1');
  });

  it('lets the customer pick a centre when the phone is registered at several', async () => {
    const api = fakeApi({ productRole: 'customer', assigned: true });
    (api.phoneLogin as jest.Mock).mockResolvedValueOnce({
      status: 'selectCenter',
      centers: [
        { tenantId: 't1', name: 'Işıltı' },
        { tenantId: 't2', name: 'Lotus' },
      ],
    });
    const store = createSessionStore({ api: () => api, gateway: () => fakeGateway });
    await store.getState().phoneSignIn('+905321234567');
    expect(store.getState()).toMatchObject({ status: 'signedOut' });
    expect(store.getState().centerChoices).toHaveLength(2);

    await store.getState().chooseCenter('t2');
    expect(api.phoneLogin).toHaveBeenLastCalledWith('+905321234567', 't2');
    expect(fakeGateway.signInWithCustomToken).toHaveBeenLastCalledWith('custom-1');
    expect(store.getState().centerChoices).toBeUndefined();
  });

  it('shows the MainApi error when the phone is not registered', async () => {
    const api = fakeApi({});
    (api.phoneLogin as jest.Mock).mockRejectedValueOnce(new Error('Bu telefon numarasina kayitli bir musteri karti bulunamadi.'));
    const store = createSessionStore({ api: () => api, gateway: () => fakeGateway });
    await expect(store.getState().phoneSignIn('+905000000000')).rejects.toThrow();
    expect(store.getState().error).toContain('musteri karti bulunamadi');
  });

  it('rejects accounts that are not assigned to a centre and signs out of Firebase', async () => {
    const store = createSessionStore({ api: () => fakeApi({}), gateway: () => fakeGateway });
    await expect(store.getState().acceptUser(user)).rejects.toThrow('mobil erişim');
    expect(store.getState().status).toBe('signedOut');
    expect(store.getState().error).toContain('güzellik merkezi profiline bağlanmamış');
    expect(fakeGateway.signOut).toHaveBeenCalled();
  });

  it('starts signed out when Firebase is not configured', () => {
    const store = createSessionStore({ api: () => fakeApi({}), gateway: () => null });
    expect(store.getState().status).toBe('signedOut');
  });
});
