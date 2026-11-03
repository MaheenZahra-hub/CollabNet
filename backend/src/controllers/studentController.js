const { db } = require('../config/firebaseAdmin');

const getStudentProfile = async (req, res) => {
  try {
    const { id } = req.params;

    // Guard: logged-in user can only fetch their own profile document
    if (!req.user || req.user.uid !== id) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You are not authorized to view this profile document.',
      });
    }

    const docRef = db.collection('students').doc(id);
    const docSnapshot = await docRef.get();

    if (!docSnapshot.exists) {
      return res.status(404).json({
        success: false,
        error: 'Student profile not found in database.',
      });
    }

    return res.status(200).json({
      success: true,
      data: docSnapshot.data(),
    });
  } catch (error) {
    console.error('Error fetching student profile:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error while retrieving student data.',
    });
  }
};

module.exports = {
  getStudentProfile,
};