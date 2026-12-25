//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { type SchemaConverter } from "@schmiedmayerlab/engagehf-models";
import {
  type DocumentData,
  type DocumentSnapshot,
  type FirestoreDataConverter,
} from "firebase-admin/firestore";
import { logger } from "firebase-functions";
import { type z } from "zod";

export class DatabaseConverter<
  Schema extends z.ZodType,
  Encoded,
> implements FirestoreDataConverter<z.output<Schema>> {
  // Properties

  private readonly converter: SchemaConverter<Schema, Encoded>;

  // Constructor

  constructor(converter: SchemaConverter<Schema, Encoded>) {
    this.converter = converter;
  }

  // Methods

  fromFirestore(snapshot: DocumentSnapshot): z.output<Schema> {
    const data = snapshot.data();
    try {
      return this.converter.schema.parse(data);
    } catch (error) {
      logger.error(
        `DatabaseDecoder: Failed to decode object ${JSON.stringify(data)} due to ${String(error)}.`,
      );
      throw error;
    }
  }

  toFirestore(modelObject: z.output<Schema>): DocumentData {
    try {
      return this.converter.encode(modelObject) as DocumentData;
    } catch (error) {
      logger.error(
        `DatabaseDecoder(${typeof modelObject}): Failed to encode object ${String(modelObject)} due to ${String(error)}.`,
      );
      throw error;
    }
  }
}
