(function (global) {
  'use strict';

  /* === TEACHER EDITABLE SECTION START: FACTORS, CAUSAL_RULES, MISSIONS === */

  // Default Teacher Classroom Console PIN (edit here to customize)
  const TEACHER_PIN = 'Blmcsswcw';

  // Optional local MP3 sound overrides (drop files into assets/sounds/ to override built-in cartoon synth)
  const SOUND_ASSETS = {
    pickup: 'assets/sounds/card_pickup.mp3',
    place: 'assets/sounds/card_place.mp3',
    snap: 'assets/sounds/card_snap.mp3',
    returnCard: 'assets/sounds/card_return.mp3',
    linkPos: 'assets/sounds/link.mp3',
    linkNeg: 'assets/sounds/link.mp3',
    delete: 'assets/sounds/link.mp3',
    grandCelebrate: 'assets/sounds/grand_celebrate.mp3',
    gameEntry: 'assets/sounds/game_entry.mp3'
  };

  const CATEGORY_META = {
    energy: {
      id: 'energy',
      label: { en: 'Energy', zh: '能源' },
      color: '#2563EB',
      tint: '#EFF6FF',
      border: '#93C5FD'
    },
    carbon: {
      id: 'carbon',
      label: { en: 'Carbon & Gases', zh: '碳與氣體' },
      color: '#059669',
      tint: '#ECFDF5',
      border: '#6EE7B7'
    },
    forest: {
      id: 'forest',
      label: { en: 'Forest & Ecosystems', zh: '森林' },
      color: '#166534',
      tint: '#F0FDF4',
      border: '#86EFAC'
    },
    consequence: {
      id: 'consequence',
      label: { en: 'Climate Impacts', zh: '後果' },
      color: '#EA580C',
      tint: '#FFF7ED',
      border: '#FDBA74'
    },
    intervention: {
      id: 'intervention',
      label: { en: 'Human Actions (Sandbox)', zh: '干擾因素' },
      color: '#7C3AED',
      tint: '#F5F3FF',
      border: '#C4B5FD'
    }
  };

  const FACTORS = [
    {
      id: 'energy_demand',
      name: { en: 'Global Energy Demand', zh: '全球能源需求' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'energy',
      baseline: 50,
      scope: 'core',
      icon: 'plug'
    },
    {
      id: 'renewable_capacity',
      name: { en: 'Non-Fossil Energy Capacity', zh: '非化石燃料產能' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'energy',
      baseline: 50,
      scope: 'core',
      icon: 'solar'
    },
    {
      id: 'fossil_fuel',
      name: { en: 'Fossil Fuel Combustion', zh: '化石燃料燃燒量' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'energy',
      baseline: 50,
      scope: 'core',
      icon: 'barrel'
    },
    {
      id: 'forest_area',
      name: { en: 'Forest Area', zh: '森林面積' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'forest',
      baseline: 50,
      scope: 'core',
      icon: 'trees'
    },
    {
      id: 'cattle_population',
      name: { en: 'Cow Population', zh: '牛隻數量' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'carbon',
      baseline: 50,
      scope: 'core',
      icon: 'cow'
    },
    {
      id: 'co2',
      name: { en: 'CO₂ Concentration', zh: '二氧化碳濃度' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'carbon',
      baseline: 50,
      scope: 'core',
      icon: 'co2'
    },
    {
      id: 'methane',
      name: { en: 'Methane Concentration', zh: '甲烷濃度' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'carbon',
      baseline: 50,
      scope: 'core',
      icon: 'molecule'
    },
    {
      id: 'ghg',
      name: { en: 'Greenhouse Gas Concentration', zh: '溫室氣體濃度' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'carbon',
      baseline: 50,
      scope: 'core',
      icon: 'greenhouse'
    },
    {
      id: 'global_temp',
      name: { en: 'Global Average Temperature', zh: '全球平均溫度' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'consequence',
      baseline: 50,
      scope: 'core',
      icon: 'thermometer'
    },
    {
      id: 'extreme_weather',
      name: { en: 'Extreme Weather Events', zh: '極端天氣事件數量' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'consequence',
      baseline: 50,
      scope: 'core',
      icon: 'storm'
    },
    {
      id: 'glacier_area',
      name: { en: 'Glacier Area', zh: '冰川面積' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'consequence',
      baseline: 50,
      scope: 'core',
      icon: 'glacier'
    },
    {
      id: 'flood_frequency',
      name: { en: 'Flood Frequency', zh: '洪水發生頻率' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'consequence',
      baseline: 50,
      scope: 'core',
      icon: 'flood'
    },
    {
      id: 'deforestation',
      name: { en: 'Deforestation', zh: '砍伐森林' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'intervention',
      baseline: 50,
      scope: 'sandbox',
      icon: 'axe'
    },
    {
      id: 'reforestation',
      name: { en: 'Reforestation', zh: '植樹造林' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'intervention',
      baseline: 50,
      scope: 'sandbox',
      icon: 'sapling'
    },
    {
      id: 'energy_saving',
      name: { en: 'Energy Conservation', zh: '節能措施' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'intervention',
      baseline: 50,
      scope: 'sandbox',
      icon: 'bulb'
    },
    {
      id: 'solar_wind',
      name: { en: 'Solar & Wind Development', zh: '發展太陽能/風能' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'intervention',
      baseline: 50,
      scope: 'sandbox',
      icon: 'turbine'
    },
    {
      id: 'reduce_beef',
      name: { en: 'Reducing Beef Consumption', zh: '減少食用牛肉' },
      unit: { en: 'Index (0–100)', zh: '指數 (0–100)' },
      category: 'intervention',
      baseline: 50,
      scope: 'sandbox',
      icon: 'leaf_plate'
    }
  ];

  const FACTOR_ICONS = {
    plug: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><rect x="13" y="15" width="22" height="18" rx="7" fill="#3B82F6" stroke="#1E40AF" stroke-width="2"/><path d="M19 7v8M29 7v8M24 33v8" stroke="#1E40AF" stroke-width="3.5" stroke-linecap="round"/><circle cx="20" cy="22" r="1.8" fill="#FFFFFF"/><circle cx="28" cy="22" r="1.8" fill="#FFFFFF"/><path d="M21 26c2 2 4 2 6 0" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round"/><polygon points="36,8 33,15 37,15 34,21 41,13 37,13" fill="#FACC15" stroke="#CA8A04" stroke-width="1"/></svg>',
    solar: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><circle cx="24" cy="14" r="7.5" fill="#FACC15" stroke="#D97706" stroke-width="1.8"/><path d="M24 2v3M24 23v3M12 14H9M39 14h-3M15 6l2 2M31 20l2 2M33 6l-2 2M17 20l-2 2" stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round"/><circle cx="21.5" cy="13.5" r="1.2" fill="#92400E"/><circle cx="26.5" cy="13.5" r="1.2" fill="#92400E"/><path d="M22 16.5c1.3 1.2 2.7 1.2 4 0" stroke="#92400E" stroke-width="1.4" fill="none" stroke-linecap="round"/><polygon points="8,42 14,28 34,28 40,42" fill="#2563EB" stroke="#1E3A8A" stroke-width="2" stroke-linejoin="round"/><path d="M24 28v14M11 35h26" stroke="#93C5FD" stroke-width="1.8"/></svg>',
    barrel: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><circle cx="32" cy="10" r="4" fill="#CBD5E1"/><circle cx="36" cy="7" r="2.8" fill="#E2E8F0"/><rect x="12" y="13" width="22" height="28" rx="5" fill="#475569" stroke="#1E293B" stroke-width="2"/><path d="M12 21h22M12 33h22" stroke="#94A3B8" stroke-width="2.5"/><path d="M23 23c-3.5 4-4.5 6-4.5 8.5a4.5 4.5 0 0 0 9 0c0-2.5-1-4.5-4.5-8.5z" fill="#F97316"/><path d="M23 27c-1.5 2-2 3-2 4.2a2 2 0 0 0 4 0c0-1.2-.5-2.2-2-4.2z" fill="#FDE047"/></svg>',
    trees: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><rect x="15" y="31" width="5" height="11" rx="1.5" fill="#92400E"/><rect x="29" y="33" width="4.5" height="9" rx="1.5" fill="#78350F"/><circle cx="17.5" cy="21" r="10" fill="#16A34A" stroke="#14532D" stroke-width="1.8"/><circle cx="31" cy="24" r="8.5" fill="#22C55E" stroke="#166534" stroke-width="1.8"/><circle cx="14" cy="18" r="2.5" fill="#86EFAC" opacity="0.7"/><circle cx="38" cy="11" r="2" fill="#4ADE80"/><circle cx="9" cy="10" r="1.5" fill="#86EFAC"/></svg>',
    cow: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M12 15c-4-2-5-6-2.5-8M36 15c4-2 5-6 2.5-8" stroke="#64748B" stroke-width="3" stroke-linecap="round"/><ellipse cx="10" cy="19" rx="4" ry="2.5" fill="#F8FAFC" stroke="#334155" stroke-width="1.8"/><ellipse cx="38" cy="19" rx="4" ry="2.5" fill="#F8FAFC" stroke="#334155" stroke-width="1.8"/><rect x="11" y="13" width="26" height="24" rx="10" fill="#FFFFFF" stroke="#334155" stroke-width="2"/><path d="M26 14c4 0 7 3 6 7-3 1-6-1-6-7z" fill="#334155"/><circle cx="18" cy="22" r="2.2" fill="#0F172A"/><circle cx="30" cy="22" r="2.2" fill="#0F172A"/><circle cx="15" cy="26" r="2.5" fill="#FECDD3"/><circle cx="33" cy="26" r="2.5" fill="#FECDD3"/><ellipse cx="24" cy="31" rx="8.5" ry="5" fill="#FDA4AF" stroke="#E11D48" stroke-width="1.2"/><circle cx="21" cy="31" r="1.2" fill="#9F1239"/><circle cx="27" cy="31" r="1.2" fill="#9F1239"/></svg>',
    co2: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M14 34h21a8 8 0 0 0 1-15.9A10 10 0 0 0 17 15a8 8 0 0 0-3 19z" fill="#D1FAE5" stroke="#059669" stroke-width="2.2"/><circle cx="19" cy="21" r="1.6" fill="#065F46"/><circle cx="29" cy="21" r="1.6" fill="#065F46"/><text x="24" y="30" text-anchor="middle" font-size="11" font-weight="800" fill="#065F46" font-family="sans-serif">CO₂</text></svg>',
    molecule: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M24 24L12 12M24 24L36 12M24 24L12 36M24 24L36 36" stroke="#059669" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="24" r="7.5" fill="#10B981" stroke="#065F46" stroke-width="1.8"/><circle cx="21.5" cy="22" r="2" fill="#A7F3D0"/><circle cx="12" cy="12" r="4.5" fill="#34D399" stroke="#059669" stroke-width="1.5"/><circle cx="36" cy="12" r="4.5" fill="#34D399" stroke="#059669" stroke-width="1.5"/><circle cx="12" cy="36" r="4.5" fill="#34D399" stroke="#059669" stroke-width="1.5"/><circle cx="36" cy="36" r="4.5" fill="#34D399" stroke="#059669" stroke-width="1.5"/></svg>',
    greenhouse: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M7 38V21L24 8l17 13v17H7z" fill="#ECFDF5" stroke="#059669" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 8v30M15 15v23M33 15v23" stroke="#6EE7B7" stroke-width="1.8"/><circle cx="24" cy="20" r="3" fill="#FDE047"/><path d="M16 32c2.5-3.5 5.5-3.5 8 0s5.5 3.5 8 0" stroke="#F97316" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>',
    thermometer: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><rect x="19" y="6" width="10" height="24" rx="5" fill="#FFF7ED" stroke="#EA580C" stroke-width="2.2"/><circle cx="24" cy="34" r="8" fill="#EF4444" stroke="#B91C1C" stroke-width="2"/><rect x="22" y="13" width="4" height="19" rx="2" fill="#EF4444"/><circle cx="21.5" cy="32" r="2" fill="#FCA5A5"/><path d="M32 13h4M32 19h3M32 25h4" stroke="#EA580C" stroke-width="2" stroke-linecap="round"/></svg>',
    storm: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M12 26h24a6 6 0 0 0 1-11.9A8.5 8.5 0 0 0 20 11a6.5 6.5 0 0 0-8 15z" fill="#94A3B8" stroke="#475569" stroke-width="2"/><path d="M19 18l3 1.5M29 18l-3 1.5" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round"/><polygon points="25,26 18,35 24,35 21,43 31,32 25,32" fill="#FACC15" stroke="#D97706" stroke-width="1.2" stroke-linejoin="round"/><path d="M14 31l-2 5M34 31l-2 5" stroke="#3B82F6" stroke-width="2.2" stroke-linecap="round"/></svg>',
    glacier: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><polygon points="6,36 16,13 24,22 32,9 42,36" fill="#BAE6FD" stroke="#0284C7" stroke-width="2.2" stroke-linejoin="round"/><polygon points="16,13 20,18 14,22" fill="#FFFFFF" opacity="0.8"/><polygon points="32,9 36,18 29,17" fill="#FFFFFF" opacity="0.8"/><path d="M4 39c6-2 10 2 16 0s10-2 16 0 4 1 8 0" stroke="#0284C7" stroke-width="3" fill="none" stroke-linecap="round"/><text x="10" y="13" font-size="9" fill="#0EA5E9">✦</text></svg>',
    flood: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><polygon points="13,22 24,11 35,22" fill="#EA580C" stroke="#9A3412" stroke-width="1.8" stroke-linejoin="round"/><rect x="16" y="22" width="16" height="10" fill="#FFEDD5" stroke="#EA580C" stroke-width="1.5"/><rect x="21" y="24" width="6" height="5" rx="1" fill="#38BDF8"/><path d="M4 33c4-3 7-3 11 0s7 3 11 0 7-3 11 0 5 2 7 0M4 40c4-3 7-3 11 0s7 3 11 0 7-3 11 0 5 2 7 0" stroke="#2563EB" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
    axe: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M13 40L30 13" stroke="#92400E" stroke-width="4.5" stroke-linecap="round"/><path d="M25 11l12 5-5 9-9-5z" fill="#CBD5E1" stroke="#475569" stroke-width="2" stroke-linejoin="round"/><ellipse cx="34" cy="37" rx="7" ry="3.5" fill="#D97706" stroke="#78350F" stroke-width="1.5"/></svg>',
    sapling: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><ellipse cx="24" cy="40" rx="11" ry="3.5" fill="#92400E"/><path d="M24 39V20" stroke="#15803D" stroke-width="3.5" stroke-linecap="round"/><path d="M24 26c-8 0-13-5-13-12 7 0 13 4 13 12z" fill="#4ADE80" stroke="#16A34A" stroke-width="1.8"/><path d="M24 21c8 0 13-5 13-12-7 0-13 4-13 12z" fill="#22C55E" stroke="#15803D" stroke-width="1.8"/><text x="36" y="13" font-size="10" fill="#FACC15">✦</text></svg>',
    bulb: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M15 26a10 10 0 1 1 18 0c-2 2-3 4-3 6H18c0-2-1-4-3-6z" fill="#FDE047" stroke="#CA8A04" stroke-width="2.2"/><circle cx="21" cy="20" r="1.5" fill="#854D0E"/><circle cx="27" cy="20" r="1.5" fill="#854D0E"/><path d="M22 23.5c1.5 1.3 2.5 1.3 4 0" stroke="#854D0E" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M19 36h10M21 40h6" stroke="#64748B" stroke-width="3" stroke-linecap="round"/><path d="M24 4v3M8 20H5M43 20h-3M12 9l2 2M36 9l-2 2" stroke="#FACC15" stroke-width="2.2" stroke-linecap="round"/></svg>',
    turbine: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><path d="M24 21v20M16 41h16" stroke="#475569" stroke-width="3" stroke-linecap="round"/><path d="M24 21L24 6M24 21L11 29M24 21L37 29" stroke="#7C3AED" stroke-width="3.5" stroke-linecap="round"/><circle cx="24" cy="21" r="3.5" fill="#C4B5FD" stroke="#5B21B6" stroke-width="2"/><path d="M10 14c3-4 8-6 14-6" stroke="#A78BFA" stroke-width="1.8" fill="none" stroke-dasharray="3 3" stroke-linecap="round"/></svg>',
    leaf_plate: '<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><circle cx="24" cy="24" r="16" fill="#F5F3FF" stroke="#7C3AED" stroke-width="2.2"/><circle cx="24" cy="24" r="11.5" fill="#FFFFFF" stroke="#DDD6FE" stroke-width="1.5"/><path d="M16 30c0-9 8-14 16-14 0 8-5 14-16 14z" fill="#22C55E" stroke="#15803D" stroke-width="1.5"/><path d="M16 30l10-10" stroke="#DCFCE7" stroke-width="2" stroke-linecap="round"/></svg>',
    polar_bear: '<svg viewBox="0 0 80 80" width="64" height="64" aria-hidden="true"><circle cx="20" cy="23" r="8" fill="#F1F5F9" stroke="#64748B" stroke-width="2.5"/><circle cx="60" cy="23" r="8" fill="#F1F5F9" stroke="#64748B" stroke-width="2.5"/><circle cx="20" cy="23" r="4" fill="#FDA4AF" opacity="0.65"/><circle cx="60" cy="23" r="4" fill="#FDA4AF" opacity="0.65"/><circle cx="40" cy="43" r="24" fill="#FFFFFF" stroke="#64748B" stroke-width="2.5"/><ellipse cx="40" cy="51" rx="11" ry="8" fill="#F1F5F9"/><ellipse cx="26" cy="46" rx="4" ry="2.5" fill="#FECDD3"/><ellipse cx="54" cy="46" rx="4" ry="2.5" fill="#FECDD3"/><circle cx="30" cy="38" r="3.4" fill="#0F172A"/><circle cx="50" cy="38" r="3.4" fill="#0F172A"/><circle cx="31" cy="37" r="1.1" fill="#FFFFFF"/><circle cx="51" cy="37" r="1.1" fill="#FFFFFF"/><ellipse cx="40" cy="47" rx="4.5" ry="3.2" fill="#1E293B"/><path d="M35 53c2.5 3 7.5 3 10 0" stroke="#334155" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M24 19c4-6 28-6 32 0z" fill="#D97706" stroke="#92400E" stroke-width="2"/><path d="M20 19h40" stroke="#78350F" stroke-width="3" stroke-linecap="round"/><path d="M22 63c7 4 29 4 36 0" stroke="#2563EB" stroke-width="6" stroke-linecap="round"/></svg>'
  };

  const CAUSAL_RULES = [
    {
      id: 'r01',
      from: 'energy_demand',
      to: 'fossil_fuel',
      sign: 1,
      weight: 0.55,
      scope: 'core',
      hintWrongDir: {
        en: 'Think carefully: does energy demand drive fossil fuel burning, or does burning fossil fuels create energy demand?',
        zh: '想一想，是全球能源需求帶動化石燃料燃燒，還是燃燒化石燃料產生需求？'
      },
      hintWrongSign: {
        en: 'When global energy demand rises, do power plants burn MORE (+) or LESS (−) fossil fuels?',
        zh: '當全球能源需求上升時，化石燃料燃燒量會增加 (+) 還是減少 (−)？'
      },
      explanation: {
        en: 'Higher global energy demand increases fossil fuel combustion to generate electricity and transport power.',
        zh: '全球能源需求上升會令發電及運輸消耗更多化石燃料。'
      }
    },
    {
      id: 'r02',
      from: 'renewable_capacity',
      to: 'fossil_fuel',
      sign: -1,
      weight: 0.50,
      scope: 'core',
      hintWrongDir: {
        en: 'Which is the cause here: expanding renewable energy capacity or fossil fuel combustion?',
        zh: '想一想，是再生能源產能影響化石燃料燃燒量，還是相反？'
      },
      hintWrongSign: {
        en: 'If we produce MORE clean non-fossil energy, do we need MORE (+) or LESS (−) fossil fuels?',
        zh: '當非化石燃料（再生能源）產能增加時，我們需要燃燒更多 (+) 還是更少 (−) 化石燃料？'
      },
      explanation: {
        en: 'More non-fossil renewable energy replaces fossil fuels, reducing fossil fuel combustion.',
        zh: '增加非化石燃料產能可替代化石燃料，減少其燃燒量。'
      }
    },
    {
      id: 'r03',
      from: 'fossil_fuel',
      to: 'co2',
      sign: 1,
      weight: 0.60,
      scope: 'core',
      hintWrongDir: {
        en: 'Think carefully: does burning fossil fuels release CO₂, or does CO₂ cause fossil fuels to burn?',
        zh: '想一想，是燃燒化石燃料釋放二氧化碳，還是二氧化碳導致燃燒？'
      },
      hintWrongSign: {
        en: 'Burning coal, oil, and gas releases carbon. Does CO₂ concentration go UP (+) or DOWN (−)?',
        zh: '燃燒化石燃料會釋放碳，二氧化碳濃度會上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'Burning fossil fuels releases carbon dioxide (CO₂) into the atmosphere.',
        zh: '燃燒化石燃料會把大量二氧化碳排放到大氣中。'
      }
    },
    {
      id: 'r04',
      from: 'forest_area',
      to: 'co2',
      sign: -1,
      weight: 0.50,
      scope: 'core',
      hintWrongDir: {
        en: 'Think carefully: does forest area affect atmospheric CO₂, or does CO₂ directly change arrow direction here?',
        zh: '想一想，是森林面積影響大氣中的二氧化碳濃度，還是相反？'
      },
      hintWrongSign: {
        en: 'Trees absorb CO₂ during photosynthesis. When forest area increases, does CO₂ go UP (+) or DOWN (−)?',
        zh: '樹木進行光合作用吸收 CO₂，森林面積增加時，二氧化碳濃度會增加 (+) 還是減少 (−)？'
      },
      explanation: {
        en: 'Trees absorb CO₂ through photosynthesis, so larger forest area reduces atmospheric CO₂.',
        zh: '樹木透過光合作用吸收二氧化碳，森林面積越大，二氧化碳濃度越低。'
      }
    },
    {
      id: 'r05',
      from: 'cattle_population',
      to: 'methane',
      sign: 1,
      weight: 0.60,
      scope: 'core',
      hintWrongDir: {
        en: 'Think carefully: do cows produce methane, or does methane create cows?',
        zh: '想一想，是牛隻數量影響甲烷濃度，還是甲烷產生牛隻？'
      },
      hintWrongSign: {
        en: 'Cows release methane during digestion. More cows means MORE (+) or LESS (−) methane?',
        zh: '牛隻消化過程會排放甲烷，牛隻數量增加時，甲烷濃度會上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'Cows release methane gas (CH₄) during digestion, raising methane concentration.',
        zh: '牛隻消化時會釋放甲烷，牛隻越多，甲烷濃度越高。'
      }
    },
    {
      id: 'r06',
      from: 'co2',
      to: 'ghg',
      sign: 1,
      weight: 0.55,
      scope: 'core',
      hintWrongDir: {
        en: 'CO₂ is a specific greenhouse gas. Does CO₂ contribute to total greenhouse gas concentration?',
        zh: '二氧化碳是溫室氣體的一種，應該由 CO₂ 指向溫室氣體濃度，還是相反？'
      },
      hintWrongSign: {
        en: 'Since CO₂ is a greenhouse gas, when CO₂ rises, does total GHG rise (+) or fall (−)?',
        zh: '二氧化碳屬於溫室氣體，CO₂ 上升時，溫室氣體總濃度會上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'CO₂ is a major greenhouse gas, so higher CO₂ increases total greenhouse gas concentration.',
        zh: '二氧化碳是主要溫室氣體，其濃度上升會推高整體溫室氣體濃度。'
      }
    },
    {
      id: 'r07',
      from: 'methane',
      to: 'ghg',
      sign: 1,
      weight: 0.45,
      scope: 'core',
      hintWrongDir: {
        en: 'Methane is a specific greenhouse gas. Check the arrow direction from Methane to Greenhouse Gas.',
        zh: '甲烷是溫室氣體的一種，請檢視甲烷濃度與溫室氣體濃度的因果方向。'
      },
      hintWrongSign: {
        en: 'Since methane is a potent greenhouse gas, more methane means MORE (+) or LESS (−) GHG?',
        zh: '甲烷是強力溫室氣體，甲烷上升時，溫室氣體濃度會上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'Methane traps heat effectively and increases total greenhouse gas concentration.',
        zh: '甲烷是強效溫室氣體，其上升會增加整體溫室氣體濃度。'
      }
    },
    {
      id: 'r08',
      from: 'ghg',
      to: 'global_temp',
      sign: 1,
      weight: 0.60,
      scope: 'core',
      hintWrongDir: {
        en: 'Think carefully: do greenhouse gases trap heat to raise temperature, or does temperature create GHG here?',
        zh: '想一想，是溫室氣體濃度影響全球平均溫度，還是相反？'
      },
      hintWrongSign: {
        en: 'Greenhouse gases trap infrared heat around Earth. More GHG makes Earth WARMER (+) or COOLER (−)?',
        zh: '溫室氣體會留住熱量，溫室氣體濃度上升時，全球平均溫度會上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'Greenhouse gases trap heat in the atmosphere, raising global average temperature.',
        zh: '溫室氣體在大氣中鎖住熱量，令全球平均溫度上升。'
      }
    },
    {
      id: 'r09',
      from: 'global_temp',
      to: 'extreme_weather',
      sign: 1,
      weight: 0.55,
      scope: 'core',
      hintWrongDir: {
        en: 'Does rising global temperature drive more extreme weather, or do storms set global average temperature?',
        zh: '想一想，是全球平均溫度上升導致極端天氣增多，還是極端天氣決定全球平均溫度？'
      },
      hintWrongSign: {
        en: 'Warmer air holds more moisture and thermal energy. When global temperature rises, do extreme weather events go UP (+) or DOWN (−)?',
        zh: '氣溫上升令大氣累積更多水氣與熱能，極端天氣事件數量會增加 (+) 還是減少 (−)？'
      },
      explanation: {
        en: 'Higher global temperatures add heat energy and water vapour to the atmosphere, intensifying heatwaves, typhoons, and heavy rainfall.',
        zh: '全球平均溫度上升會為大氣注入更多熱能與水氣，加劇熱浪、颱風與極端暴雨的發生次數。'
      }
    },
    {
      id: 'r10',
      from: 'global_temp',
      to: 'glacier_area',
      sign: -1,
      weight: 0.60,
      scope: 'core',
      hintWrongDir: {
        en: 'Think carefully: does rising global temperature melt glaciers, or do glaciers control global temperature in this link?',
        zh: '想一想，是全球平均溫度影響冰川面積，還是相反？'
      },
      hintWrongSign: {
        en: 'When Earth gets warmer, ice melts! Does glacier area INCREASE (+) or DECREASE (−)?',
        zh: '當全球溫度上升時冰川會融化，冰川面積會增加 (+) 還是減少 (−)？'
      },
      explanation: {
        en: 'Higher global temperatures accelerate ice melting, shrinking glacier area.',
        zh: '全球平均溫度上升會加速冰雪融化，導致冰川面積縮小。'
      }
    },
    {
      id: 'r11',
      from: 'glacier_area',
      to: 'flood_frequency',
      sign: -1,
      weight: 0.55,
      scope: 'core',
      hintWrongDir: {
        en: 'Check the direction: does shrinking glacier area add meltwater that affects floods, or do floods change glacier area?',
        zh: '想一想，是冰川面積減少影響洪水發生頻率，還是洪水影響冰川面積？'
      },
      hintWrongSign: {
        en: 'Watch closely! When glacier area DECREASES (melts into the sea), flood frequency INCREASES. That is an OPPOSITE (−) relationship!',
        zh: '留意：當冰川面積減少（融化成水流入海洋），洪水頻率會上升，兩者是反向 (−) 關係！'
      },
      explanation: {
        en: 'As glacier area shrinks, meltwater raises sea levels and increases coastal flood frequency (negative correlation).',
        zh: '冰川面積越少，融水使海平面上升，洪水發生頻率越高（負相關）。'
      }
    },
    {
      id: 'r12',
      from: 'extreme_weather',
      to: 'flood_frequency',
      sign: 1,
      weight: 0.55,
      scope: 'core',
      hintWrongDir: {
        en: 'Think carefully: do extreme rainstorms cause floods, or do floods cause extreme weather events?',
        zh: '想一想，是極端天氣事件（如暴雨）導致洪水，還是洪水導致極端天氣？'
      },
      hintWrongSign: {
        en: 'More extreme rainstorms and typhoons make floods happen MORE (+) or LESS (−) often?',
        zh: '當極端暴雨和風暴增多時，洪水發生頻率會上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'More frequent extreme rainfall and storms directly increase flood frequency.',
        zh: '極端暴雨與風暴增多會直接增加洪水發生的頻率。'
      }
    },
    {
      id: 'r13',
      from: 'deforestation',
      to: 'forest_area',
      sign: -1,
      weight: 0.55,
      scope: 'sandbox',
      hintWrongDir: {
        en: 'Deforestation is a human action that directly changes Forest Area.',
        zh: '砍伐森林是人類活動，會直接改變森林面積。'
      },
      hintWrongSign: {
        en: 'Cutting down trees makes Forest Area go UP (+) or DOWN (−)?',
        zh: '砍伐樹木會令森林面積上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'Clearing forests directly reduces total forest area.',
        zh: '砍伐森林會直接減少地球的森林面積。'
      }
    },
    {
      id: 'r14',
      from: 'reforestation',
      to: 'forest_area',
      sign: 1,
      weight: 0.55,
      scope: 'sandbox',
      hintWrongDir: {
        en: 'Reforestation is a human action that directly changes Forest Area.',
        zh: '植樹造林是人類行動，會直接影響森林面積。'
      },
      hintWrongSign: {
        en: 'Planting new trees makes Forest Area go UP (+) or DOWN (−)?',
        zh: '植樹造林會令森林面積增加 (+) 還是減少 (−)？'
      },
      explanation: {
        en: 'Planting trees expands forest area over time.',
        zh: '植樹造林有助擴大森林面積。'
      }
    },
    {
      id: 'r15',
      from: 'energy_saving',
      to: 'energy_demand',
      sign: -1,
      weight: 0.55,
      scope: 'sandbox',
      hintWrongDir: {
        en: 'Energy conservation actions directly influence Global Energy Demand.',
        zh: '節能措施會直接影響全球能源需求。'
      },
      hintWrongSign: {
        en: 'When people save energy, does Global Energy Demand go UP (+) or DOWN (−)?',
        zh: '推行節能措施後，全球能源需求會上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'Energy efficiency and conservation lower total energy demand.',
        zh: '節能措施能有效降低全球能源需求。'
      }
    },
    {
      id: 'r16',
      from: 'solar_wind',
      to: 'renewable_capacity',
      sign: 1,
      weight: 0.55,
      scope: 'sandbox',
      hintWrongDir: {
        en: 'Developing solar and wind power directly expands Non-Fossil Energy Capacity.',
        zh: '發展太陽能和風能會直接提升非化石燃料產能。'
      },
      hintWrongSign: {
        en: 'Building more solar panels and wind turbines INCREASES (+) or DECREASES (−) renewable capacity?',
        zh: '發展太陽能與風能會增加 (+) 還是減少 (−) 非化石燃料產能？'
      },
      explanation: {
        en: 'Investing in solar and wind increases non-fossil renewable energy capacity.',
        zh: '興建太陽能及風力發電設施可提高非化石燃料產能。'
      }
    },
    {
      id: 'r17',
      from: 'reduce_beef',
      to: 'cattle_population',
      sign: -1,
      weight: 0.55,
      scope: 'sandbox',
      hintWrongDir: {
        en: 'Reducing beef consumption lowers demand for cow farming.',
        zh: '減少食用牛肉會直接影響牛隻養殖數量。'
      },
      hintWrongSign: {
        en: 'If people eat less beef, does Cow Population go UP (+) or DOWN (−)?',
        zh: '當減少食用牛肉時，牛隻數量會上升 (+) 還是下降 (−)？'
      },
      explanation: {
        en: 'Lower beef demand reduces global cow population.',
        zh: '減少食用牛肉能減少養牛需求，從而降低牛隻數量。'
      }
    }
  ];

  const MISSIONS = [
    {
      id: 'm1',
      number: 1,
      title: {
        en: 'Mission 1: Understanding the Greenhouse Effect',
        zh: '任務 1：認識溫室效應'
      },
      goal: {
        en: 'Drag the 4 factors into the dashed slots and connect them with + or − arrows to show how burning fossil fuels warms Earth.',
        zh: '將 4 個因素拖曳到虛線框內，並用 + 或 − 箭頭連接，展示燃燒化石燃料如何使地球變暖。'
      },
      allowedFactors: ['fossil_fuel', 'co2', 'ghg', 'global_temp'],
      requiredEdges: [
        { from: 'fossil_fuel', to: 'co2', sign: 1 },
        { from: 'co2', to: 'ghg', sign: 1 },
        { from: 'ghg', to: 'global_temp', sign: 1 }
      ],
      ghostSlots: [
        { factorId: 'fossil_fuel', x: 30, y: 100 },
        { factorId: 'co2', x: 275, y: 100 },
        { factorId: 'ghg', x: 520, y: 100 },
        { factorId: 'global_temp', x: 765, y: 100 }
      ],
      quiz: null,
      predictionChallenge: null,
      scienceFact: {
        en: 'Greenhouse gases like CO₂ act like a warm blanket around Earth. Without them, Earth would be frozen, but adding too much CO₂ from fossil fuels traps extra heat and raises global temperature.',
        zh: '二氧化碳等溫室氣體像地球的保暖毯。適量的溫室氣體讓地球適合居住，但燃燒過多化石燃料會困住過多熱量，令全球氣溫上升。'
      }
    },
    {
      id: 'm2',
      number: 2,
      title: {
        en: 'Mission 2: Role of Forests & Cows',
        zh: '任務 2：森林與畜牧業的角色'
      },
      goal: {
        en: 'Explore how forests absorb CO₂ (−) and cows release methane (+), then answer the checkpoint question!',
        zh: '探索森林如何吸收 CO₂ (−) 及牛隻如何排放甲烷 (+)，並回答科學思考題！'
      },
      allowedFactors: ['fossil_fuel', 'forest_area', 'cattle_population', 'co2', 'methane', 'ghg', 'global_temp'],
      requiredEdges: [
        { from: 'fossil_fuel', to: 'co2', sign: 1 },
        { from: 'forest_area', to: 'co2', sign: -1 },
        { from: 'cattle_population', to: 'methane', sign: 1 },
        { from: 'co2', to: 'ghg', sign: 1 },
        { from: 'methane', to: 'ghg', sign: 1 },
        { from: 'ghg', to: 'global_temp', sign: 1 }
      ],
      ghostSlots: null,
      quiz: {
        question: {
          en: 'If we double forest area while keeping fossil fuels steady, what happens to CO₂ and greenhouse gases?',
          zh: '如果化石燃料燃燒量不變，但我們將森林面積加倍，二氧化碳與溫室氣體會如何變化？'
        },
        options: [
          {
            en: 'Both CO₂ and greenhouse gases increase.',
            zh: '二氧化碳與溫室氣體都會上升。'
          },
          {
            en: 'CO₂ decreases because trees absorb it, which lowers greenhouse gases.',
            zh: '樹木吸收更多二氧化碳使其濃度下降，進而降低溫室氣體濃度。'
          },
          {
            en: 'Forests have no effect on CO₂ or greenhouse gases.',
            zh: '森林對二氧化碳與溫室氣體沒有影響。'
          }
        ],
        correctIndex: 1,
        explanation: {
          en: 'Trees absorb CO₂ during photosynthesis (a negative − link). Lower CO₂ reduces total greenhouse gas concentration!',
          zh: '樹木透過光合作用吸收二氧化碳（負相關 −）。二氧化碳減少會令整體溫室氣體濃度隨之下降！'
        }
      },
      predictionChallenge: null,
      scienceFact: {
        en: 'Forests are natural carbon sinks, while methane from cows traps over 25 times more heat per molecule than CO₂ over a 100-year period.',
        zh: '森林是天然的碳匯，而牛隻排放的甲烷在百年尺度上的吸熱能力更是二氧化碳的 25 倍以上。'
      }
    },
    {
      id: 'm3',
      number: 3,
      title: {
        en: 'Mission 3: Consequences of Global Warming',
        zh: '任務 3：全球暖化的後果'
      },
      goal: {
        en: 'Connect Global Average Temperature to Glacier Area, Extreme Weather, and Flood Frequency, then test your prediction!',
        zh: '連接全球平均溫度、冰川面積、極端天氣與洪水頻率，並進行「先預測、後模擬」挑戰！'
      },
      allowedFactors: ['global_temp', 'glacier_area', 'extreme_weather', 'flood_frequency'],
      requiredEdges: [
        { from: 'global_temp', to: 'glacier_area', sign: -1 },
        { from: 'global_temp', to: 'extreme_weather', sign: 1 },
        { from: 'glacier_area', to: 'flood_frequency', sign: -1 },
        { from: 'extreme_weather', to: 'flood_frequency', sign: 1 }
      ],
      ghostSlots: null,
      quiz: null,
      predictionChallenge: {
        driverId: 'global_temp',
        driverValue: 80,
        targetId: 'flood_frequency',
        question: {
          en: 'If Global Average Temperature rises to High, how will Flood Frequency change?',
          zh: '如果全球平均溫度上升至「偏高」，洪水發生頻率會如何變化？'
        },
        options: [
          { id: 'increase', en: 'Increase', zh: '上升' },
          { id: 'same', en: 'Stay the Same', zh: '維持不變' },
          { id: 'decrease', en: 'Decrease', zh: '下降' }
        ],
        expectedOutcome: 'increase'
      },
      scienceFact: {
        en: 'Melting glaciers add water to Earth’s oceans, raising sea levels. Combined with heavier rainstorms from extreme weather, coastal and river flooding becomes much more frequent.',
        zh: '冰川融化使大量淡水流入海洋推高海平面，加上極端暴雨增多，令沿海及河道洪水變得更頻繁。'
      }
    },
    {
      id: 'm4',
      number: 4,
      title: {
        en: 'Mission 4: Earth Rescue',
        zh: '任務 4：拯救地球行動'
      },
      goal: {
        en: 'Connect Solar & Wind and Reforestation to the climate system, then cool a warming Earth back to safe levels!',
        zh: '連接太陽能與風能、植樹造林的因果鏈，並親手將升溫中的地球降溫至安全水平！'
      },
      allowedFactors: ['solar_wind', 'reforestation', 'renewable_capacity', 'fossil_fuel', 'forest_area', 'co2', 'ghg', 'global_temp'],
      requiredEdges: [
        { from: 'solar_wind', to: 'renewable_capacity', sign: 1 },
        { from: 'renewable_capacity', to: 'fossil_fuel', sign: -1 },
        { from: 'reforestation', to: 'forest_area', sign: 1 },
        { from: 'fossil_fuel', to: 'co2', sign: 1 },
        { from: 'forest_area', to: 'co2', sign: -1 },
        { from: 'co2', to: 'ghg', sign: 1 },
        { from: 'ghg', to: 'global_temp', sign: 1 }
      ],
      ghostSlots: null,
      quiz: null,
      predictionChallenge: null,
      rescueChallenge: {
        initialDemand: 85,
        targetTempMax: 50,
        levers: ['solar_wind', 'reforestation']
      },
      scienceFact: {
        en: 'Clean energy cuts new CO₂ emissions while reforestation absorbs existing CO₂ — combining both cools our planet far more effectively than doing only one!',
        zh: '潔淨能源可從源頭減少 CO₂ 排放，而植樹造林能吸收大氣中的 CO₂——兩者雙管齊下，降溫效果遠比單一措施顯著！'
      }
    }
  ];

  const SANDBOX_PRESETS = [
    {
      id: 'complete',
      name: { en: 'Load Complete Example', zh: '載入完整氣候模型' },
      nodes: [
        { id: 'energy_demand', x: 30, y: 30, value: 50 },
        { id: 'renewable_capacity', x: 275, y: 30, value: 50 },
        { id: 'forest_area', x: 520, y: 30, value: 50 },
        { id: 'cattle_population', x: 765, y: 30, value: 50 },
        { id: 'fossil_fuel', x: 150, y: 340, value: 50 },
        { id: 'methane', x: 765, y: 340, value: 50 },
        { id: 'co2', x: 320, y: 650, value: 50 },
        { id: 'ghg', x: 600, y: 650, value: 50 },
        { id: 'global_temp', x: 320, y: 960, value: 50 },
        { id: 'extreme_weather', x: 600, y: 960, value: 50 },
        { id: 'glacier_area', x: 195, y: 1270, value: 50 },
        { id: 'flood_frequency', x: 465, y: 1270, value: 50 }
      ],
      edges: [
        { from: 'energy_demand', to: 'fossil_fuel', sign: 1 },
        { from: 'renewable_capacity', to: 'fossil_fuel', sign: -1 },
        { from: 'fossil_fuel', to: 'co2', sign: 1 },
        { from: 'forest_area', to: 'co2', sign: -1 },
        { from: 'cattle_population', to: 'methane', sign: 1 },
        { from: 'co2', to: 'ghg', sign: 1 },
        { from: 'methane', to: 'ghg', sign: 1 },
        { from: 'ghg', to: 'global_temp', sign: 1 },
        { from: 'global_temp', to: 'extreme_weather', sign: 1 },
        { from: 'global_temp', to: 'glacier_area', sign: -1 },
        { from: 'glacier_area', to: 'flood_frequency', sign: -1 },
        { from: 'extreme_weather', to: 'flood_frequency', sign: 1 }
      ]
    },
    {
      id: 'low_emission',
      name: { en: 'Low-Emission Scenario', zh: '低碳減排情境' },
      nodes: [
        { id: 'energy_saving', x: 30, y: 30, value: 85 },
        { id: 'solar_wind', x: 275, y: 30, value: 85 },
        { id: 'reforestation', x: 520, y: 30, value: 85 },
        { id: 'reduce_beef', x: 765, y: 30, value: 80 },
        { id: 'energy_demand', x: 30, y: 340, value: 50 },
        { id: 'renewable_capacity', x: 275, y: 340, value: 50 },
        { id: 'forest_area', x: 520, y: 340, value: 50 },
        { id: 'cattle_population', x: 765, y: 340, value: 50 },
        { id: 'fossil_fuel', x: 150, y: 650, value: 50 },
        { id: 'methane', x: 765, y: 650, value: 50 },
        { id: 'co2', x: 320, y: 960, value: 50 },
        { id: 'ghg', x: 600, y: 960, value: 50 },
        { id: 'global_temp', x: 320, y: 1270, value: 50 },
        { id: 'extreme_weather', x: 600, y: 1270, value: 50 },
        { id: 'glacier_area', x: 195, y: 1580, value: 50 },
        { id: 'flood_frequency', x: 465, y: 1580, value: 50 }
      ],
      edges: [
        { from: 'energy_saving', to: 'energy_demand', sign: -1 },
        { from: 'solar_wind', to: 'renewable_capacity', sign: 1 },
        { from: 'reforestation', to: 'forest_area', sign: 1 },
        { from: 'reduce_beef', to: 'cattle_population', sign: -1 },
        { from: 'energy_demand', to: 'fossil_fuel', sign: 1 },
        { from: 'renewable_capacity', to: 'fossil_fuel', sign: -1 },
        { from: 'fossil_fuel', to: 'co2', sign: 1 },
        { from: 'forest_area', to: 'co2', sign: -1 },
        { from: 'cattle_population', to: 'methane', sign: 1 },
        { from: 'co2', to: 'ghg', sign: 1 },
        { from: 'methane', to: 'ghg', sign: 1 },
        { from: 'ghg', to: 'global_temp', sign: 1 },
        { from: 'global_temp', to: 'extreme_weather', sign: 1 },
        { from: 'global_temp', to: 'glacier_area', sign: -1 },
        { from: 'glacier_area', to: 'flood_frequency', sign: -1 },
        { from: 'extreme_weather', to: 'flood_frequency', sign: 1 }
      ]
    },
    {
      id: 'high_emission',
      name: { en: 'High-Emission Scenario', zh: '高碳排放情境' },
      nodes: [
        { id: 'deforestation', x: 520, y: 30, value: 85 },
        { id: 'energy_demand', x: 30, y: 340, value: 85 },
        { id: 'renewable_capacity', x: 275, y: 340, value: 30 },
        { id: 'forest_area', x: 520, y: 340, value: 50 },
        { id: 'cattle_population', x: 765, y: 340, value: 80 },
        { id: 'fossil_fuel', x: 150, y: 650, value: 50 },
        { id: 'methane', x: 765, y: 650, value: 50 },
        { id: 'co2', x: 320, y: 960, value: 50 },
        { id: 'ghg', x: 600, y: 960, value: 50 },
        { id: 'global_temp', x: 320, y: 1270, value: 50 },
        { id: 'extreme_weather', x: 600, y: 1270, value: 50 },
        { id: 'glacier_area', x: 195, y: 1580, value: 50 },
        { id: 'flood_frequency', x: 465, y: 1580, value: 50 }
      ],
      edges: [
        { from: 'deforestation', to: 'forest_area', sign: -1 },
        { from: 'energy_demand', to: 'fossil_fuel', sign: 1 },
        { from: 'renewable_capacity', to: 'fossil_fuel', sign: -1 },
        { from: 'fossil_fuel', to: 'co2', sign: 1 },
        { from: 'forest_area', to: 'co2', sign: -1 },
        { from: 'cattle_population', to: 'methane', sign: 1 },
        { from: 'co2', to: 'ghg', sign: 1 },
        { from: 'methane', to: 'ghg', sign: 1 },
        { from: 'ghg', to: 'global_temp', sign: 1 },
        { from: 'global_temp', to: 'extreme_weather', sign: 1 },
        { from: 'global_temp', to: 'glacier_area', sign: -1 },
        { from: 'glacier_area', to: 'flood_frequency', sign: -1 },
        { from: 'extreme_weather', to: 'flood_frequency', sign: 1 }
      ]
    }
  ];

  const I18N = {
    en: {
      appTitle: 'Climate Change Simulator',
      sandboxTitle: 'Free Explore (Sandbox)',
      linksLabel: 'Links',
      hintBtn: 'Hint',
      showAnswerBtn: 'Show Answer',
      checkBtn: 'Check',
      resetBtn: 'Reset',
      langBtn: '繁中',
      homeBtn: 'Home',
      scoreLabel: 'Score',
      stageLabel: 'Stage',
      lockedScoreTag: 'Score Locked',
      levelVeryLow: 'Very Low',
      levelLow: 'Low',
      levelNormal: 'Normal',
      levelHigh: 'High',
      levelVeryHigh: 'Very High',
      paletteHeading: 'Factor Palette',
      addBtn: '+ Add',
      addedLabel: 'Added',
      connectBtn: 'Connect →',
      simHeading: 'Simulation',
      runBtn: 'Run',
      pauseBtn: 'Pause',
      stepBtn: 'Step',
      resetSimBtn: 'Reset Sim',
      speedLabel: 'Speed',
      liveBarsHeading: 'Live Factor Levels',
      trendChartHeading: 'Trend Over Time',
      coachHeading: 'Pip the Polar Bear',
      coachWelcome: 'Hi Climate Detective! Drag factors onto the canvas and connect them with + or − arrows.',
      flipLink: 'Flip +/−',
      deleteLink: 'Delete Link',
      closeBtn: 'Close',
      startMission1: 'Start Mission 1',
      freeExplore: 'Free Explore (Sandbox)',
      saveBtn: 'Save',
      loadBtn: 'Load',
      exportPngBtn: 'Export PNG'
    },
    zh: {
      appTitle: '氣候變化模擬器',
      sandboxTitle: '自由探索（沙盒模式）',
      linksLabel: '連結',
      hintBtn: '提示',
      showAnswerBtn: '查看答案',
      checkBtn: '檢查',
      resetBtn: '重設',
      langBtn: 'EN',
      homeBtn: '主頁',
      scoreLabel: '分數',
      stageLabel: '關卡',
      lockedScoreTag: '分數已鎖定',
      levelVeryLow: '極低',
      levelLow: '偏低',
      levelNormal: '正常',
      levelHigh: '偏高',
      levelVeryHigh: '極高',
      paletteHeading: '因素卡片庫',
      addBtn: '+ 加入',
      addedLabel: '已加入',
      connectBtn: '連接 →',
      simHeading: '系統模擬',
      runBtn: '運行',
      pauseBtn: '暫停',
      stepBtn: '單步',
      resetSimBtn: '重設模擬',
      speedLabel: '速度',
      liveBarsHeading: '即時數值變化',
      trendChartHeading: '時間趨勢圖',
      coachHeading: '北極熊 Pip 導師',
      coachWelcome: '你好，氣候小偵探！把因素卡片拖曳到畫布上，並用 + 或 − 箭頭連接起來吧。',
      flipLink: '切換 +/−',
      deleteLink: '刪除連結',
      closeBtn: '關閉',
      startMission1: '開始任務 1',
      freeExplore: '自由探索（沙盒模式）',
      saveBtn: '儲存',
      loadBtn: '載入',
      exportPngBtn: '匯出 PNG'
    }
  };

  const UI_ASSETS = {
    pipPolarBear: 'assets/ui/pip-mascot.png',
    pipMascot: 'assets/ui/pip-mascot.png',
    earthCool: 'assets/ui/earth_cool.png',
    earthHot: 'assets/ui/earth_hot.png',
    logo: 'assets/ui/logo-icon.png'
  };

  const DECK_TABS = [
    { id: 'All', label: { en: 'All 17', zh: '全部 17' } },
    { id: 'Actions', label: { en: 'Human Choices', zh: '人類選擇' } },
    { id: 'Energy & Forest', label: { en: 'Energy, Land & Farming', zh: '能源、森林與畜牧' } },
    { id: 'Gases', label: { en: 'Gases', zh: '溫室氣體' } },
    { id: 'Impacts', label: { en: 'Impacts', zh: '氣候影響' } }
  ];

  const ZONES = [
    {
      id: 'human_actions',
      label: { en: 'Human Choices', zh: '人類選擇' },
      order: 1,
      bgColor: '#e5dced',
      accentColor: '#8e63ce',
      bgImage: 'assets/backgrounds/zone_bg_human_actions.jpeg'
    },
    {
      id: 'energy_forest',
      label: { en: 'Energy, Land & Farming', zh: '能源、森林與畜牧' },
      order: 2,
      bgColor: '#c9e5d5',
      accentColor: '#4da364',
      bgImage: 'assets/backgrounds/zone_bg_energy_forest.jpeg'
    },
    {
      id: 'carbon_gases',
      label: { en: 'Gases', zh: '溫室氣體' },
      order: 3,
      bgColor: '#badff0',
      accentColor: '#339eb3',
      bgImage: 'assets/backgrounds/zone_bg_carbon_gases.jpeg'
    },
    {
      id: 'climate_impacts',
      label: { en: 'Impacts', zh: '氣候影響' },
      order: 4,
      bgColor: '#cde9f4',
      accentColor: '#e57f50',
      bgImage: 'assets/backgrounds/zone_bg_climate_impacts.jpeg'
    }
  ];

  const ARROW_STYLES = {
    '+': { color: '#e85349', dashed: false, label: { en: 'Same Direction (+)', zh: '同向 (+)' } },
    '-': { color: '#2d82d6', dashed: true, label: { en: 'Opposite Direction (−)', zh: '反向 (−)' } }
  };

  const FACTOR_ASSET_META = {
    energy_saving: {
      iconPath: 'assets/factors/energy_conservation.png',
      shortName: { en: 'Energy Conservation', zh: '節能措施' },
      deckLabel: { en: 'Energy Saving', zh: '節能措施' },
      zoneId: 'human_actions',
      deckTab: 'Actions',
      borderColor: '#8e63ce',
      orderInZone: 0
    },
    solar_wind: {
      iconPath: 'assets/factors/solar_wind_development.png',
      shortName: { en: 'Solar & Wind', zh: '太陽能/風能' },
      zoneId: 'human_actions',
      deckTab: 'Actions',
      borderColor: '#8e63ce',
      orderInZone: 1
    },
    deforestation: {
      iconPath: 'assets/factors/deforestation.png',
      shortName: { en: 'Deforestation', zh: '砍伐森林' },
      zoneId: 'human_actions',
      deckTab: 'Actions',
      borderColor: '#8e63ce',
      orderInZone: 2
    },
    reforestation: {
      iconPath: 'assets/factors/reforestation.png',
      shortName: { en: 'Reforestation', zh: '植樹造林' },
      zoneId: 'human_actions',
      deckTab: 'Actions',
      borderColor: '#8e63ce',
      orderInZone: 3
    },
    reduce_beef: {
      iconPath: 'assets/factors/reducing_beef_consumption.png',
      shortName: { en: 'Reducing Beef', zh: '減少食牛' },
      zoneId: 'human_actions',
      deckTab: 'Actions',
      borderColor: '#8e63ce',
      orderInZone: 4
    },
    energy_demand: {
      iconPath: 'assets/factors/global_energy_demand.png',
      shortName: { en: 'Global Energy Demand', zh: '能源需求' },
      deckLabel: { en: 'Energy Demand', zh: '能源需求' },
      zoneId: 'energy_forest',
      deckTab: 'Energy & Forest',
      borderColor: '#3b82c4',
      orderInZone: 0
    },
    renewable_capacity: {
      iconPath: 'assets/factors/non_fossil_energy_capacity.png',
      shortName: { en: 'Non-Fossil Energy', zh: '非化石能源' },
      zoneId: 'energy_forest',
      deckTab: 'Energy & Forest',
      borderColor: '#3b82c4',
      orderInZone: 1
    },
    fossil_fuel: {
      iconPath: 'assets/factors/fossil_fuel_combustion.png',
      shortName: { en: 'Fossil Fuel Combustion', zh: '化石燃料' },
      deckLabel: { en: 'Fossil Fuels', zh: '化石燃料' },
      zoneId: 'energy_forest',
      deckTab: 'Energy & Forest',
      borderColor: '#637282',
      orderInZone: 2,
      inStage1: true,
      stage1Order: 1
    },
    forest_area: {
      iconPath: 'assets/factors/forest_area.png',
      shortName: { en: 'Forest Area', zh: '森林面積' },
      zoneId: 'energy_forest',
      deckTab: 'Energy & Forest',
      borderColor: '#4da364',
      orderInZone: 3
    },
    cattle_population: {
      iconPath: 'assets/factors/cattle_population.png',
      shortName: { en: 'Cow Population', zh: '牛隻數量' },
      zoneId: 'energy_forest',
      deckTab: 'Energy & Forest',
      borderColor: '#4da364',
      orderInZone: 4
    },
    co2: {
      iconPath: 'assets/factors/co2_concentration.png',
      shortName: { en: 'CO₂ Concentration', zh: '二氧化碳' },
      deckLabel: { en: 'CO₂ Conc.', zh: '二氧化碳' },
      zoneId: 'carbon_gases',
      deckTab: 'Gases',
      borderColor: '#339eb3',
      orderInZone: 0,
      inStage1: true,
      stage1Order: 2
    },
    methane: {
      iconPath: 'assets/factors/methane_concentration.png',
      shortName: { en: 'Methane Conc.', zh: '甲烷濃度' },
      zoneId: 'carbon_gases',
      deckTab: 'Gases',
      borderColor: '#339eb3',
      orderInZone: 1
    },
    ghg: {
      iconPath: 'assets/factors/greenhouse_gas_concentration.png',
      shortName: { en: 'Greenhouse Gas Conc.', zh: '溫室氣體' },
      deckLabel: { en: 'GHG Conc.', zh: '溫室氣體' },
      zoneId: 'carbon_gases',
      deckTab: 'Gases',
      borderColor: '#339eb3',
      orderInZone: 2,
      inStage1: true,
      stage1Order: 3
    },
    extreme_weather: {
      iconPath: 'assets/factors/extreme_weather_events.png',
      shortName: { en: 'Extreme Weather', zh: '極端天氣' },
      zoneId: 'climate_impacts',
      deckTab: 'Impacts',
      borderColor: '#e57f50',
      orderInZone: 0
    },
    global_temp: {
      iconPath: 'assets/factors/global_average_temperature.png',
      shortName: { en: 'Global Temp.', zh: '全球溫度' },
      zoneId: 'climate_impacts',
      deckTab: 'Impacts',
      borderColor: '#e57f50',
      orderInZone: 1,
      inStage1: true,
      stage1Order: 4
    },
    glacier_area: {
      iconPath: 'assets/factors/glacier_area.png',
      shortName: { en: 'Glacier Area', zh: '冰川面積' },
      zoneId: 'climate_impacts',
      deckTab: 'Impacts',
      borderColor: '#e57f50',
      orderInZone: 2
    },
    flood_frequency: {
      iconPath: 'assets/factors/flood_frequency.png',
      shortName: { en: 'Flood Frequency', zh: '洪水頻率' },
      zoneId: 'climate_impacts',
      deckTab: 'Impacts',
      borderColor: '#e57f50',
      orderInZone: 3
    }
  };

  /* === TEACHER EDITABLE SECTION END === */

  const exported = {
    TEACHER_PIN,
    SOUND_ASSETS,
    CATEGORY_META,
    UI_ASSETS,
    DECK_TABS,
    ZONES,
    ARROW_STYLES,
    FACTOR_ASSET_META,
    FACTORS,
    FACTOR_ICONS,
    CAUSAL_RULES,
    MISSIONS,
    SANDBOX_PRESETS,
    I18N
  };

  global.ClimateSim = global.ClimateSim || {};
  Object.assign(global.ClimateSim, exported);
  global.ClimateData = exported;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exported;
  }
})(typeof window !== 'undefined' ? window : globalThis);
