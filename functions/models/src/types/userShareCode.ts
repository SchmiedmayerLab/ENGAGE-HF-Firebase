//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";
import { dateTimeConverter } from "../helpers/dateConverter.js";
import { SchemaConverter } from "../helpers/schemaConverter.js";
import { storedNumber } from "../helpers/storedNumber.js";

export const userShareCodeConverter = new SchemaConverter({
  schema: z.object({
    code: z.string(),
    tries: storedNumber,
    expiresAt: dateTimeConverter.schema,
  }),
  encode: (object) => ({
    code: object.code,
    tries: object.tries,
    expiresAt: dateTimeConverter.encode(object.expiresAt),
  }),
});

export type UserShareCode = z.output<typeof userShareCodeConverter.schema>;
