/** Runs a find + count and returns { items, pagination }. */
const paginate = async (Model, filter, { page, limit }, build = (q) => q) => {
  const [items, total] = await Promise.all([
    build(Model.find(filter)).skip((page - 1) * limit).limit(limit).lean(),
    Model.countDocuments(filter),
  ]);
  return { items, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } };
};
module.exports = { paginate };
