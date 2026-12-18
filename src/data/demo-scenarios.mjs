import { addMinutesIst, buildIstIso, getIstDateString } from '../utils/ist-time.mjs';

/**
 * Clearly labelled demo scenarios for FogLine.
 *
 * All trains, delays, onward alternatives, and update logs below are
 * illustrative sample data for demonstration only — never live railway feeds
 * and never containing fabricated platform assignments or probabilities.
 */
export function getDemoScenarios(referenceNow = new Date()) {
  const travelDate = getIstDateString(referenceNow);
  const nextDate = getIstDateString(new Date(referenceNow.getTime() + 24 * 3600 * 1000));

  return [
    {
      id: 'kanpur-tight-winter',
      label: 'Sample 1 · Tight winter delay',
      tag: 'SAMPLE SCENARIO',
      summary: '35 min incoming delay at Kanpur Central leaves a 12 min buffer.',
      isDemo: true,
      winterWatch: true,
      dataSource: 'Illustrative sample scenario (not live railway data)',
      routeSummary: 'Howrah → Kanpur Central → New Delhi',
      stationCode: 'CNB',
      destinationCode: 'NDLS',
      destinationName: 'New Delhi',
      form: {
        incomingTrain: '12301 · Howrah Rajdhani',
        onwardTrain: '12003 · Lucknow Shatabdi',
        changeStation: 'Kanpur Central',
        travelDate,
        scheduledArrivalTime: '09:13',
        scheduledDepartureTime: '10:10',
        overnightDeparture: false,
        incomingDelay: '35',
        connectingDelay: '0',
        incomingStatus: 'RUNNING',
        connectingStatus: 'RUNNING',
        stationTier: 'MAJOR_JUNCTION',
        heavyLuggage: false,
        accessibilitySupport: false,
        unfamiliarStation: false,
        extraMinutes: '0',
        customMinutes: '10',
        updateAgeMinutes: '4',
      },
      sampleAlternatives: [
        {
          id: 'alt-12033',
          train: '12033 · Kanpur Shatabdi',
          departureIso: buildIstIso(travelDate, '11:40'),
          destinationArrivalIso: buildIstIso(travelDate, '16:45'),
          delayMinutes: 0,
          status: 'SCHEDULED',
          isSample: true,
        },
        {
          id: 'alt-22435',
          train: '22435 · Vande Bharat Express',
          departureIso: buildIstIso(travelDate, '16:48'),
          destinationArrivalIso: buildIstIso(travelDate, '22:05'),
          delayMinutes: 0,
          status: 'SCHEDULED',
          isSample: true,
        },
      ],
      sampleTimeline: [
        {
          timeLabel: '06:40 IST',
          title: 'Monitoring started (simulated sample)',
          detail: 'Initial buffer estimate: 47 min.',
          bufferMinutes: 47,
          tone: 'calm',
          isSimulated: true,
        },
        {
          timeLabel: '07:30 IST',
          title: 'Fog slowdown on route (simulated sample)',
          detail: 'Incoming delay reached 14 min. Buffer estimate: 33 min.',
          bufferMinutes: 33,
          tone: 'caution',
          isSimulated: true,
        },
        {
          timeLabel: '07:55 IST',
          title: 'Delay rose to 24 min (simulated sample)',
          detail: 'Estimated usable buffer dropped to 23 min.',
          bufferMinutes: 23,
          tone: 'caution',
          isSimulated: true,
        },
        {
          timeLabel: '08:12 IST',
          title: 'Buffer fell to 12 min (simulated sample)',
          detail: 'Estimated arrival moved to 09:48 IST (+35 min).',
          bufferMinutes: 12,
          tone: 'danger',
          isSimulated: true,
        },
      ],
    },
    {
      id: 'kanpur-comfortable',
      label: 'Sample 2 · Comfortable overnight',
      tag: 'SAMPLE SCENARIO',
      summary: 'Overnight IST transfer with heavy luggage and 70 min spare buffer.',
      isDemo: true,
      winterWatch: false,
      dataSource: 'Illustrative sample scenario (not live railway data)',
      routeSummary: 'Patna → Mughalsarai (DDU) → Howrah',
      stationCode: 'DDU',
      destinationCode: 'HWH',
      destinationName: 'Howrah',
      form: {
        incomingTrain: '12310 · Tejas Rajdhani',
        onwardTrain: '12302 · Kolkata Rajdhani',
        changeStation: 'Pt. DD Upadhyaya Jn',
        travelDate,
        scheduledArrivalTime: '23:25',
        scheduledDepartureTime: '01:15',
        overnightDeparture: true,
        incomingDelay: '15',
        connectingDelay: '5',
        incomingStatus: 'RUNNING',
        connectingStatus: 'SCHEDULED',
        stationTier: 'MAJOR_JUNCTION',
        heavyLuggage: true,
        accessibilitySupport: false,
        unfamiliarStation: false,
        extraMinutes: '0',
        customMinutes: '14',
        updateAgeMinutes: '3',
      },
      sampleAlternatives: [
        {
          id: 'alt-12314',
          train: '12314 · Sealdah Rajdhani',
          departureIso: buildIstIso(nextDate, '02:05'),
          destinationArrivalIso: buildIstIso(nextDate, '10:10'),
          delayMinutes: 0,
          status: 'SCHEDULED',
          isSample: true,
        },
      ],
      sampleTimeline: [
        {
          timeLabel: '22:10 IST',
          title: 'Initial overnight check (simulated sample)',
          detail: 'Scheduled gap 110 min; 14 min estimated transfer with luggage.',
          bufferMinutes: 96,
          tone: 'calm',
          isSimulated: true,
        },
        {
          timeLabel: '22:55 IST',
          title: 'Minor 15 min delay reported (simulated sample)',
          detail: 'Onward train +5 min late; estimated buffer remains 86 min.',
          bufferMinutes: 86,
          tone: 'calm',
          isSimulated: true,
        },
      ],
    },
    {
      id: 'disrupted-onward',
      label: 'Sample 3 · Disrupted onward train',
      tag: 'SAMPLE SCENARIO',
      summary: 'Onward train is cancelled — disruption overrides ordinary delay math.',
      isDemo: true,
      winterWatch: true,
      dataSource: 'Illustrative sample scenario (not live railway data)',
      routeSummary: 'Lucknow → Kanpur Central → New Delhi',
      stationCode: 'CNB',
      destinationCode: 'NDLS',
      destinationName: 'New Delhi',
      form: {
        incomingTrain: '12419 · Gomti Express',
        onwardTrain: '12003 · Lucknow Shatabdi',
        changeStation: 'Kanpur Central',
        travelDate,
        scheduledArrivalTime: '08:40',
        scheduledDepartureTime: '10:10',
        overnightDeparture: false,
        incomingDelay: '10',
        connectingDelay: '0',
        incomingStatus: 'RUNNING',
        connectingStatus: 'CANCELLED',
        stationTier: 'MAJOR_JUNCTION',
        heavyLuggage: false,
        accessibilitySupport: false,
        unfamiliarStation: false,
        extraMinutes: '0',
        customMinutes: '10',
        updateAgeMinutes: '5',
      },
      sampleAlternatives: [
        {
          id: 'alt-12033-disrupted',
          train: '12033 · Kanpur Shatabdi',
          departureIso: buildIstIso(travelDate, '11:40'),
          destinationArrivalIso: buildIstIso(travelDate, '16:45'),
          delayMinutes: 0,
          status: 'SCHEDULED',
          isSample: true,
        },
      ],
      sampleTimeline: [
        {
          timeLabel: '07:15 IST',
          title: 'Onward cancellation notice (simulated sample)',
          detail: '12003 marked cancelled. Ordinary buffer math paused.',
          bufferMinutes: 0,
          tone: 'danger',
          isSimulated: true,
        },
      ],
    },
    {
      id: 'stale-unknown-warning',
      label: 'Sample 4 · Stale & unknown update',
      tag: 'SAMPLE SCENARIO',
      summary: '42-minute-old update and unknown incoming status trigger clear warnings.',
      isDemo: true,
      winterWatch: true,
      dataSource: 'Illustrative sample scenario (not live railway data)',
      routeSummary: 'Prayagraj → New Delhi → Amritsar',
      stationCode: 'NDLS',
      destinationCode: 'ASR',
      destinationName: 'Amritsar',
      form: {
        incomingTrain: '12417 · Prayagraj Express',
        onwardTrain: '12029 · Swarna Shatabdi',
        changeStation: 'New Delhi',
        travelDate,
        scheduledArrivalTime: '06:55',
        scheduledDepartureTime: '07:45',
        overnightDeparture: false,
        incomingDelay: '15',
        connectingDelay: '0',
        incomingStatus: 'UNKNOWN',
        connectingStatus: 'RUNNING',
        stationTier: 'LARGE_TERMINAL',
        heavyLuggage: false,
        accessibilitySupport: true,
        unfamiliarStation: true,
        extraMinutes: '0',
        customMinutes: '29',
        updateAgeMinutes: '42',
      },
      sampleAlternatives: [
        {
          id: 'alt-12497',
          train: '12497 · Shan-e-Punjab Express',
          departureIso: buildIstIso(travelDate, '08:50'),
          destinationArrivalIso: buildIstIso(travelDate, '16:25'),
          delayMinutes: 0,
          status: 'SCHEDULED',
          isSample: true,
        },
      ],
      sampleTimeline: [
        {
          timeLabel: '42 min ago',
          title: 'Last known status received (simulated sample)',
          detail: 'Update is older than 15 min and incoming status is unavailable.',
          bufferMinutes: 6,
          tone: 'caution',
          isSimulated: true,
        },
      ],
    },
  ];
}

export const SIMULATED_MONITOR_EVENTS = [
  {
    id: 'incoming-plus-10',
    label: '+10 min incoming delay',
    description: 'Incoming train loses 10 more minutes.',
    deltaIncomingDelay: 10,
    setUpdateAgeMinutes: '1',
  },
  {
    id: 'incoming-plus-20',
    label: '+20 min fog slowdown',
    description: 'Incoming train slows down by 20 more minutes.',
    deltaIncomingDelay: 20,
    setUpdateAgeMinutes: '1',
  },
  {
    id: 'onward-plus-15',
    label: '+15 min onward delay',
    description: 'Onward train departure slips by 15 minutes.',
    deltaConnectingDelay: 15,
    setUpdateAgeMinutes: '1',
  },
  {
    id: 'incoming-unknown',
    label: 'Incoming status unavailable',
    description: 'Incoming train running status becomes unavailable.',
    setIncomingStatus: 'UNKNOWN',
    setUpdateAgeMinutes: '2',
  },
  {
    id: 'onward-cancelled',
    label: 'Onward train cancelled',
    description: 'Onward train is marked cancelled.',
    setConnectingStatus: 'CANCELLED',
    setUpdateAgeMinutes: '1',
  },
  {
    id: 'stale-feed',
    label: 'Stale update (25 min old)',
    description: 'Last update ages past the 15-minute freshness limit.',
    setUpdateAgeMinutes: '25',
  },
];

export function buildScenarioTimestamps(form, referenceNow = new Date()) {
  const scheduledArrival = buildIstIso(form.travelDate, form.scheduledArrivalTime);
  let departureDate = form.travelDate;
  if (form.overnightDeparture) {
    const arrivalBase = new Date(Date.parse(scheduledArrival) + 24 * 3600 * 1000);
    departureDate = getIstDateString(arrivalBase);
  }
  const scheduledDeparture = buildIstIso(departureDate, form.scheduledDepartureTime);

  const hasAge =
    form.updateAgeMinutes !== '' &&
    form.updateAgeMinutes !== null &&
    form.updateAgeMinutes !== undefined;
  const ageMinutes = hasAge ? Number(form.updateAgeMinutes) : NaN;
  const lastUpdatedAt = Number.isFinite(ageMinutes)
    ? addMinutesIst(referenceNow, -ageMinutes)
    : '';

  return {
    scheduledArrival,
    scheduledDeparture,
    lastUpdatedAt,
  };
}
