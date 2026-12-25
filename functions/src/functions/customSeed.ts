//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { customSeedingOptionsSchema } from "@schmiedmayerlab/engagehf-models";
import { Flags } from "../flags.js";
import { getServiceFactory } from "../services/factory/getServiceFactory.js";
import { privilegedServiceAccount, validatedOnRequest } from "./helpers.js";

export const customSeed = validatedOnRequest(
  "customSeed",
  customSeedingOptionsSchema,
  async (_, data, response) => {
    const factory = getServiceFactory();

    if (!Flags.isEmulator)
      throw factory.credential(undefined).permissionDeniedError();

    await factory.debugData().seedCustom(data);
    response.write("Success", "utf8");
    response.end();
  },
  {
    serviceAccount: privilegedServiceAccount,
  },
);
