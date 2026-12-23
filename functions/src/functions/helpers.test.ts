//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { optionalishDefault } from "@schmiedmayerlab/engagehf-models";
import { https } from "firebase-functions";
import { type CallableRequest } from "firebase-functions/v2/https";
import { z } from "zod";
import { validatedOnCall } from "./helpers.js";

describe("validatedOnCall", () => {
  const schema = z.object({
    userId: z.string(),
    limit: optionalishDefault(z.number(), 10),
  });
  const func = validatedOnCall("test", schema, async (request) => {
    await Promise.resolve();
    return { data: request.data, uid: request.auth?.uid };
  });
  const call = async (data: unknown) =>
    func.run({ data, auth: { uid: "user" } } as CallableRequest<
      z.input<typeof schema>
    >);

  it("passes parsed data and the request to the handler", async () => {
    await expect(call({ userId: "a", limit: null })).resolves.toEqual({
      data: { userId: "a", limit: 10 },
      uid: "user",
    });
  });

  it("reports the validation issues as error details", async () => {
    const error: unknown = await call({ limit: "1" }).catch(
      (error: unknown) => error,
    );
    expect(error).toBeInstanceOf(https.HttpsError);
    expect(error).toMatchObject({
      code: "invalid-argument",
      message: "Invalid request data",
      details: [
        { code: "invalid_type", path: ["userId"] },
        {
          code: "invalid_union",
          path: ["limit"],
          errors: [
            [{ code: "invalid_type", path: [] }],
            [{ code: "invalid_type", path: [] }],
          ],
        },
      ],
    });
  });
});
