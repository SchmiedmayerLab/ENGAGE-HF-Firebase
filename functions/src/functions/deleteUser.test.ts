//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import {
  FHIRAppointment,
  FHIRAppointmentStatus,
  UserType,
} from "@schmiedmayerlab/engagehf-models";
import { describeWithEmulators } from "../tests/functions/testEnvironment.js";
import { expectError } from "../tests/helpers.js";
import { deleteUser } from "./deleteUser.js";

describeWithEmulators("function: deleteUser", (env) => {
  it("should not allow deleting user without claims", async () => {
    const userId = await env.createUser({
      type: UserType.patient,
      organization: "stanford",
    });

    await expectError(
      () => env.call(deleteUser, { userId: userId }, { uid: "user" }),
      (error) =>
        expect(error).toHaveProperty(
          "message",
          "User does not have permission.",
        ),
    );

    const actualUser = await env.collections.users.doc(userId).get();
    expect(actualUser.exists).toBe(true);
  });

  it("should not allow deleting user with claims of other organization", async () => {
    const userId = await env.createUser({
      type: UserType.patient,
      organization: "stanford",
    });

    const callerId = await env.createUser({
      type: UserType.owner,
      organization: "other",
    });

    await expectError(
      () =>
        env.call(
          deleteUser,
          { userId: userId },
          {
            uid: callerId,
            token: { type: UserType.owner, organization: "other" },
          },
        ),
      (error) =>
        expect(error).toHaveProperty(
          "message",
          "User does not have permission.",
        ),
    );

    const actualUser = await env.collections.users.doc(userId).get();
    expect(actualUser.exists).toBe(true);
  });

  it("should not allow deleting user without Firestore user doc", async () => {
    const authUser = await env.auth.createUser({});

    const callerId = await env.createUser({
      type: UserType.owner,
      organization: "stanford",
    });

    await expectError(
      () =>
        env.call(
          deleteUser,
          { userId: authUser.uid },
          {
            uid: callerId,
            token: { type: UserType.owner, organization: "stanford" },
          },
        ),
      (error) =>
        expect(error).toHaveProperty(
          "message",
          "User does not have permission.",
        ),
    );
  });

  it("should not allow clinician to delete a non-patient user", async () => {
    const userId = await env.createUser({
      type: UserType.clinician,
      organization: "stanford",
    });

    const callerId = await env.createUser({
      type: UserType.clinician,
      organization: "stanford",
    });

    await expectError(
      () =>
        env.call(
          deleteUser,
          { userId: userId },
          {
            uid: callerId,
            token: { type: UserType.clinician, organization: "stanford" },
          },
        ),
      (error) =>
        expect(error).toHaveProperty(
          "message",
          "User does not have permission.",
        ),
    );

    const actualUser = await env.collections.users.doc(userId).get();
    expect(actualUser.exists).toBe(true);
  });

  it("should delete a user", async () => {
    const userId = await env.createUser({
      type: UserType.patient,
      organization: "stanford",
    });

    const appointment = new FHIRAppointment({
      status: FHIRAppointmentStatus.booked,
      created: new Date("2020-01-01"),
      start: new Date("2020-01-01"),
      end: new Date("2020-01-01"),
    });
    const appointmentRef = env.collections.userAppointments(userId).doc();
    await appointmentRef.set(appointment);

    await env.call(
      deleteUser,
      { userId: userId },
      { uid: "user", token: { type: UserType.admin } },
    );

    const actualUser = await env.collections.users.doc(userId).get();
    expect(actualUser.exists).toBe(false);

    const actualAppointment = await appointmentRef.get();
    expect(actualAppointment.exists).toBe(false);
  });
});
