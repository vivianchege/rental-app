function compareNatural(left, right) {
  return String(left || '').localeCompare(String(right || ''), undefined, { numeric: true, sensitivity: 'base' });
}

/** Keep tenant lists in numeric house order, regardless of the input record order. */
export function sortRecordsByHouseNumber(records = [], houses = [], nameField = 'name') {
  const houseNameById = new Map(houses.map(house => [house.id, house.name || '']));
  return [...records].sort((left, right) => (
    compareNatural(houseNameById.get(left.houseId) || left.houseId, houseNameById.get(right.houseId) || right.houseId) ||
    compareNatural(left[nameField], right[nameField])
  ));
}
