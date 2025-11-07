import * as anchor from '@coral-xyz/anchor';

export function bps(percentage: number) {
  return percentage * 100;
}

export function calculatePercentage(amount: number, bps: number) {
  return (amount * bps) / 100_00;
}

export function parseUnits(_num: anchor.BN | number) {
  return typeof _num === 'number'
    ? new anchor.BN((_num * 1e9).toString())
    : _num.mul(new anchor.BN(1e9));
}
