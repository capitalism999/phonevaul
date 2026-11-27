export type TxType = 'received' | 'sent' | 'purchase';
export type TxStatus = 'done' | 'failed';

export interface Transaction {
  id: string;
  type: TxType;
  /** Сумма в USDL, всегда положительная — знак определяется типом */
  amount: number;
  /** Адрес контрагента (для received / sent) */
  counterparty?: string;
  /** Описание (для покупок): «Оплата с банковского счёта» */
  note?: string;
  /** Время операции, Unix ms */
  timestamp: number;
  /** Статус; по умолчанию 'done' */
  status?: TxStatus;
}

export interface Limit {
  used: number;
  total: number;
}

export interface WalletState {
  address: string;
  ownerName: string;
  balance: number;
  /** Баланс банковского счёта игрока ($) — им оплачивается покупка USDL */
  bankBalance?: number;
  /** Курс покупки: сколько $ стоит 1 USDL */
  buyRate?: number;
  limits: {
    global: Limit;
    personal: Limit;
  };
  /** Отсортировано от новых к старым */
  history: Transaction[];
  seedPhrase: string[];
}
