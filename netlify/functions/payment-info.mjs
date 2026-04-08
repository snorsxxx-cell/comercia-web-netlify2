import { json, methodNotAllowed } from './_lib/http.mjs';

export default async (request) => {
  if (request.method !== 'GET') return methodNotAllowed();

  return json({
    bankName: process.env.BANK_NAME || 'BBVA',
    beneficiary: process.env.BANK_BENEFICIARY || 'No configurado',
    accountNumber: process.env.BANK_ACCOUNT || 'No configurado',
    clabe: process.env.BANK_CLABE || 'No configurado',
    cardUrl: process.env.CARD_URL || '#'
  });
};

export const config = {
  path: '/api/public/payment-info'
};
