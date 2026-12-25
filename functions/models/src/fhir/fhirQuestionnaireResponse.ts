//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { z } from "zod";
import { dateConverter, dateTimeConverter } from "../helpers/dateConverter.js";
import { Lazy } from "../helpers/lazy.js";
import { optionalish } from "../helpers/optionalish.js";
import { SchemaConverter } from "../helpers/schemaConverter.js";
import { storedInteger, storedNumber } from "../helpers/storedNumber.js";
import { fhirCodingConverter } from "./baseTypes/fhirCoding.js";
import {
  FHIRResource,
  fhirResourceConverter,
  type FHIRResourceInput,
} from "./baseTypes/fhirElement.js";
import { fhirQuantityConverter } from "./baseTypes/fhirQuantity.js";

const fhirQuestionnaireResponseItemBaseConverter = new SchemaConverter({
  schema: z.object({
    answer: optionalish(
      z
        .object({
          valueCoding: optionalish(
            z.lazy(() => fhirCodingConverter.value.schema),
          ),
          valueDate: optionalish(dateConverter.schema),
          valueDateTime: optionalish(dateTimeConverter.schema),
          valueString: optionalish(z.string()),
          valueBoolean: optionalish(z.boolean()),
          valueInteger: optionalish(storedInteger),
          valueDecimal: optionalish(storedNumber),
          valueQuantity: optionalish(
            z.lazy(() => fhirQuantityConverter.value.schema),
          ),
        })
        .array(),
    ),
    linkId: optionalish(z.string()),
  }),
  encode: (object) => ({
    answer:
      object.answer?.flatMap((value) => ({
        valueCoding:
          value.valueCoding ?
            fhirCodingConverter.value.encode(value.valueCoding)
          : null,
        valueDate:
          value.valueDate ? dateConverter.encode(value.valueDate) : null,
        valueDateTime:
          value.valueDateTime ?
            dateTimeConverter.encode(value.valueDateTime)
          : null,
        valueString: value.valueString ?? null,
        valueBoolean: value.valueBoolean ?? null,
        valueInteger: value.valueInteger ?? null,
        valueDecimal: value.valueDecimal ?? null,
        valueQuantity:
          value.valueQuantity ?
            fhirQuantityConverter.value.encode(value.valueQuantity)
          : null,
      })) ?? null,
    linkId: object.linkId ?? null,
  }),
});

export interface FHIRQuestionnaireResponseItemValue extends z.input<
  typeof fhirQuestionnaireResponseItemBaseConverter.value.schema
> {
  item?: Array<
    z.input<typeof fhirQuestionnaireResponseItemConverter.value.schema>
  > | null;
}

export const fhirQuestionnaireResponseItemConverter = (() => {
  const fhirQuestionnaireResponseItemSchema: z.ZodType<
    FHIRQuestionnaireResponseItem,
    FHIRQuestionnaireResponseItemValue
  > = fhirQuestionnaireResponseItemBaseConverter.value.schema.extend({
    item: optionalish(
      z.array(z.lazy(() => fhirQuestionnaireResponseItemSchema)),
    ),
  });

  const fhirQuestionnaireResponseItemEncode = (
    object: z.output<typeof fhirQuestionnaireResponseItemSchema>,
  ): z.input<typeof fhirQuestionnaireResponseItemSchema> => ({
    ...fhirQuestionnaireResponseItemBaseConverter.value.encode(object),
    item:
      object.item ?
        object.item.map(fhirQuestionnaireResponseItemConverter.value.encode)
      : null,
  });

  return new SchemaConverter({
    schema: fhirQuestionnaireResponseItemSchema,
    encode: fhirQuestionnaireResponseItemEncode,
  });
})();

export interface FHIRQuestionnaireResponseItem extends z.output<
  typeof fhirQuestionnaireResponseItemBaseConverter.value.schema
> {
  item?: FHIRQuestionnaireResponseItem[];
}

export const fhirQuestionnaireResponseConverter = new Lazy(
  () =>
    new SchemaConverter({
      schema: fhirResourceConverter.value.schema
        .extend({
          authored: optionalish(dateTimeConverter.schema),
          item: optionalish(
            z
              .lazy(() => fhirQuestionnaireResponseItemConverter.value.schema)
              .array(),
          ),
          questionnaire: z.string(),
        })
        .transform((values) => new FHIRQuestionnaireResponse(values)),
      encode: (object) => ({
        ...fhirResourceConverter.value.encode(object),
        authored:
          object.authored !== undefined ?
            dateTimeConverter.encode(object.authored)
          : null,
        item:
          object.item?.map(
            fhirQuestionnaireResponseItemConverter.value.encode,
          ) ?? null,
        questionnaire: object.questionnaire,
      }),
    }),
);

export class FHIRQuestionnaireResponse extends FHIRResource {
  // Stored Properties

  readonly resourceType: string = "QuestionnaireResponse";
  readonly authored?: Date;
  readonly item?: FHIRQuestionnaireResponseItem[];
  readonly questionnaire: string;

  // Constructor

  constructor(
    input: FHIRResourceInput & {
      authored?: Date;
      item?: FHIRQuestionnaireResponseItem[];
      questionnaire: string;
    },
  ) {
    super(input);
    this.authored = input.authored;
    this.item = input.item;
    this.questionnaire = input.questionnaire;
  }

  // Methods - Response items from path

  responseItem(linkIdPath: string[]): FHIRQuestionnaireResponseItem | null {
    const items = this.responseItems(linkIdPath);
    switch (items.length) {
      case 0:
        return null;
      case 1:
        return items[0];
      default:
        throw new Error(`Unexpected number of response items found.`);
    }
  }

  responseItems(linkIdPath: string[]): FHIRQuestionnaireResponseItem[] {
    const resultValue: FHIRQuestionnaireResponseItem[] = [];
    for (const child of this.item ?? []) {
      resultValue.push(...this.responseItemsRecursive(linkIdPath, child));
    }
    return resultValue;
  }

  private responseItemsRecursive(
    linkIdPath: string[],
    item: FHIRQuestionnaireResponseItem,
  ): FHIRQuestionnaireResponseItem[] {
    switch (linkIdPath.length) {
      case 0:
        break;
      case 1:
        if (item.linkId === linkIdPath[0]) {
          return [item];
        }
        break;
      default:
        if (item.linkId === linkIdPath[0]) {
          const childLinkIds = linkIdPath.slice(1);
          const resultValue: FHIRQuestionnaireResponseItem[] = [];
          for (const child of item.item ?? []) {
            resultValue.push(
              ...this.responseItemsRecursive(childLinkIds, child),
            );
          }
          return resultValue;
        }
        break;
    }
    return [];
  }

  // Methods - Response items from leaf link id

  leafResponseItem(linkId: string): FHIRQuestionnaireResponseItem | null {
    const items = this.leafResponseItems(linkId);
    switch (items.length) {
      case 0:
        return null;
      case 1:
        return items[0];
      default:
        throw new Error("Unexpected number of leaf response items found.");
    }
  }

  leafResponseItems(linkId: string): FHIRQuestionnaireResponseItem[] {
    const items: FHIRQuestionnaireResponseItem[] = [];
    for (const item of this.item ?? []) {
      items.push(...this.leafResponseItemsRecursive(linkId, item));
    }
    return items;
  }

  private leafResponseItemsRecursive(
    linkId: string,
    item: FHIRQuestionnaireResponseItem,
  ): FHIRQuestionnaireResponseItem[] {
    const children = item.item ?? [];
    if (children.length === 0 && item.linkId === linkId) {
      return [item];
    }
    const items: FHIRQuestionnaireResponseItem[] = [];
    for (const child of item.item ?? []) {
      items.push(...this.leafResponseItemsRecursive(linkId, child));
    }
    return items;
  }
}
