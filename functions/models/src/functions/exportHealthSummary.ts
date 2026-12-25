//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";
import { QuantityUnit } from "../codes/quantityUnit.js";
import { optionalish, optionalishDefault } from "../helpers/optionalish.js";

export const exportHealthSummaryInputSchema = z.object({
  userId: z.string(),
  languages: optionalish(z.array(z.string())),
  weightUnit: optionalishDefault(
    z.string().transform((value, context) => {
      const availableWeightUnits = [QuantityUnit.lbs, QuantityUnit.kg];
      const unit = availableWeightUnits.find((u) => u.code === value);
      if (unit === undefined) {
        const availableUnitsString = availableWeightUnits
          .map((u) => `'${u.code}'`)
          .join(", ");
        context.addIssue({
          code: "custom",
          message: `Invalid weight unit. Must be one of the following: ${availableUnitsString}.`,
          // Keeps this message instead of a generic union issue.
          continue: true,
        });
        return z.NEVER;
      }
      return unit;
    }),
    QuantityUnit.lbs,
  ),
  shareCode: optionalish(z.string()),
  shareCodeId: optionalish(z.string()),
});

export type ExportHealthSummaryInput = z.input<
  typeof exportHealthSummaryInputSchema
>;
export interface ExportHealthSummaryOutput {
  content: string;
}
