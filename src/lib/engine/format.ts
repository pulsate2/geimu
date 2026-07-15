import type { GameGlobals } from './types';

export const DEFAULT_GLOBALS: GameGlobals = {
	startCash: 500,
	baseDebtCeiling: 5_000,
	/** ~1.2% per minute ≈ 0.0002 /s at calm credit */
	baseInterestRate: 0.0002,
	creditDangerRatio: 0.7,
	creditBeta: 3.5,
	prestigeDebtBase: 1_000_000,
	prestigeAlpha: 1.2,
	maxKarmaPenalty: 0.9,
	karmaScale: 500,
	offlineCapMs: 8 * 60 * 60 * 1000,
	tickMs: 100
};

/** Compact number format: 1.2K / 3.4M / 5.6B / 1.2e15 */
export function fmt(n: number, digits = 2): string {
	if (!Number.isFinite(n)) return '∞';
	const sign = n < 0 ? '-' : '';
	const a = Math.abs(n);
	if (a < 1000) return sign + (a < 10 && a !== Math.floor(a) ? a.toFixed(digits) : String(Math.floor(a)));
	const units = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
	const exp = Math.floor(Math.log10(a));
	const u = Math.floor(exp / 3);
	if (u < units.length) {
		const v = a / Math.pow(10, u * 3);
		return sign + v.toFixed(v >= 100 ? 0 : v >= 10 ? 1 : digits) + units[u];
	}
	return sign + a.toExponential(2);
}

export function fmtSigned(n: number, digits = 2): string {
	if (n > 0) return '+' + fmt(n, digits);
	return fmt(n, digits);
}

export function fmtRate(perSecond: number): string {
	// show as /s or /min depending on magnitude
	const a = Math.abs(perSecond);
	if (a < 0.01) return fmt(perSecond * 60) + '/分';
	return fmt(perSecond) + '/秒';
}

export function clamp(n: number, lo: number, hi: number): number {
	return Math.max(lo, Math.min(hi, n));
}
