import { requestPasswordReset } from '@/core/password-reset';

describe('requestPasswordReset', () => {
  const realFetch = globalThis.fetch;
  const fetchMock = jest.fn();

  beforeEach(() => {
    fetchMock.mockReset();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterAll(() => {
    globalThis.fetch = realFetch;
  });

  it('asks MainApi, outside the beauty module, for the e-mail', async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 200 });
    await requestPasswordReset('  Ayse@Salon.com ');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://mainapi.odivon.com/api/v1/identity/password/request');
    expect(JSON.parse(init.body)).toEqual({ email: 'ayse@salon.com', product: 'beauty' });
  });

  it('explains failures in Turkish', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 429 });
    await expect(requestPasswordReset('ayse@salon.com')).rejects.toThrow('Çok fazla deneme');
    fetchMock.mockRejectedValue(new TypeError('Network request failed'));
    await expect(requestPasswordReset('ayse@salon.com')).rejects.toThrow('Ağ bağlantısı kurulamadı.');
  });
});
