/**
 * @file matchController.js
 */
export const getMatches = async (req, res) => {
  return res.status(200).json({ success: true, matches: [] });
};