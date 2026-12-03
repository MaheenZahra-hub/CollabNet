/**
 * @file savedOpportunityController.js
 * @description Request handlers for /api/saved-opportunities.
 */

import {
  listStudentTrackedOpportunities,
  saveStudentOpportunity,
  updateStudentApplicationStatus,
  unsaveStudentOpportunity,
} from '../services/savedOpportunityService.js';

export async function getTrackedOpportunitiesHandler(req, res, next) {
  try {
    const studentUid = req.user?.uid;
    const statusFilter = req.query?.status;
    const items = await listStudentTrackedOpportunities(studentUid, statusFilter);

    res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (err) {
    next(err);
  }
}

export async function saveOpportunityHandler(req, res, next) {
  try {
    const studentUid = req.user?.uid;
    const { opportunityId, opportunitySnapshot } = req.body || {};

    const created = await saveStudentOpportunity(
      studentUid,
      opportunityId,
      opportunitySnapshot
    );

    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateApplicationStatusHandler(req, res, next) {
  try {
    const studentUid = req.user?.uid;
    const { opportunityId } = req.params;
    const { status, notes } = req.body || {};

    const updated = await updateStudentApplicationStatus(
      studentUid,
      opportunityId,
      status,
      notes
    );

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function unsaveOpportunityHandler(req, res, next) {
  try {
    const studentUid = req.user?.uid;
    const { opportunityId } = req.params;

    const result = await unsaveStudentOpportunity(studentUid, opportunityId);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}