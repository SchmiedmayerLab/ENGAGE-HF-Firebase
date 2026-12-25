//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { UserType } from "@schmiedmayerlab/engagehf-models";
import { logger } from "firebase-functions";
import { describeWithEmulators } from "../tests/functions/testEnvironment.js";
import { shareHealthSummary } from "./shareHealthSummary.js";

describeWithEmulators("function: shareHealthSummary", (env) => {
  it("should create a new share code for patient", async () => {
    const patientId = await env.createUser({
      type: UserType.patient,
      organization: "stanford",
    });

    const shareCode = await env.call(
      shareHealthSummary,
      {},
      {
        uid: patientId,
        token: { type: UserType.patient, organization: "stanford" },
      },
    );

    logger.info("shareCode", shareCode);
    expect(shareCode).toBeDefined();
    expect(shareCode).toHaveProperty("code");
    expect(shareCode.code).toHaveLength(4);
    expect(shareCode).toHaveProperty("expiresAt");
  });

  it("should create a new share code for clinician", async () => {
    const clinicianId = await env.createUser({
      type: UserType.clinician,
      organization: "stanford",
    });
    const patientId = await env.createUser({
      type: UserType.patient,
      organization: "stanford",
    });

    const shareCode = await env.call(
      shareHealthSummary,
      {
        userId: patientId,
      },
      {
        uid: clinicianId,
        token: { type: UserType.clinician, organization: "stanford" },
      },
    );

    logger.info("shareCode", shareCode);
    expect(shareCode).toBeDefined();
    expect(shareCode).toHaveProperty("code");
    expect(shareCode.code).toHaveLength(4);
    expect(shareCode).toHaveProperty("expiresAt");
  });
});
