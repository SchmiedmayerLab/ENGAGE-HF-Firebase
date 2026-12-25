//
// This source file is part of the ENGAGE-HF Firebase open-source project
//
// SPDX-FileCopyrightText: 2026 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { getStorage } from "firebase-admin/storage";

/** The Firebase services of the default app. Unit tests replace them with mocks. */
export const firebase = {
  auth: () => getAuth(),
  firestore: () => getFirestore(),
  messaging: () => getMessaging(),
  storage: () => getStorage(),
};
