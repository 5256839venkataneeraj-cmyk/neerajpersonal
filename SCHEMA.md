# Scholar OS — Shared Cloud Firestore Schema (`SCHEMA.md`)

Shared contract between:
- **Android App:** `neerajpersonalapp` (`com.aistudio.scholaros.kvrxmz`)
- **Website:** `neeraj-site/belt/` (built from `scholar-os/`)

Both clients **must** connect to the same Firebase project, sign in with **Firebase Authentication (Google Sign-In)**, and target the same **named Firestore database**:

```text
Database ID: ai-studio-android-scholaro-09cd2b66-dfc1-426f-af75-127b28da6275
```

> **Important:** Always pass the named database ID explicitly (`getFirestore(app, DATABASE_ID)` on Web; `FirebaseFirestore.getInstance(context.getString(R.string.firestore_database_id))` on Android). Do **not** use the `(default)` database.

---

## Security Model (`firestore.rules`)
- Default deny on all paths (`allow read, write: if false`).
- Every collection is strictly owner-only under `/users/{userId}/...` (`request.auth != null && request.auth.uid == userId`).
- Document IDs must match `^[a-zA-Z0-9_\-]+$` (length 1–128).
- Every document uses `hasAll` + `hasOnly` strict field allowlists, immutable `createdAt`, and server timestamps (`FieldValue.serverTimestamp()` / `serverTimestamp()`) where `ts <= request.time`.
- Password hashes, passcodes, and salts are **never** stored in Firestore.

---

## Collections

### 1. `/users/{userId}/tasks/{taskId}`
Daily tasks (40% of Balance Score).

| Field | Type | Rules / Notes |
| --- | --- | --- |
| `title` | `string` | 1..200 chars |
| `completed` | `boolean` | Website `done` ↔ Firestore `completed` |
| `createdAt` | `timestamp` | Immutable server timestamp |
| `updatedAt` | `timestamp` | Server timestamp |

Allowed `update` keys: `['title', 'completed', 'updatedAt']`.

---

### 2. `/users/{userId}/studyBlocks/{blockId}`
14 weekly Mon–Sun outside-class study blocks (`mon-1`, `mon-2`, `tue-1`, `wed-1`..`wed-3`, `thu-1`..`thu-2`, `fri-1`, `sat-1`..`sat-2`, `sun-1`..`sun-3`).

| Field | Type | Rules / Notes |
| --- | --- | --- |
| `dayIndex` | `int` | `0` (Mon) .. `6` (Sun) |
| `dayLabel` | `string` | 1..20 chars (`"Monday"`..`"Sunday"`) |
| `timeRange` | `string` | 1..30 chars (IST, e.g. `"19:00-20:00"`) |
| `subject` | `string` | 1..80 chars |
| `description` | `string` | 1..200 chars |
| `completed` | `boolean` | Website `study-ticks["Monday-0"]` ↔ `mon-1.completed` |
| `sortOrder` | `int` | `0..100` (1..14 for seeded blocks) |
| `createdAt` | `timestamp` | Immutable server timestamp |
| `updatedAt` | `timestamp` | Server timestamp |

Allowed `update` keys: `['completed', 'updatedAt']`.

---

### 3. `/users/{userId}/habits/{habitId}`
Daily habits (30% of Balance Score).

| Field | Type | Rules / Notes |
| --- | --- | --- |
| `name` | `string` | 1..120 chars (Website `title` ↔ `name`) |
| `streak` | `int` | `0..10000` |
| `completedDateKey` | `string` | `""` or IST date key `yyyy-MM-dd` (≤ 16 chars) |
| `createdAt` | `timestamp` | Immutable server timestamp |
| `updatedAt` | `timestamp` | Server timestamp |

Allowed `update` keys: `['name', 'streak', 'completedDateKey', 'updatedAt']`.

---

### 4. `/users/{userId}/classes/{classId}`
VIT weekly timetable classes (`vit_1`..`vit_24`) plus custom classes.

| Field | Type | Rules / Notes |
| --- | --- | --- |
| `courseCode` | `string` | 1..20 chars (e.g. `"BAMAT205"`) |
| `courseName` | `string` | 1..120 chars |
| `shortTitle` | `string` | 1..60 chars |
| `slot` | `string` | 1..30 chars (e.g. `"A1"`, `"L33+L34"`) |
| `room` | `string` | 1..30 chars (e.g. `"PRP112"`) |
| `dayIndex` | `int` | `0` (Mon) .. `6` (Sun) |
| `startTime` | `string` | 1..10 chars (`HH:mm` IST) |
| `endTime` | `string` | 1..10 chars (`HH:mm` IST) |
| `lab` | `boolean` | `true` for lab sessions |
| `attendedCount` | `int` | `0..5000` |
| `bunkedCount` | `int` | `0..5000` |
| `createdAt` | `timestamp` | Immutable server timestamp |
| `updatedAt` | `timestamp` | Server timestamp |

Allowed `update` keys: `['attendedCount', 'bunkedCount', 'updatedAt']`.

---

### 5. `/users/{userId}/deadlines/{deadlineId}`
Academic deadlines tracked by Deadline Radar and Bunk Advisor.

| Field | Type | Rules / Notes |
| --- | --- | --- |
| `title` | `string` | 1..160 chars |
| `courseCode` | `string` | 1..20 chars |
| `dueDateIso` | `string` | 1..30 chars (`yyyy-MM-dd` or ISO datetime IST) |
| `completed` | `boolean` | Whether completed |
| `createdAt` | `timestamp` | Immutable server timestamp |
| `updatedAt` | `timestamp` | Server timestamp |

Allowed `update` keys: `['title', 'courseCode', 'dueDateIso', 'completed', 'updatedAt']`.

---

### 6. `/users/{userId}/meta/settings`
Per-user metadata for daily Bunk Advisor call cap (20/day IST) and initial seed state.

| Field | Type | Rules / Notes |
| --- | --- | --- |
| `advisorDate` | `string` | IST date key `yyyy-MM-dd` (≤ 16 chars) |
| `advisorCount` | `int` | `0..20` |
| `seededV1` | `boolean` | `true` once 24 VIT classes & 14 study blocks are seeded |
| `createdAt` | `timestamp` | Immutable server timestamp |
| `updatedAt` | `timestamp` | Server timestamp |

Allowed `update` keys: `['advisorDate', 'advisorCount', 'seededV1', 'updatedAt']`.

---

## Timezone Convention
- `createdAt` and `updatedAt` are stored as Firestore UTC `Timestamp` via `serverTimestamp()`.
- All display clocks, day keys (`yyyy-MM-dd`), greetings, and timetable schedules use **IST (`Asia/Kolkata`)**.

## Auth & Offline Behavior
- Both clients authenticate via **Firebase Auth Google Sign-In** (same Google account → same `uid`).
- **Website:** Remains usable offline/signed-out using `localStorage`. On first sign-in, existing local data is uploaded safely without duplicates or deleting `localStorage`. Real-time `onSnapshot` listeners keep the UI synced live across devices.
- **Android:** Uses `FirestoreScholarRepository` with Firestore's built-in offline cache and real-time `.snapshots()` flows.
