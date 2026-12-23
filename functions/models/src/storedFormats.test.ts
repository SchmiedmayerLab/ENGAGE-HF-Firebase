//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import {
  defaultSeedInputSchema,
  exportHealthSummaryInputSchema,
  fhirExtensionConverter,
  FHIRMedicationRequest,
  FHIRObservation,
  fhirObservationConverter,
  fhirQuantityConverter,
  fhirQuestionnaireResponseConverter,
  LocalizedText,
  localizedTextConverter,
  QuantityUnit,
  User,
  userConverter,
  userMedicationRecommendationDoseScheduleConverter,
  UserType,
} from "./index.js";

const date = "2026-01-02T03:04:05.000Z";

describe("stored formats", () => {
  it("applies the defaults of a user document", () => {
    const user = userConverter.value.schema.parse({
      type: "patient",
      organization: null,
      receivesWeightAlerts: false,
      dateOfBirth: "1970-01-02",
      dateOfEnrollment: date,
      invitationCode: "ABCDEFGH",
      lastActiveDate: date,
      unknownKey: 1,
    });

    expect(user).toBeInstanceOf(User);
    expect(user.type).toBe(UserType.patient);
    expect(user.disabled).toBe(false);
    expect(user.receivesWeightAlerts).toBe(false);
    expect(user.receivesVitalsReminders).toBe(true);
    expect(user.phoneNumbers).toEqual([]);

    const encoded = userConverter.value.encode(user);
    expect(encoded).toMatchObject({
      organization: null,
      disabled: false,
      dateOfEnrollment: date,
      lastActiveDate: date,
    });
    expect(encoded).not.toHaveProperty("unknownKey");
    expect(userConverter.value.schema.parse(encoded)).toEqual(user);
  });

  it("decodes localized texts from strings and records", () => {
    const { schema } = localizedTextConverter;
    expect(schema.parse("Text")).toEqual(LocalizedText.raw("Text"));
    expect(schema.parse({ en: "Text", es: "Texto" })).toEqual(
      LocalizedText.raw({ en: "Text", es: "Texto" }),
    );
    expect(schema.safeParse({ en: 1 }).success).toBe(false);
  });

  it("decodes recursive questionnaire responses", () => {
    const stored = {
      id: null,
      extension: null,
      meta: null,
      resourceType: "QuestionnaireResponse",
      questionnaire: "questionnaire",
      authored: date,
      item: [
        {
          linkId: "1",
          answer: null,
          item: [
            {
              linkId: "1.1",
              item: null,
              answer: [
                {
                  valueCoding: null,
                  valueDate: "2026-01-02",
                  valueDateTime: null,
                  valueString: null,
                  valueBoolean: false,
                  valueInteger: 0,
                  valueDecimal: 1.5,
                  valueQuantity: null,
                },
              ],
            },
          ],
        },
      ],
    };
    const { schema, encode } = fhirQuestionnaireResponseConverter.value;
    const response = schema.parse(stored);
    expect(response.leafResponseItem("1.1")?.answer?.at(0)).toMatchObject({
      valueBoolean: false,
      valueInteger: 0,
      valueDecimal: 1.5,
    });
    expect(schema.parse(encode(response))).toEqual(response);
  });

  it("decodes extensions with nested medication requests", () => {
    const { schema, encode } = fhirExtensionConverter.value;
    const stored = (reference: unknown) => ({
      url: "outer",
      valueCodeableConcept: { text: "Concept", coding: null },
      valueMedicationRequest: {
        resourceType: "MedicationRequest",
        medicationReference: { reference },
        extension: [{ url: "inner", valueString: "Text" }],
      },
    });

    const extension = schema.parse(stored("medications/1"));
    expect(extension.valueCodeableConcept?.text).toBe("Concept");
    const request = extension.valueMedicationRequest;
    expect(request).toBeInstanceOf(FHIRMedicationRequest);
    expect(request?.medicationReference?.reference).toBe("medications/1");
    expect(request?.extension?.at(0)?.valueString).toBe("Text");
    expect(schema.parse(encode(extension))).toEqual(extension);

    expect(schema.safeParse(stored(1)).error?.issues).toMatchObject([
      { code: "invalid_union", path: ["valueMedicationRequest"] },
    ]);
  });

  it("decodes infinite numbers", () => {
    const schedule = { frequency: Infinity, quantity: [-Infinity] };
    expect(
      userMedicationRecommendationDoseScheduleConverter.value.schema.parse(
        schedule,
      ),
    ).toEqual(schedule);

    const { schema } = fhirQuantityConverter.value;
    expect(schema.parse({ value: Infinity }).value).toBe(Infinity);
    expect(schema.parse({ value: -Infinity }).value).toBe(-Infinity);
    expect(schema.safeParse({ value: NaN }).success).toBe(false);
  });

  it("decodes integers of any size and rejects fractions", () => {
    const { schema } = fhirQuestionnaireResponseConverter.value;
    const response = (valueInteger: number) => ({
      resourceType: "QuestionnaireResponse",
      questionnaire: "questionnaire",
      item: [{ linkId: "1", answer: [{ valueInteger }] }],
    });
    expect(
      schema.parse(response(1e20)).leafResponseItem("1")?.answer?.at(0),
    ).toMatchObject({ valueInteger: 1e20 });
    expect(schema.safeParse(response(1.5)).success).toBe(false);
  });

  it("ignores extra keys and restores the class of an observation", () => {
    const observation = fhirObservationConverter.value.schema.parse({
      resourceType: "Observation",
      status: "final",
      code: { coding: [{ system: "system", code: "code" }] },
      effectiveDateTime: date,
      valueQuantity: { unit: "kg", value: 70 },
      issued: date,
    });
    expect(observation).toBeInstanceOf(FHIRObservation);
    expect(observation.effectiveDateTime).toEqual(new Date(date));
    expect(observation).not.toHaveProperty("issued");
  });
});

describe("function inputs", () => {
  it("parses the default seeding date", () => {
    expect(defaultSeedInputSchema.parse({}).date).toBeInstanceOf(Date);
    expect(defaultSeedInputSchema.parse({ date }).date).toEqual(new Date(date));
    expect(defaultSeedInputSchema.safeParse({ date: null }).success).toBe(
      false,
    );
  });

  it("explains which weight units are valid", () => {
    const { data } = exportHealthSummaryInputSchema.safeParse({ userId: "id" });
    expect(data?.weightUnit).toBe(QuantityUnit.lbs);

    const { error } = exportHealthSummaryInputSchema.safeParse({
      userId: "id",
      weightUnit: "stone",
    });
    expect(error?.issues).toMatchObject([
      {
        code: "custom",
        path: ["weightUnit"],
        message: expect.stringContaining("Must be one of") as string,
      },
    ]);
  });
});
