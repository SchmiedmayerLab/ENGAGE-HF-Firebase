//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";
import { dateTimeConverter } from "./dateConverter.js";
import { optionalish, optionalishDefault } from "./optionalish.js";

describe("optionalish", () => {
  const schema = z.object({
    text: optionalish(z.string()),
    flag: optionalishDefault(z.boolean(), true),
  });

  it("accepts missing, undefined and null values", () => {
    expect(schema.parse({})).toStrictEqual({ flag: true });
    expect(schema.parse({ text: null, flag: null })).toStrictEqual({
      text: undefined,
      flag: true,
    });
    expect(schema.parse({ text: undefined, flag: undefined })).toStrictEqual({
      text: undefined,
      flag: true,
    });
  });

  it("keeps falsy values", () => {
    expect(schema.parse({ text: "", flag: false })).toStrictEqual({
      text: "",
      flag: false,
    });
  });

  it("rejects values of another type", () => {
    const result = schema.safeParse({ text: 1 });
    expect(result.error?.issues).toMatchObject([
      { code: "invalid_union", path: ["text"] },
    ]);
  });

  it("keeps the messages of the wrapped schema", () => {
    const result = z
      .object({ date: optionalish(dateTimeConverter.schema) })
      .safeParse({ date: "tomorrow" });
    expect(result.error?.issues).toMatchObject([
      { code: "custom", path: ["date"], message: "Invalid date" },
    ]);
  });
});
