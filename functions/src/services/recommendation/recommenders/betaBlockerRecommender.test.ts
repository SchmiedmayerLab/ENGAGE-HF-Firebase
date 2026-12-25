//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import {
  CachingStrategy,
  DrugReference,
  FHIRMedicationRequest,
  type MedicationClassReference,
  MedicationReference,
  SymptomScore,
  UserMedicationRecommendationType,
} from "@schmiedmayerlab/engagehf-models";
import { type HealthSummaryData } from "../../../models/healthSummaryData.js";
import { type MedicationRequestContext } from "../../../models/medicationRequestContext.js";
import { MockContraindicationService } from "../../../tests/mocks/contraindicationService.js";
import { mockHealthSummaryData } from "../../../tests/mocks/healthSummaryData.js";
import { cleanupMocks, setupMockFirebase } from "../../../tests/setup.js";
import { ContraindicationCategory } from "../../contraindication/contraindicationService.js";
import { getServiceFactory } from "../../factory/getServiceFactory.js";
import { type MedicationService } from "../../medication/medicationService.js";
import { BetaBlockerRecommender } from "./betaBlockerRecommender.js";
import { type Recommender } from "./recommender.js";

describe("BetaBlockerRecommender", () => {
  let medicationContraindication: (
    reference: MedicationReference,
  ) => ContraindicationCategory;
  let medicationClassContraindication: (
    reference: MedicationClassReference,
  ) => ContraindicationCategory;

  const recommender: Recommender = new BetaBlockerRecommender(
    new MockContraindicationService(
      (_, reference) => medicationContraindication(reference),
      (_, reference) => medicationClassContraindication(reference),
      (_, medicationReferences) => medicationReferences.at(0),
    ),
  );
  let healthSummaryData: HealthSummaryData;
  let medicationService: MedicationService;

  beforeAll(async () => {
    setupMockFirebase();
    const factory = getServiceFactory();
    const staticDataService = factory.staticData();
    await staticDataService.updateMedicationClasses(
      CachingStrategy.expectCache,
    );
    await staticDataService.updateMedications(CachingStrategy.expectCache);
    medicationService = factory.medication();
  });

  beforeEach(async () => {
    healthSummaryData = await mockHealthSummaryData("", new Date());
    medicationContraindication = (_) => ContraindicationCategory.none;
    medicationClassContraindication = (_) => ContraindicationCategory.none;
  });

  afterAll(() => {
    cleanupMocks();
  });

  describe("No treatment", () => {
    it("does not recommend starting a medication when allergy exists", () => {
      medicationContraindication = (_) =>
        ContraindicationCategory.allergyIntolerance;
      medicationClassContraindication = (_) =>
        ContraindicationCategory.allergyIntolerance;

      const result = recommender.compute({
        requests: [],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(0);
    });

    it("shows carvedilol if only clinician-listed contraindication exists", () => {
      medicationContraindication = (_) =>
        ContraindicationCategory.clinicianListed;
      medicationClassContraindication = (_) =>
        ContraindicationCategory.clinicianListed;

      const result = recommender.compute({
        requests: [],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [],
        recommendedMedication: MedicationReference.carvedilol,
        type: UserMedicationRecommendationType.noActionRequired,
      });
    });

    it("requests more patient observations when only 2 heart rate observations exist", () => {
      healthSummaryData.vitals.heartRate =
        healthSummaryData.vitals.heartRate.slice(0, 2);
      const result = recommender.compute({
        requests: [],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [],
        recommendedMedication: MedicationReference.carvedilol,
        type: UserMedicationRecommendationType.morePatientObservationsRequired,
      });
    });

    it("requests more patient observations when only 2 blood pressure observations exist", () => {
      healthSummaryData.vitals.systolicBloodPressure =
        healthSummaryData.vitals.systolicBloodPressure.slice(0, 2);
      const result = recommender.compute({
        requests: [],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [],
        recommendedMedication: MedicationReference.carvedilol,
        type: UserMedicationRecommendationType.morePatientObservationsRequired,
      });
    });

    it("shows carvedilol when the blood pressure observations are too bad", () => {
      healthSummaryData.vitals.systolicBloodPressure =
        healthSummaryData.vitals.systolicBloodPressure.map((observation) => ({
          ...observation,
          value: 99,
        }));
      const result = recommender.compute({
        requests: [],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [],
        recommendedMedication: MedicationReference.carvedilol,
        type: UserMedicationRecommendationType.noActionRequired,
      });
    });

    it("shows carvedilol when the heart rate observations are too bad", () => {
      healthSummaryData.vitals.heartRate =
        healthSummaryData.vitals.heartRate.map((observation) => ({
          ...observation,
          value: 59,
        }));
      const result = recommender.compute({
        requests: [],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [],
        recommendedMedication: MedicationReference.carvedilol,
        type: UserMedicationRecommendationType.noActionRequired,
      });
    });

    it("recommends starting carvedilol", () => {
      const result = recommender.compute({
        requests: [],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [],
        recommendedMedication: MedicationReference.carvedilol,
        type: UserMedicationRecommendationType.notStarted,
      });
    });
  });

  describe("Existing treatment: Bisoprolol", () => {
    let contextBelowTarget: MedicationRequestContext;
    beforeAll(async () => {
      const request = FHIRMedicationRequest.create({
        medicationReference: DrugReference.bisoprolol5,
        frequencyPerDay: 1,
        quantity: 1,
      });
      contextBelowTarget = await medicationService.getContext({
        id: "someMedicationRequest",
        path: "users/mockUser/medicationRequests/someMedicationRequest",
        lastUpdate: new Date(),
        content: request,
      });
    });

    it("states that it hit target dose", async () => {
      const request = FHIRMedicationRequest.create({
        medicationReference: DrugReference.bisoprolol5,
        frequencyPerDay: 1,
        quantity: 2,
      });
      const contextAtTarget = await medicationService.getContext({
        id: "someMedicationRequest",
        path: "users/mockUser/medicationRequests/someMedicationRequest",
        lastUpdate: new Date(),
        content: request,
      });
      const result = recommender.compute({
        requests: [contextAtTarget],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [contextAtTarget],
        recommendedMedication: undefined,
        type: UserMedicationRecommendationType.targetDoseReached,
      });
    });

    it("requests more blood pressure observations before recommending improvements to existing medication", () => {
      healthSummaryData.vitals.systolicBloodPressure =
        healthSummaryData.vitals.systolicBloodPressure.slice(0, 2);
      const result = recommender.compute({
        requests: [contextBelowTarget],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [contextBelowTarget],
        recommendedMedication: undefined,
        type: UserMedicationRecommendationType.morePatientObservationsRequired,
      });
    });

    it("requests more heart rate observations before recommending improvements to existing medication", () => {
      healthSummaryData.vitals.heartRate =
        healthSummaryData.vitals.heartRate.slice(0, 2);
      const result = recommender.compute({
        requests: [contextBelowTarget],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [contextBelowTarget],
        recommendedMedication: undefined,
        type: UserMedicationRecommendationType.morePatientObservationsRequired,
      });
    });

    it("points out a possible personal target reached when blood pressure observations before recommending improvements to existing medication", () => {
      healthSummaryData.vitals.systolicBloodPressure =
        healthSummaryData.vitals.systolicBloodPressure.slice(0, 2);
      const result = recommender.compute({
        requests: [contextBelowTarget],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [contextBelowTarget],
        recommendedMedication: undefined,
        type: UserMedicationRecommendationType.morePatientObservationsRequired,
      });
    });

    it("requests more heart rate observations before recommending improvements to existing medication", () => {
      healthSummaryData.vitals.heartRate =
        healthSummaryData.vitals.heartRate.slice(0, 2);
      const result = recommender.compute({
        requests: [contextBelowTarget],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [contextBelowTarget],
        recommendedMedication: undefined,
        type: UserMedicationRecommendationType.morePatientObservationsRequired,
      });
    });

    it("shows carvedilol when dizziness score is too bad", () => {
      const result = recommender.compute({
        requests: [contextBelowTarget],
        contraindications: [],
        latestDizzinessScore: 4,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [contextBelowTarget],
        recommendedMedication: undefined,
        type: UserMedicationRecommendationType.personalTargetDoseReached,
      });
    });

    it("recommends an increase if all signs guide in that direction", () => {
      healthSummaryData.symptomScores = healthSummaryData.symptomScores.map(
        (scores) =>
          new SymptomScore({
            // eslint-disable-next-line @typescript-eslint/no-misused-spread
            ...scores,
            dizzinessScore: 2,
          }),
      );
      const result = recommender.compute({
        requests: [contextBelowTarget],
        contraindications: [],
        latestDizzinessScore: undefined,
        vitals: healthSummaryData.vitals,
      });
      expect(result).toHaveLength(1);
      expect(result.at(0)).toStrictEqual({
        currentMedication: [contextBelowTarget],
        recommendedMedication: undefined,
        type: UserMedicationRecommendationType.improvementAvailable,
      });
    });
  });
});
