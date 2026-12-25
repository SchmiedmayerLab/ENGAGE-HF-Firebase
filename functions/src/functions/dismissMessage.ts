//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import {
  dismissMessageInputSchema,
  type DismissMessageOutput,
} from "@schmiedmayerlab/engagehf-models";
import { UserRole } from "../services/credential/credential.js";
import { getServiceFactory } from "../services/factory/getServiceFactory.js";
import { validatedOnCall } from "./helpers.js";

export const dismissMessage = validatedOnCall(
  "dismissMessage",
  dismissMessageInputSchema,
  async (request): Promise<DismissMessageOutput> => {
    const factory = getServiceFactory();
    const credential = factory.credential(request.auth);
    const userId = request.data.userId ?? credential.userId;
    credential.check(UserRole.admin, UserRole.user(userId));

    await factory
      .message()
      .dismissMessage(
        userId,
        request.data.messageId,
        request.data.didPerformAction,
      );
  },
);
