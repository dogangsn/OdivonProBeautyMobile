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
  } as unknown as BeautyApi;
}

const fakeGateway = { signOut: jest.fn(async () => undefined) } as unknown as AuthGateway;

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

  const phoneUser: AuthUser = { ...user, email: null, phoneNumber: '+905321234567' };

  it('links a phone sign-in to its customer card before reading the profile', async () => {
    const api = fakeApi({ productRole: 'customer', assigned: true });
    const store = createSessionStore({ api: () => api, gateway: () => fakeGateway });
    store.getState().setPendingCustomer(true);
    await store.getState().acceptUser(phoneUser);
    expect(api.connectCustomer).toHaveBeenCalledWith();
    expect(store.getState()).toMatchObject({ status: 'signedIn', role: 'customer', pendingCustomer: undefined });
  });

  it('lets the customer pick a centre when the phone is registered at several', async () => {
    const api = fakeApi({ productRole: 'customer', assigned: true });
    (api.connectCustomer as jest.Mock).mockResolvedValueOnce({
      status: 'selectCenter',
      centers: [
        { tenantId: 't1', name: 'Işıltı' },
        { tenantId: 't2', name: 'Lotus' },
      ],
    });
    const store = createSessionStore({ api: () => api, gateway: () => fakeGateway });
    store.getState().setPendingCustomer(true);
    await store.getState().acceptUser(phoneUser);
    expect(store.getState()).toMatchObject({ status: 'signedOut' });
    expect(store.getState().centerChoices).toHaveLength(2);
    expect(api.session).not.toHaveBeenCalled();

    await store.getState().chooseCenter('t2');
    expect(api.connectCustomer).toHaveBeenLastCalledWith('t2');
    expect(store.getState()).toMatchObject({ status: 'signedIn', centerChoices: undefined });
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
