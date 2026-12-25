//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";
import { Lazy } from "../../helpers/lazy.js";
import { optionalish } from "../../helpers/optionalish.js";
import { SchemaConverter } from "../../helpers/schemaConverter.js";
import { storedNumber } from "../../helpers/storedNumber.js";

export const fhirQuantityConverter = new Lazy(
  () =>
    new SchemaConverter({
      schema: z.object({
        code: optionalish(z.string()),
        system: optionalish(z.string()),
        unit: optionalish(z.string()),
        value: optionalish(storedNumber),
      }),
      encode: (object) => ({
        code: object.code ?? null,
        system: object.system ?? null,
        unit: object.unit ?? null,
        value: object.value ?? null,
      }),
    }),
);

export type FHIRQuantity = z.output<typeof fhirQuantityConverter.value.schema>;
