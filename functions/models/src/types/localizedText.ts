//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";
import { SchemaConverter } from "../helpers/schemaConverter.js";

export const localizedTextConverter = new SchemaConverter({
  schema: z
    .string()
    .or(z.record(z.string(), z.string()))
    .transform((content) => LocalizedText.raw(content)),
  encode: (object) => object.content,
});

export type LocalizedTextParams<S extends string, Acc extends unknown[] = []> =
  S extends `${string}@${infer N}${infer Rest}` ?
    N extends `${number}` ?
      LocalizedTextParams<Rest, [...Acc, string | LocalizedText]>
    : LocalizedTextParams<Rest, Acc>
  : Acc;

export class LocalizedText {
  // Properties

  readonly content: string | Record<string, string>;

  // Constructor

  private constructor(input: string | Record<string, string>) {
    this.content = input;
  }

  static raw(input: string | Record<string, string>): LocalizedText {
    return new LocalizedText(input);
  }

  static create<L extends Record<string, string>>(
    input: L,
    ...params: LocalizedTextParams<L["en"]>
  ): LocalizedText {
    const copy: Record<string, string> = {};

    for (const language of Object.keys(input)) {
      copy[language] = params.reduce(
        (previousValue, currentValue, index) =>
          previousValue.replace(
            `@${index}`,
            /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
            (currentValue as any) instanceof LocalizedText ?
              (currentValue as LocalizedText).localize(language)
            : currentValue,
          ),
        input[language],
      );
    }

    return new LocalizedText(copy);
  }

  // Methods

  localize(...languages: string[]): string {
    if (typeof this.content === "string") return this.content;

    for (const language of [...languages, "en-US"]) {
      const exactMatch = this.content[language];
      if (exactMatch) return exactMatch;

      const languagePrefix = language.split(/[-_]/).at(0);
      if (languagePrefix) {
        const prefixMatch = this.content[languagePrefix];
        if (prefixMatch) return prefixMatch;
      }
    }

    return Object.values(this.content).at(0) ?? "";
  }
}
