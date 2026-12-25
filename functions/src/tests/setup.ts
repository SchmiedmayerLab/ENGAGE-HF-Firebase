//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2023 Stanford University
//
// SPDX-License-Identifier: MIT
//

import { stub, restore } from "sinon";
import { firebase } from "../services/factory/firebase.js";
import { MockFirebase } from "./mocks/firebase.js";

export function setupMockFirebase(): MockFirebase {
  const result = new MockFirebase();
  stub(firebase, "auth").get(() => () => result.auth);
  stub(firebase, "firestore").get(() => () => result.firestore);
  stub(firebase, "messaging").get(() => () => result.messaging);
  stub(firebase, "storage").get(() => () => result.storage);
  return result;
}

export function cleanupMocks() {
  restore();
}
