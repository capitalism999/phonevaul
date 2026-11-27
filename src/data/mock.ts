import type { Transaction, TxStatus, TxType, WalletState } from './types';

/** Тестовые данные — значения взяты из макета. В игре их пришлёт клиентский Lua через NUI. */

const ADDRESSES = [
  '0x7f3a9b2e41d8c06f5a1e3b9d72c4e8a0f6d5c91e',
  '0x2b81c4f09ad3e7651b0c9f2e84a7d3c6015be4a7',
  '0xd94e0a7c3b2f18e65d0c4a9b7f31e2c8a56d0b13',
  '0x51c7e2a90f4b3d86c1e7a2054f9b8d3e6a0c7f22',
  '0xa03f6d1e8c9b2475e0d3a6f1c8b94e27d5f0a9c8',
];

type Row = [dayAgo: number, time: string, type: TxType, amount: number, extra?: string | number, status?: TxStatus];

// [дней назад, время, тип, сумма, адрес (индекс) или описание покупки, статус]
const ROWS: Row[] = [
  [0, '14:22', 'received', 500, 0],
  [0, '13:05', 'sent', 200, 1],
  [0, '10:41', 'purchase', 1200, 'Оплата с банковского счёта'],
  [1, '19:22', 'purchase', 300, 'Оплата с банковского счёта'],
  [1, '17:48', 'received', 2500, 2],
  [1, '12:10', 'sent', 750, 3],
  [2, '23:56', 'sent', 1500, 4, 'failed'],
  [2, '21:30', 'received', 80, 1],
  [2, '09:15', 'purchase', 5000, 'Оплата с банковского счёта'],
  [3, '18:02', 'sent', 320, 0],
  [3, '16:44', 'received', 12000, 3],
  [4, '22:19', 'purchase', 900, 'Оплата с банковского счёта'],
  [4, '11:37', 'sent', 4200, 2],
  [5, '20:08', 'received', 650, 4],
  [5, '15:51', 'received', 1000, 1],
  [5, '08:26', 'sent', 99, 3],
  [6, '19:40', 'purchase', 2000, 'Оплата с банковского счёта'],
  [7, '14:03', 'sent', 18000, 4],
  [7, '13:12', 'received', 25000, 2],
  [8, '22:47', 'received', 430, 0],
  [8, '10:20', 'purchase', 700, 'Оплата с банковского счёта'],
  [9, '17:35', 'sent', 1250, 1],
  [9, '12:58', 'received', 3300, 3, 'failed'],
  [10, '21:14', 'purchase', 10000, 'Оплата с банковского счёта'],
  [10, '09:02', 'received', 150, 4],
];

function buildHistory(): Transaction[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return ROWS.map(([dayAgo, time, type, amount, extra, status], i) => {
    const [h, m] = time.split(':').map(Number);
    const d = new Date(today);
    d.setDate(d.getDate() - dayAgo);
    d.setHours(h, m, 0, 0);
    return {
      id: String(i + 1),
      type,
      amount,
      timestamp: d.getTime(),
      status: status ?? 'done',
      ...(type === 'purchase' ? { note: String(extra) } : { counterparty: ADDRESSES[Number(extra)] }),
    };
  });
}

export const mockWallet: WalletState = {
  address: ADDRESSES[0],
  ownerName: 'Capitalism',
  balance: 10_000_000,
  bankBalance: 48_000,
  buyRate: 1,
  limits: {
    global: { used: 3580, total: 10000 },
    personal: { used: 700, total: 1000 },
  },
  history: buildHistory(),
  seedPhrase: ['orbit', 'lantern', 'harbor', 'velvet', 'canyon', 'ember'],
};
