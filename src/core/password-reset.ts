import { appConfig } from './config';

/**
 * Asks MainApi to e-mail the "set a new password" link; it opens OdivonPro Beauty's own page.
 * The answer is the same whether or not the address has an account.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const apiUrl = appConfig.mainApiUrl.replace(/\/beauty\/*$/, '');
  let response: Response;
  try {
    response = await fetch(`${apiUrl}/identity/password/request`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), product: 'beauty' }),
    });
  } catch {
    throw new Error('Ağ bağlantısı kurulamadı.');
  }
  if (response.ok) return;
  if (response.status === 400) throw new Error('E-posta adresi geçersiz.');
  if (response.status === 429) throw new Error('Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin.');
  throw new Error('Bağlantı istenemedi. Lütfen biraz sonra tekrar deneyin.');
}
