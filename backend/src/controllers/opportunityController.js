/**
 * @file opportunityController.js
 * @description HTTP request handlers for opportunity ingestion, updates, and verified feed retrieval.
 */

import {
  createOpportunity,
  updateOpportunity,
  listVerifiedOpportunities,
  getVerifiedOpportunityById,
} from "../services/opportunityService.js";

export async function getOpportunitiesHandler(req, res, next) {
  try {
    const { category, includeExpired, q, remote, deadlineBefore, sort } = req.query;
    const opportunities = await listVerifiedOpportunities({
      category,
      includeExpired: includeExpired === "true",
      q,
      remote,
      deadlineBefore,
      sort,
    });

    res.status(200).json({
      success: true,
      count: opportunities.length,
      data: opportunities,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOpportunityByIdHandler(req, res, next) {
  try {
    const opportunity = await getVerifiedOpportunityById(req.params.id);
    if (!opportunity) {
      return res.status(404).json({
        success: false,
        error: "Opportunity not found.",
      });
    }

    res.status(200).json({
      success: true,
      data: opportunity,
    });
  } catch (err) {
    next(err);
  }
}

export async function createOpportunityHandler(req, res, next) {
  try {
    const created = await createOpportunity(req.body, req.user || {});
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateOpportunityHandler(req, res, next) {
  try {
    const updated = await updateOpportunity(req.params.id, req.body, req.user || {});
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}