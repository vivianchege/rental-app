function normalizeText(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function containsPhrase(text, phrase) {
  const normalizedText = normalizeText(text);
  const normalizedPhrase = normalizeText(phrase);
  return Boolean(normalizedPhrase && ` ${normalizedText} `.includes(` ${normalizedPhrase} `));
}

function houseNumber(name) {
  return normalizeText(name).match(/\b(?:house|unit|room)\s+(?:number|no)\s+([a-z]?\d+[a-z]?)\b|\b(?:house|unit|room)\s+([a-z]?\d+[a-z]?)\b/)?.slice(1).find(Boolean) || '';
}

function mentionsHouse(text, house) {
  if (!house?.name) return false;
  if (containsPhrase(text, house.name)) return true;
  const number = houseNumber(house.name);
  if (!number) return false;
  const normalized = ` ${normalizeText(text)} `;
  return [`house ${number}`, `unit ${number}`, `room ${number}`]
    .some(alias => normalized.includes(` ${alias} `));
}

/** Make only local, record-backed navigation actions; never trust model-generated URLs or IDs. */
export function resolveAssistantActions(question, answer, tenants = [], houses = []) {
  const text = `${question || ''} ${answer || ''}`;
  const actions = [];
  const tenantActions = new Set();

  tenants.forEach(tenant => {
    if (!tenant?.id) return;
    const house = houses.find(item => item.id === tenant.houseId);
    if (!containsPhrase(text, tenant.name) && !mentionsHouse(text, house)) return;
    if (tenantActions.has(tenant.id)) return;
    tenantActions.add(tenant.id);
    actions.push({
      type: 'tenant-bills',
      tenantId: tenant.id,
      label: `Open ${tenant.name || 'tenant'}’s bill history${house?.name ? ` · ${house.name}` : ''}`,
    });
  });

  const normalized = normalizeText(text);
  const addSectionAction = (type, label) => {
    if (!actions.some(action => action.type === type)) actions.push({ type, label });
  };

  if (/\b(septic|sewage|cesspit|cesspool)\b/.test(normalized)) {
    addSectionAction('septic', 'Open septic service records');
  }
  if (/\b(garbage|trash|rubbish|waste collection)\b/.test(normalized)) {
    addSectionAction('garbage', 'Open garbage collection records');
  }
  if (/\b(repair|repairs|maintenance|complaint)\b/.test(normalized)) {
    addSectionAction('repairs', 'Open repairs and operations');
  }
  if (/\b(water vault|water provider|utility bill|utilities)\b/.test(normalized)) {
    addSectionAction('utilities', 'Open water and utility records');
  }
  if (actions.length === 0 && /\b(bill|billing|payment|arrears|balance)\b/.test(normalized)) {
    addSectionAction('billing', 'Open Rent & Payments');
  }

  return actions.slice(0, 6);
}
