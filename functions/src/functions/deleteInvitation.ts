//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import {
  deleteInvitationInputSchema,
  type DeleteInvitationOutput,
  UserType,
} from "@schmiedmayerlab/engagehf-models";
import { UserRole } from "../services/credential/credential.js";
import { getServiceFactory } from "../services/factory/getServiceFactory.js";
import { validatedOnCall } from "./helpers.js";

export const deleteInvitation = validatedOnCall(
  "deleteInvitation",
  deleteInvitationInputSchema,
  async (request): Promise<DeleteInvitationOutput> => {
    const factory = getServiceFactory();
    const credential = factory.credential(request.auth);
    const userService = factory.user();
    const invitation = await userService.getInvitationByCode(
      request.data.invitationCode,
    );
    if (invitation?.content.user.organization === undefined)
      throw credential.permissionDeniedError();

    credential.check(
      UserRole.admin,
      UserRole.owner(invitation.content.user.organization),
      invitation.content.user.type === UserType.patient ?
        UserRole.clinician(invitation.content.user.organization)
      : null,
    );

    await userService.deleteInvitation(invitation);
  },
);
