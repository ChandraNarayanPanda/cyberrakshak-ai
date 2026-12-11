// Record IDs are UUIDs. Checking the format first keeps bad input away from the database.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isId = (v) => typeof v === 'string' && UUID.test(v);

module.exports = { isId };
