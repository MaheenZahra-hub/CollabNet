/**
 * @file roadmapController.js
 */
export const generateRoadmap = async (req, res) => {
  return res.status(200).json({ success: true, roadmap: [] });
};