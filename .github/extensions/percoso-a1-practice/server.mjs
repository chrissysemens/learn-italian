import { createServer } from "node:http";
import { CanvasError } from "@github/copilot-sdk/extension";
import {
  createInitialState,
  getProgress,
  questions,
  recordAnswer,
} from "./practice.mjs";
import { renderPage } from "./page.mjs";
import { loadState, saveState } from "./storage.mjs";

const maxBodyBytes = 4096;

function snapshot(state) {
  return {
    questions,
    progress: {
      ...getProgress(state),
      answers: state.answers.map(({ questionId, choiceId, correct }) => ({
        questionId,
        choiceId,
        correct,
      })),
    },
  };
}

function validateAnswerInput(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).length !== 2 ||
    typeof input.questionId !== "string" ||
    typeof input.choiceId !== "string"
  ) {
    throw new CanvasError(
      "INVALID_INPUT",
      "Provide a question ID and a choice ID.",
    );
  }
}

function validateResetInput(input) {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).length !== 0
  ) {
    throw new CanvasError("INVALID_INPUT", "Reset does not accept input fields.");
  }
}

export async function getPracticeState(identity) {
  return snapshot(await loadState(identity));
}

export async function answerPracticeQuestion(identity, input) {
  validateAnswerInput(input);
  const state = await loadState(identity);
  const updatedState = recordAnswer(state, input.questionId, input.choiceId);
  if (!updatedState) {
    throw new CanvasError(
      "INVALID_INPUT",
      "That question or answer choice does not exist in this lesson.",
    );
  }
  await saveState(identity, updatedState);
  return snapshot(updatedState);
}

export async function resetPractice(identity) {
  await loadState(identity);
  const initialState = createInitialState(identity);
  await saveState(identity, initialState);
  return snapshot(initialState);
}

async function readJsonBody(request) {
  if (!request.headers["content-type"]?.toLowerCase().startsWith("application/json")) {
    throw new CanvasError("INVALID_INPUT", "Requests must use application/json.");
  }

  let body = "";
  let size = 0;
  for await (const chunk of request) {
    size += Buffer.byteLength(chunk);
    if (size > maxBodyBytes) {
      throw new CanvasError("INVALID_INPUT", "The request body is too large.");
    }
    body += chunk;
  }

  if (!body) {
    throw new CanvasError("INVALID_INPUT", "A JSON request body is required.");
  }
  try {
    return JSON.parse(body);
  } catch {
    throw new CanvasError("INVALID_INPUT", "The request body must contain valid JSON.");
  }
}

function sendJson(response, status, value) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(value));
}

function statusForError(error) {
  if (!(error instanceof CanvasError)) return 500;
  if (error.code === "INVALID_INPUT") return 400;
  if (error.code === "INVALID_IDENTITY") return 400;
  return 500;
}

export async function createPracticeServer(identity, logError) {
  await loadState(identity);
  const server = createServer(async (request, response) => {
    try {
      const address = server.address();
      if (!address || typeof address === "string") {
        throw new Error("Practice server has no active TCP address.");
      }
      const expectedHost = `127.0.0.1:${address.port}`;
      if (request.headers.host !== expectedHost) {
        sendJson(response, 421, { error: "Unexpected request host." });
        return;
      }

      let url;
      try {
        url = new URL(request.url, `http://${expectedHost}`);
      } catch {
        sendJson(response, 400, { error: "Invalid request URL." });
        return;
      }
      if (url.search || url.hash) {
        sendJson(response, 400, { error: "Query strings and fragments are not supported." });
        return;
      }

      if (request.method === "GET" && url.pathname === "/") {
        response.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "Content-Security-Policy": "default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
        });
        response.end(renderPage());
        return;
      }

      if (request.method === "GET" && url.pathname === "/api/state") {
        sendJson(response, 200, await getPracticeState(identity));
        return;
      }

      if (
        request.method === "POST" &&
        ["/api/answer", "/api/reset"].includes(url.pathname)
      ) {
        if (request.headers.origin !== `http://${expectedHost}`) {
          sendJson(response, 403, { error: "Requests must come from this practice canvas." });
          return;
        }
        const input = await readJsonBody(request);
        const state =
          url.pathname === "/api/answer"
            ? await answerPracticeQuestion(identity, input)
            : (validateResetInput(input), await resetPractice(identity));
        sendJson(response, 200, state);
        return;
      }

      sendJson(response, 404, { error: "Not found." });
    } catch (error) {
      let message =
        error instanceof CanvasError
          ? error.message
          : "The practice canvas encountered an unexpected error.";
      if (!(error instanceof CanvasError)) {
        try {
          await logError(error);
        } catch {
          message = "The practice canvas encountered an unexpected error that could not be logged.";
        }
      }
      if (!response.headersSent) {
        sendJson(response, statusForError(error), {
          error: message,
        });
      } else {
        response.destroy(error);
      }
    }
  });

  await new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.off("error", onError);
      resolve();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(0, "127.0.0.1");
  }).catch((error) => {
    const failure = new CanvasError(
      "SERVER_ERROR",
      "Could not start the practice canvas server.",
    );
    failure.cause = error;
    throw failure;
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    throw new CanvasError("SERVER_ERROR", "The practice canvas server did not bind to TCP.");
  }

  return {
    url: `http://127.0.0.1:${address.port}/`,
    close: (() => {
      let closePromise;
      return () => {
        if (!closePromise) {
          closePromise = new Promise((resolve, reject) =>
            server.close((error) => (error ? reject(error) : resolve())),
          );
        }
        return closePromise;
      };
    })(),
  };
}
