//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import {
  type createInvitationInputSchema,
  UserType,
} from "@schmiedmayerlab/engagehf-models";
import { type z } from "zod";
import { describeWithEmulators } from "../tests/functions/testEnvironment.js";
import { expectError } from "../tests/helpers.js";
import { createInvitation } from "./createInvitation.js";

describeWithEmulators("function: createInvitation", (env) => {
  it("should create an invitation for a clinician", async () => {
    const input: z.input<typeof createInvitationInputSchema> = {
      auth: {
        displayName: "Test User",
        email: "engagehf-test@stanford.edu",
      },
      user: {
        type: UserType.clinician,
        organization: "stanford",
        receivesAppointmentReminders: false,
        receivesInactivityReminders: true,
        receivesMedicationUpdates: true,
        receivesQuestionnaireReminders: false,
        receivesRecommendationUpdates: true,
        receivesVitalsReminders: false,
        receivesWeightAlerts: false,
      },
    };

    await env.call(createInvitation, input, {
      uid: "test",
      token: { type: UserType.owner, organization: "stanford" },
    });

    const invitations = await env.collections.invitations.get();
    expect(invitations.docs).toHaveLength(1);

    const invitation = invitations.docs[0].data();
    expect(invitation.code).toBe(input.auth?.email);
  });

  it("should create an invitation for a patient", async () => {
    const input: z.input<typeof createInvitationInputSchema> = {
      auth: {
        displayName: "Test User",
        email: "engagehf-test@stanford.edu",
      },
      user: {
        type: UserType.patient,
        organization: "stanford",
        receivesAppointmentReminders: false,
        receivesInactivityReminders: true,
        receivesMedicationUpdates: true,
        receivesQuestionnaireReminders: false,
        receivesRecommendationUpdates: true,
        receivesVitalsReminders: false,
        receivesWeightAlerts: false,
      },
    };

    await env.call(createInvitation, input, {
      uid: "test",
      token: { type: UserType.clinician, organization: "stanford" },
    });

    const invitations = await env.collections.invitations.get();
    expect(invitations.docs).toHaveLength(1);

    const invitation = invitations.docs[0].data();
    expect(invitation.code).toHaveLength(8);
    expect(invitation.code).toMatch(/^[A-Z0-9]{8}$/);
    expect(invitation.permanent).toBe(false);
  });

  it("should create a permanent invitation", async () => {
    const input: z.input<typeof createInvitationInputSchema> = {
      auth: {
        displayName: "Test User",
        email: "engagehf-test@stanford.edu",
      },
      permanent: true,
      user: {
        type: UserType.patient,
        organization: "stanford",
        receivesAppointmentReminders: false,
        receivesInactivityReminders: true,
        receivesMedicationUpdates: true,
        receivesQuestionnaireReminders: false,
        receivesRecommendationUpdates: true,
        receivesVitalsReminders: false,
        receivesWeightAlerts: false,
      },
    };

    await env.call(createInvitation, input, {
      uid: "test",
      token: { type: UserType.clinician, organization: "stanford" },
    });

    const invitations = await env.collections.invitations.get();
    expect(invitations.docs).toHaveLength(1);
    expect(invitations.docs[0].data().permanent).toBe(true);
  });

  it("should create a permanent invitation without auth", async () => {
    const input: z.input<typeof createInvitationInputSchema> = {
      permanent: true,
      user: {
        type: UserType.patient,
        organization: "stanford",
        receivesAppointmentReminders: false,
        receivesInactivityReminders: true,
        receivesMedicationUpdates: true,
        receivesQuestionnaireReminders: false,
        receivesRecommendationUpdates: true,
        receivesVitalsReminders: false,
        receivesWeightAlerts: false,
      },
    };

    await env.call(createInvitation, input, {
      uid: "test",
      token: { type: UserType.clinician, organization: "stanford" },
    });

    const invitations = await env.collections.invitations.get();
    expect(invitations.docs).toHaveLength(1);
    const invitation = invitations.docs[0].data();
    expect(invitation.permanent).toBe(true);
    expect(invitation.auth).toBeUndefined();
    expect(invitation.code).toMatch(/^[A-Z0-9]{8}$/);
  });

  it("should not allow clinician to create a clinician invitation", async () => {
    const input: z.input<typeof createInvitationInputSchema> = {
      auth: {
        displayName: "Test User",
        email: "engagehf-test@stanford.edu",
      },
      user: {
        type: UserType.clinician,
        organization: "stanford",
        receivesAppointmentReminders: false,
        receivesInactivityReminders: true,
        receivesMedicationUpdates: true,
        receivesQuestionnaireReminders: false,
        receivesRecommendationUpdates: true,
        receivesVitalsReminders: false,
        receivesWeightAlerts: false,
      },
    };

    await expectError(
      () =>
        env.call(createInvitation, input, {
          uid: "test",
          token: { type: UserType.clinician, organization: "stanford" },
        }),
      (error) => expect(error).toHaveProperty("code", "permission-denied"),
    );

    const invitations = await env.collections.invitations.get();
    expect(invitations.docs).toHaveLength(0);
  });

  it("should not allow clinician to create an owner invitation", async () => {
    const input: z.input<typeof createInvitationInputSchema> = {
      auth: {
        displayName: "Test User",
        email: "engagehf-test@stanford.edu",
      },
      user: {
        type: UserType.owner,
        organization: "stanford",
        receivesAppointmentReminders: false,
        receivesInactivityReminders: true,
        receivesMedicationUpdates: true,
        receivesQuestionnaireReminders: false,
        receivesRecommendationUpdates: true,
        receivesVitalsReminders: false,
        receivesWeightAlerts: false,
      },
    };

    await expectError(
      () =>
        env.call(createInvitation, input, {
          uid: "test",
          token: { type: UserType.clinician, organization: "stanford" },
        }),
      (error) => expect(error).toHaveProperty("code", "permission-denied"),
    );

    const invitations = await env.collections.invitations.get();
    expect(invitations.docs).toHaveLength(0);
  });

  it("should not create an invitation without authentication", () => {
    const input: z.input<typeof createInvitationInputSchema> = {
      auth: {
        displayName: "Test User",
      },
      user: {
        type: UserType.patient,
        organization: "stanford",
        receivesAppointmentReminders: true,
        receivesInactivityReminders: true,
        receivesMedicationUpdates: true,
        receivesQuestionnaireReminders: true,
        receivesRecommendationUpdates: true,
        receivesVitalsReminders: true,
        receivesWeightAlerts: true,
      },
    };

    return expectError(
      async () => env.call(createInvitation, input, { uid: "test" }),
      (error) => expect(error).toHaveProperty("code", "permission-denied"),
    );
  });
});
