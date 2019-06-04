export const getIdentityFromRequest = (req) => {
  const id = req.headers['x-user-id'];
  return id;
}