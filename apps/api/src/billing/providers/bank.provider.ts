import { getBankConfig } from '../billing.config.js';

export interface BankTransferInfo {
  bankName: string;
  accountName: string;
  accountNumber: string;
  bin: string;
  memo: string;
  qrUrl: string;
  amount: number;
  currency: string;
}

export function buildBankTransferInfo(input: {
  reference: string;
  amount: number;
  currency: string;
}): BankTransferInfo | null {
  const bank = getBankConfig();
  if (!bank.enabled) return null;

  const memo = `VELORA ${input.reference}`;
  const params = new URLSearchParams();
  params.set('amount', String(input.amount));
  params.set('addInfo', memo);
  if (bank.accountName) params.set('accountName', bank.accountName);

  const qrUrl = `https://img.vietqr.io/image/${encodeURIComponent(
    bank.bin,
  )}-${encodeURIComponent(bank.accountNumber)}-compact2.png?${params.toString()}`;

  return {
    bankName: bank.bankName,
    accountName: bank.accountName,
    accountNumber: bank.accountNumber,
    bin: bank.bin,
    memo,
    qrUrl,
    amount: input.amount,
    currency: input.currency,
  };
}
