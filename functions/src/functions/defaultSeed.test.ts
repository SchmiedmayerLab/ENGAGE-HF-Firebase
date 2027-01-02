//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import {
  CachingStrategy,
  DebugDataComponent,
  StaticDataComponent,
  UserDebugDataComponent,
  UserType,
  UserObservationCollection,
} from "@schmiedmayerlab/engagehf-models";
import { describeWithEmulators } from "../tests/functions/testEnvironment.js";
import { _defaultSeed } from "./defaultSeed.js";

describeWithEmulators("function: defaultSeed", (env) => {
  it("seeds the database successfully", async () => {
    await _defaultSeed(env.factory, {
      date: new Date(),
      only: Object.values(DebugDataComponent),
      staticData: {
        only: Object.values(StaticDataComponent),
        cachingStrategy: CachingStrategy.expectCache,
      },
      onlyUserCollections: Object.values(UserDebugDataComponent).filter(
        (value) => value !== UserDebugDataComponent.consent,
      ),
      userData: [],
    });

    const invitations = await env.collections.invitations.get();
    expect(invitations.docs.length).toBeGreaterThanOrEqual(8);

    const users = await env.collections.users.get();
    expect(users.docs.length).toBeGreaterThanOrEqual(8);

    const user = users.docs.find(
      (userDoc) => userDoc.data().type === UserType.patient,
    );
    expect(user).toBeDefined();

    if (user === undefined) fail("user is undefined");

    const userAppointments = await env.collections
      .userAppointments(user.id)
      .get();
    expect(userAppointments.docs.length).toBeGreaterThanOrEqual(1);

    const userMessages = await env.collections.userMessages(user.id).get();
    expect(userMessages.docs.length).toBeGreaterThanOrEqual(1);

    for (const observationType of Object.values(UserObservationCollection)) {
      const userObservations = await env.collections
        .userObservations(user.id, observationType)
        .get();
      expect(userObservations.docs.length).toBeGreaterThanOrEqual(1);
    }

    const userQuestionnaireResponses = await env.collections
      .userQuestionnaireResponses(user.id)
      .get();
    expect(userQuestionnaireResponses.docs.length).toBeGreaterThanOrEqual(1);

    const userSymptomScores = await env.collections
      .userSymptomScores(user.id)
      .get();
    expect(userSymptomScores.docs.map((doc) => doc.id).sort()).toEqual(
      userQuestionnaireResponses.docs.map((doc) => doc.id).sort(),
    );
  }, 30_000);
});
