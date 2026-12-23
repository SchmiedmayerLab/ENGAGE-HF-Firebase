//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { historyChangeItemConverter } from "./historyService.js";

describe("historyChangeItemConverter", () => {
  it("accepts changes without data", () => {
    const { schema, encode } = historyChangeItemConverter;
    const change = { path: "users/1", date: "2026-01-02T03:04:05.000Z" };

    expect(schema.parse(change).data).toBeUndefined();
    expect(schema.parse({ ...change, data: null }).data).toBeNull();
    expect(encode(schema.parse(change))).toEqual({ ...change, data: null });
  });
});
