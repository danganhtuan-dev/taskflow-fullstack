const getIdString = (value) => {
  if (!value) return '';

  if (value._id) return value._id.toString();
  if (value.id) return value.id.toString();

  return value.toString();
};

const sameId = (a, b) => Boolean(getIdString(a) && getIdString(b) && getIdString(a) === getIdString(b));

const hasId = (list = [], id) => Array.isArray(list) && list.some((item) => sameId(item, id));

const toIdStrings = (list = []) => (Array.isArray(list) ? list : [])
  .filter(Boolean)
  .map((item) => getIdString(item))
  .filter(Boolean);

module.exports = { getIdString, sameId, hasId, toIdStrings };
