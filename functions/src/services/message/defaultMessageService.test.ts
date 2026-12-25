//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import {
  LocalizedText,
  User,
  UserDevice,
  UserDevicePlatform,
  UserMessage,
  UserMessageType,
  UserType,
} from "@schmiedmayerlab/engagehf-models";
import { type BatchResponse } from "firebase-admin/messaging";
import { https, logger } from "firebase-functions";
import { stub } from "sinon";
import { cleanupMocks, setupMockFirebase } from "../../tests/setup.js";
import { CollectionsService } from "../database/collections.js";
import { firebase } from "../factory/firebase.js";
import { getServiceFactory } from "../factory/getServiceFactory.js";
import { type MessageService } from "./messageService.js";

describe("DefaultMessageService", () => {
  let mockFirebase: ReturnType<typeof setupMockFirebase>;
  let collectionsService: CollectionsService;
  let messageService: MessageService;

  beforeEach(() => {
    mockFirebase = setupMockFirebase();
    collectionsService = new CollectionsService(firebase.firestore());
    messageService = getServiceFactory().message();
  });

  afterEach(() => {
    cleanupMocks();
  });

  describe("dismissMessage", () => {
    it("should update the completionDate of messages", async () => {
      const message = new UserMessage({
        creationDate: new Date("2024-01-01"),
        dueDate: new Date("2024-01-01"),
        type: UserMessageType.medicationChange,
        title: LocalizedText.raw("Medication Change"),
        description: LocalizedText.raw("You have a new medication!"),
        action: "medications",
        isDismissible: true,
      });
      await collectionsService.userMessages("mockUser").doc("0").set(message);
      await messageService.dismissMessage("mockUser", "0", true);
      const updatedMessage = await collectionsService
        .userMessages("mockUser")
        .doc("0")
        .get();
      expect(updatedMessage.data()?.completionDate).toBeDefined();
    });

    it("should not update the completionDate of messages", async () => {
      const message = new UserMessage({
        creationDate: new Date("2024-01-01"),
        dueDate: new Date("2024-01-01"),
        type: UserMessageType.preAppointment,
        title: LocalizedText.raw("Upcoming appointment"),
        description: LocalizedText.raw("You have an upcoming appointment!"),
        action: "healthSummary",
        isDismissible: false,
      });
      await collectionsService.userMessages("mockUser").doc("0").set(message);
      try {
        await messageService.dismissMessage("mockUser", "0", true);
        fail("Message should not be dismissible.");
      } catch (error) {
        expect(error).toStrictEqual(
          new https.HttpsError(
            "invalid-argument",
            "Message is not dismissible.",
          ),
        );
      }
    });
  });

  describe("addMessage", () => {
    it("should log only the code and message of a failed notification and remove the device", async () => {
      const devices = collectionsService.userDevices("mockUser");
      await devices.doc("0").set(
        new UserDevice({
          notificationToken: "abc123",
          platform: UserDevicePlatform.iOS,
        }),
      );
      const error = Object.assign(new Error("The token is not registered."), {
        code: "messaging/registration-token-not-registered",
        httpResponse: { headers: "response-details" },
      });
      const response = {
        responses: [{ success: false, error }],
        successCount: 0,
        failureCount: 1,
      } as unknown as BatchResponse;
      stub(mockFirebase.messaging, "sendEach").resolves(response as never);
      const logError = stub(logger, "error");

      await messageService.addMessage(
        "mockUser",
        new UserMessage({
          creationDate: new Date("2024-01-01"),
          type: UserMessageType.welcome,
          title: LocalizedText.raw("Welcome"),
          description: LocalizedText.raw("Welcome to ENGAGE-HF!"),
          isDismissible: true,
        }),
        {
          notify: true,
          user: new User({
            type: UserType.patient,
            disabled: false,
            selfManaged: false,
            receivesAppointmentReminders: false,
            receivesInactivityReminders: false,
            receivesMedicationUpdates: false,
            receivesQuestionnaireReminders: false,
            receivesRecommendationUpdates: false,
            receivesVitalsReminders: false,
            receivesWeightAlerts: false,
            dateOfEnrollment: new Date("2024-01-01"),
            lastActiveDate: new Date("2024-01-01"),
            invitationCode: "TESTCODE",
            phoneNumbers: [],
          }),
        },
      );

      expect(logError.callCount).toBe(1);
      const logged = String(logError.firstCall.args[0]);
      expect(logged).toContain(
        "messaging/registration-token-not-registered The token is not registered.",
      );
      expect(logged).not.toContain("response-details");
      expect((await devices.doc("0").get()).exists).toBe(false);
    });
  });
});
