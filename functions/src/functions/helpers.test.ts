//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { optionalishDefault } from "@schmiedmayerlab/engagehf-models";
import type express from "express";
import { https } from "firebase-functions";
import {
  type CallableRequest,
  type Request,
} from "firebase-functions/v2/https";
import { z } from "zod";
import { validatedOnCall, validatedOnRequest } from "./helpers.js";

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

describe("validatedOnRequest", () => {
  const schema = z.object({
    only: z.enum(["videos", "medications"]).array(),
    limit: optionalishDefault(z.number(), 10),
  });
  const call = async (
    body: unknown,
    handler: (data: z.output<typeof schema>) => void = () => undefined,
  ) => {
    const sent: { status: number; body?: unknown } = { status: 200 };
    const response = {
      status: (status: number) => {
        sent.status = status;
        return response;
      },
      send: (body: unknown) => {
        sent.body = body;
        return response;
      },
    };
    const func = validatedOnRequest("test", schema, (_, data, response) => {
      handler(data);
      response.send(data);
    });
    await func(
      { body, headers: {} } as unknown as Request,
      response as unknown as express.Response,
    );
    return sent;
  };

  it("passes parsed data to the handler", async () => {
    await expect(call({ only: ["videos"], limit: null })).resolves.toEqual({
      status: 200,
      body: { only: ["videos"], limit: 10 },
    });
  });

  it("responds with the validation issues and skips the handler", async () => {
    let handled = false;
    const sent = await call({ only: ["videos", "other"] }, () => {
      handled = true;
    });
    expect(handled).toBe(false);
    expect(sent).toMatchObject({
      status: 400,
      body: {
        code: "invalid-argument",
        message: "Invalid request data",
        details: [
          {
            code: "invalid_value",
            path: ["only", 1],
            values: ["videos", "medications"],
          },
        ],
      },
    });
  });
});
