import { randomUUID, createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { CanvasError } from "@github/copilot-sdk/extension";
import {
  canvasId,
  createInitialState,
  validateState,
} from "./practice.mjs";

function getStorageDirectory() {
  const copilotHome =
    process.env.COPILOT_HOME || path.join(os.homedir(), ".copilot");
  return path.join(copilotHome, "extension-data", canvasId);
}

function getFilePath(identity) {
  const identityHash = createHash("sha256").update(identity).digest("hex");
  return path.join(getStorageDirectory(), `${identityHash}.json`);
}

function storageError(message, cause) {
  const error = new CanvasError("STORAGE_ERROR", message);
  if (cause) error.cause = cause;
  return error;
}

async function writeAtomically(filePath, state) {
  const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, {
      encoding: "utf8",
      flag: "wx",
      mode: 0o600,
    });
    await rename(temporaryPath, filePath);
  } catch (error) {
    let cause = error;
    try {
      await rm(temporaryPath, { force: true });
    } catch (cleanupError) {
      cause = new AggregateError(
        [error, cleanupError],
        "Saving progress failed, and its temporary file could not be removed.",
      );
    }
    throw storageError("Could not save private practice progress.", cause);
  }
}

export async function loadState(identity) {
  if (typeof identity !== "string" || identity.length === 0) {
    throw new CanvasError("INVALID_IDENTITY", "A workspace identity is required.");
  }

  const directory = getStorageDirectory();
  const filePath = getFilePath(identity);
  try {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    let serialized;
    try {
      serialized = await readFile(filePath, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      const initialState = createInitialState(identity);
      await writeAtomically(filePath, initialState);
      return initialState;
    }

    let state;
    try {
      state = JSON.parse(serialized);
    } catch (error) {
      throw storageError("Saved practice progress is corrupt and was not changed.", error);
    }

    if (!validateState(state, identity)) {
      throw new CanvasError(
        "INVALID_STORED_DATA",
        "Saved practice progress has an unsupported format or invalid data and was not changed.",
      );
    }
    return state;
  } catch (error) {
    if (error instanceof CanvasError) throw error;
    throw storageError("Could not load private practice progress.", error);
  }
}

export async function saveState(identity, state) {
  if (!validateState(state, identity)) {
    throw new CanvasError(
      "INVALID_STATE",
      "Practice progress is invalid and was not saved.",
    );
  }

  const directory = getStorageDirectory();
  const filePath = getFilePath(identity);
  try {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    await writeAtomically(filePath, state);
  } catch (error) {
    if (error instanceof CanvasError) throw error;
    throw storageError("Could not save private practice progress.", error);
  }
}
