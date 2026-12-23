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
import { fhirElementConverter } from "./fhirElement.js";

export const fhirCodingConverter = new Lazy(
  () =>
    new SchemaConverter({
      schema: fhirElementConverter.value.schema.extend({
        system: optionalish(z.string()),
        version: optionalish(z.string()),
        code: optionalish(z.string()),
        display: optionalish(z.string()),
        userSelected: optionalish(z.boolean()),
      }),
      encode: (object) => ({
        ...fhirElementConverter.value.encode(object),
        system: object.system ?? null,
        version: object.version ?? null,
        code: object.code ?? null,
        display: object.display ?? null,
        userSelected: object.userSelected ?? null,
      }),
    }),
);

export type FHIRCoding = z.output<typeof fhirCodingConverter.value.schema>;
