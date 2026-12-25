//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { QuantityUnit } from "@schmiedmayerlab/engagehf-models";
import { mockHealthSummaryData } from "../../tests/mocks/healthSummaryData.js";
import { MockPatientService } from "../patient/patientService.mock.js";
import { MockUserService } from "../user/userService.mock.js";
import { DefaultHealthSummaryService } from "./databaseHealthSummaryService.js";
import { type HealthSummaryService } from "./healthSummaryService.js";

describe("HealthSummaryService", () => {
  const healthSummaryService: HealthSummaryService =
    new DefaultHealthSummaryService(
      new MockPatientService(),
      new MockUserService(),
    );

  it("should fetch health summary data", async () => {
    const actualData = await healthSummaryService.getHealthSummaryData(
      "mockUser",
      new Date(2024, 2, 2, 12, 30),
      QuantityUnit.lbs,
    );
    console.log("actualData:", actualData.nextAppointment?.start.toString());
    const expectedData = await mockHealthSummaryData("mockUser");
    // TODO: Remove the next line to check whether medication optimizations also match the expected value.
    expectedData.recommendations = [];
    expect(actualData).toStrictEqual(expectedData);
  });
});
