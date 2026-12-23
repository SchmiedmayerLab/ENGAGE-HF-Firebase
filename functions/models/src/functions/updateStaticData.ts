//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";
import { optionalishDefault } from "../helpers/optionalish.js";

export enum CachingStrategy {
  expectCache = "expectCache",
  ignoreCache = "ignoreCache",
  updateCache = "updateCache",
  updateCacheIfNeeded = "updateCacheIfNeeded",
}

export enum StaticDataComponent {
  medicationClasses = "medicationClasses",
  medications = "medications",
  organizations = "organizations",
  questionnaires = "questionnaires",
  videoSections = "videoSections",
}

export const updateStaticDataInputSchema = z.object({
  only: optionalishDefault(
    z.array(z.enum(StaticDataComponent)),
    Object.values(StaticDataComponent),
  ),
  cachingStrategy: optionalishDefault(
    z.enum(CachingStrategy),
    CachingStrategy.updateCacheIfNeeded,
  ),
});
export type UpdateStaticDataInput = z.input<typeof updateStaticDataInputSchema>;
export type UpdateStaticDataOutput = Record<string, never>;
