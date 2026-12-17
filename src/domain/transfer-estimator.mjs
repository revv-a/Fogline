/**
 * Station-tier transfer-time estimator.
 *
 * Important: All values returned by this module are transparent planning
 * estimates, NOT verified Indian Railways station walking times or official
 * minimum connection times.
 */

export const STATION_TIERS = {
  SMALL_STATION: {
    id: 'SMALL_STATION',
    label: 'Small station or halt',
    shortLabel: 'Small station (~6 min est.)',
    baseMinutes: 6,
    description: 'Fewer platforms, shorter footbridge walk (rough estimate).',
  },
  MAJOR_JUNCTION: {
    id: 'MAJOR_JUNCTION',
    label: 'Busy junction (e.g. Kanpur, Mughal Sarai)',
    shortLabel: 'Busy junction (~10 min est.)',
    baseMinutes: 10,
    description: 'Multiple platforms, crowds, footbridge or subway change (rough estimate).',
  },
  LARGE_TERMINAL: {
    id: 'LARGE_TERMINAL',
    label: 'Large terminal (e.g. New Delhi, Howrah, CST)',
    shortLabel: 'Large terminal (~16 min est.)',
    baseMinutes: 16,
    description: 'Long platforms, concourse transfer, heavy crowds (rough estimate).',
  },
  CUSTOM: {
    id: 'CUSTOM',
    label: 'My own estimate',
    shortLabel: 'Custom minutes',
    baseMinutes: 10,
    description: 'Set your own transfer minutes directly.',
  },
};

export const TRANSFER_ADJUSTMENT_OPTIONS = [
  {
    key: 'heavyLuggage',
    label: 'Heavy luggage or family group',
    minutes: 4,
    hint: '+4 min estimate',
  },
  {
    key: 'accessibilitySupport',
    label: 'Mobility needs, elders, or avoiding stairs',
    minutes: 8,
    hint: '+8 min estimate',
  },
  {
    key: 'unfamiliarStation',
    label: 'First time changing at this station',
    minutes: 5,
    hint: '+5 min estimate',
  },
];

export const TRANSFER_ESTIMATE_DISCLAIMER =
  'Transfer time is a passenger planning estimate, not a verified station walking time or platform assignment.';

/**
 * Compute an estimated required transfer time in minutes from a station tier
 * and passenger constraints, or from an explicit custom minute value.
 */
export function estimateTransferTime({
  stationTier = 'MAJOR_JUNCTION',
  heavyLuggage = false,
  accessibilitySupport = false,
  unfamiliarStation = false,
  extraMinutes = 0,
  customMinutes = null,
} = {}) {
  const tier = STATION_TIERS[stationTier] ?? STATION_TIERS.MAJOR_JUNCTION;

  if (tier.id === 'CUSTOM') {
    const numericCustom = Number(customMinutes);
    if (!Number.isFinite(numericCustom) || numericCustom < 0 || numericCustom > 240) {
      throw new RangeError('Custom transfer time must be between 0 and 240 minutes.');
    }
    const totalMinutes = Math.round(numericCustom);
    return {
      totalMinutes,
      baseMinutes: totalMinutes,
      adjustmentMinutes: 0,
      tierId: tier.id,
      tierLabel: tier.label,
      breakdown: [{ label: 'Passenger-entered estimate', minutes: totalMinutes }],
      isEstimate: true,
      verificationStatus: 'PASSENGER_ESTIMATE_NOT_VERIFIED',
      disclaimer: TRANSFER_ESTIMATE_DISCLAIMER,
    };
  }

  const parsedExtra = Number(extraMinutes || 0);
  if (!Number.isFinite(parsedExtra) || parsedExtra < -10 || parsedExtra > 180) {
    throw new RangeError('Additional transfer adjustment must be between -10 and 180 minutes.');
  }

  const breakdown = [{ label: `${tier.label} (tier estimate)`, minutes: tier.baseMinutes }];
  let adjustmentMinutes = 0;

  const flags = { heavyLuggage, accessibilitySupport, unfamiliarStation };
  for (const option of TRANSFER_ADJUSTMENT_OPTIONS) {
    if (flags[option.key]) {
      adjustmentMinutes += option.minutes;
      breakdown.push({ label: option.label, minutes: option.minutes });
    }
  }

  if (parsedExtra !== 0) {
    const roundedExtra = Math.round(parsedExtra);
    adjustmentMinutes += roundedExtra;
    breakdown.push({
      label: roundedExtra > 0 ? 'Extra personal buffer' : 'Personal pace reduction',
      minutes: roundedExtra,
    });
  }

  const totalMinutes = Math.max(0, Math.min(240, tier.baseMinutes + adjustmentMinutes));

  return {
    totalMinutes,
    baseMinutes: tier.baseMinutes,
    adjustmentMinutes,
    tierId: tier.id,
    tierLabel: tier.label,
    breakdown,
    isEstimate: true,
    verificationStatus: 'STATION_TIER_ESTIMATE_NOT_VERIFIED',
    disclaimer: TRANSFER_ESTIMATE_DISCLAIMER,
  };
}
