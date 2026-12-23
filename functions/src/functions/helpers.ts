//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import type express from "express";
import { logger, https } from "firebase-functions";
import {
  type CallableFunction,
  type CallableOptions,
  type CallableRequest,
  onCall,
  onRequest,
  type Request,
} from "firebase-functions/v2/https";
import { z } from "zod";

export const privilegedServiceAccount = `cloudfunctionsserviceaccount@${process.env.GCLOUD_PROJECT}.iam.gserviceaccount.com`;
export const defaultServiceAccount = `limited-cloudfunction-sa@${process.env.GCLOUD_PROJECT}.iam.gserviceaccount.com`;

export function validatedOnCall<Schema extends z.ZodType, Return, Stream>(
  name: string,
  schema: Schema,
  handler: (request: CallableRequest<z.output<Schema>>) => Promise<Return>,
  options: CallableOptions<z.input<Schema>> = {},
): CallableFunction<z.input<Schema>, Promise<Return>, Stream> {
  return onCall(
    {
      invoker: "public",
      serviceAccount: defaultServiceAccount,
      ...options,
    },
    async (request) => {
      try {
        logger.debug(
          `onCall(${name}) from user '${request.auth?.uid}' with '${JSON.stringify(request.data)}'`,
        );
        const data = schema.parse(request.data);
        return await handler({ ...request, data });
      } catch (error) {
        logger.debug(
          `onCall(${name}) from user '${request.auth?.uid}' failed with '${String(error)}'.`,
        );
        if (error instanceof z.ZodError) {
          throw new https.HttpsError(
            "invalid-argument",
            "Invalid request data",
            error.issues,
          );
        }
        throw error;
      }
    },
  );
}

export function validatedOnRequest<Schema extends z.ZodType>(
  name: string,
  schema: Schema,
  handler: (
    request: Request,
    data: z.output<Schema>,
    response: express.Response,
  ) => void | Promise<void>,
  options: https.HttpsOptions = {},
): https.HttpsFunction {
  return onRequest(
    {
      invoker: "public",
      serviceAccount: defaultServiceAccount,
      ...options,
    },
    async (request, response) => {
      try {
        logger.debug(`onRequest(${name}) with ${JSON.stringify(request.body)}`);
        const data = schema.parse(request.body);
        await handler(request, data, response);
        return;
      } catch (error) {
        logger.debug(`onRequest(${name}) failed with ${String(error)}.`);
        if (error instanceof z.ZodError) {
          response.status(400).send({
            code: "invalid-argument",
            message: "Invalid request data",
            details: error.issues,
          });
          return;
        }
        throw error;
      }
    },
  );
}
