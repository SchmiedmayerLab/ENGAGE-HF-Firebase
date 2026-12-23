//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { type UserRecord } from "firebase-admin/auth";

/* eslint-disable @typescript-eslint/require-await */

export class MockAuth {
  collections: Record<string, UserRecord | undefined> = {};

  async getUser(userId: string): Promise<UserRecord> {
    const result = this.collections[userId];
    if (result === undefined) {
      throw new Error("User not found");
    }
    return result;
  }

  async updateUser(userId: string, record: UserRecord): Promise<void> {
    this.collections[userId] = record;
  }

  async setCustomUserClaims(userId: string, claims: Record<string, unknown>) {
    const user = this.collections[userId];
    if (user === undefined) {
      throw new Error("User not found");
    }
    /* eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment */
    const updatedUser: UserRecord = {
      /* eslint-disable-next-line @typescript-eslint/no-misused-spread */
      ...user,
      customClaims: claims,
      toJSON: () => this,
    };
    this.collections[userId] = updatedUser;
  }
}
