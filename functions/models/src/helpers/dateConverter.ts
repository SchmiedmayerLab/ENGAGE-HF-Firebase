//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";
import { SchemaConverter } from "./schemaConverter.js";

// `continue` keeps the issue as it is when the schema is part of a union,
// such as in `optionalish`. Otherwise, zod reports a generic union issue.
const dateSchema = z.string().transform((string, context) => {
  try {
    const date = new Date(string);
    if (isNaN(date.getTime())) {
      context.addIssue({
        code: "custom",
        message: "Invalid date",
        continue: true,
      });
      return z.NEVER;
    }
    return date;
  } catch (error) {
    context.addIssue({
      code: "custom",
      message: String(error),
      continue: true,
    });
    return z.NEVER;
  }
});

export const dateConverter = new SchemaConverter({
  schema: dateSchema,
  encode: (object) => {
    const offset = object.getTimezoneOffset();
    const utcDate = new Date(object.getTime() - offset * 60 * 1000);
    return utcDate.toISOString().split("T")[0];
  },
});

export const dateTimeConverter = new SchemaConverter({
  schema: dateSchema,
  encode: (object) => object.toISOString(),
});
