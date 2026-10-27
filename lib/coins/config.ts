export const FREE_STARTER_COINS = 5;
export const CREATE_TOURNAMENT_COST = 3;
export const JOIN_TOURNAMENT_COST = 1;

export const COIN_PACKAGES = [
  {
    key: 'starter',
    label: 'Starter Pack',
    coins: 10,
    priceNaira: 1000,
    effectiveRate: 100,
  },
  {
    key: 'boost',
    label: 'Boost Pack',
    coins: 50,
    priceNaira: 4900,
    effectiveRate: 98,
  },
  {
    key: 'pro',
    label: 'Pro Pack',
    coins: 100,
    priceNaira: 9800,
    effectiveRate: 98,
  },
] as const;

export type CoinPackKey = (typeof COIN_PACKAGES)[number]['key'];
