//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";

/**
 * A number in a stored document. Computed values, such as an eGFR or a dose,
 * can be infinite, which `z.number()` rejects.
 */
export const storedNumber = z.number().or(z.literal([Infinity, -Infinity]));

/** An integer in a stored document, without the safe integer limit of `z.number().int()`. */
export const storedInteger = z
  .number()
  .refine((value) => Number.isInteger(value), "Expected an integer");
