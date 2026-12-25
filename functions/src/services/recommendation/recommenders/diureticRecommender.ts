//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import {
  MedicationClassReference,
  UserMedicationRecommendationType,
} from "@schmiedmayerlab/engagehf-models";
import {
  type RecommendationInput,
  type RecommendationOutput,
} from "../recommendationService.js";
import { Recommender } from "./recommender.js";

export class DiureticRecommender extends Recommender {
  // Methods

  compute(input: RecommendationInput): RecommendationOutput[] {
    const currentRequests = this.findCurrentRequests(input.requests, [
      MedicationClassReference.diuretics,
    ]);
    if (currentRequests.length === 0) return [];
    return this.createRecommendation(
      currentRequests,
      undefined,
      UserMedicationRecommendationType.personalTargetDoseReached,
    );
  }
}
