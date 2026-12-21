import path from "node:path";
import {
  CanvasError,
  createCanvas,
  joinSession,
} from "@github/copilot-sdk/extension";
import {
  canvasId,
  lessonId,
  questions,
} from "./practice.mjs";
import {
  answerPracticeQuestion,
  createPracticeServer,
  getPracticeState,
  resetPractice,
} from "./server.mjs";

const instances = new Map();
let joinedSession;

function getInstanceKey(sessionId, instanceId) {
  if (
    typeof sessionId !== "string" ||
    sessionId.length === 0 ||
    typeof instanceId !== "string" ||
    instanceId.length === 0
  ) {
    throw new CanvasError(
      "INVALID_INSTANCE",
      "A session and canvas instance are required.",
    );
  }
  return JSON.stringify([sessionId, instanceId]);
}

function getWorkspaceIdentity(request) {
  const workspacePath =
    request.session?.workingDirectory || joinedSession.workspacePath;
  if (
    typeof workspacePath !== "string" ||
    workspacePath.trim().length === 0 ||
    !path.isAbsolute(workspacePath)
  ) {
    throw new CanvasError(
      "WORKSPACE_REQUIRED",
      "Open this practice canvas from a session with an absolute workspace directory.",
    );
  }
  return `${path.resolve(workspacePath)}::${lessonId}`;
}

function answerInputSchema() {
  return {
    type: "object",
    properties: {
      questionId: {
        type: "string",
        enum: questions.map((question) => question.id),
      },
      choiceId: {
        type: "string",
        enum: questions.flatMap((question) =>
          question.choices.map((choice) => choice.id),
        ),
      },
    },
    required: ["questionId", "choiceId"],
    additionalProperties: false,
  };
}

const canvas = createCanvas({
  id: canvasId,
  displayName: "A1 Italian practice",
  description: "Practice A1 Italian greetings and introductions with saved progress.",
  actions: [
    {
      name: "submit-answer",
      description: "Save an answer to an A1 greetings practice question.",
      inputSchema: answerInputSchema(),
      handler: async ({ sessionId, instanceId, input }) => {
        const key = getInstanceKey(sessionId, instanceId);
        const instance = instances.get(key);
        if (!instance) {
          throw new CanvasError(
            "INSTANCE_NOT_OPEN",
            "Open the A1 practice canvas before submitting an answer.",
          );
        }
        return answerPracticeQuestion(instance.identity, input);
      },
    },
    {
      name: "reset-practice",
      description: "Clear saved answers for the A1 greetings practice lesson.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      handler: async ({ sessionId, instanceId, input }) => {
        const key = getInstanceKey(sessionId, instanceId);
        const instance = instances.get(key);
        if (!instance) {
          throw new CanvasError(
            "INSTANCE_NOT_OPEN",
            "Open the A1 practice canvas before resetting progress.",
          );
        }
        if (
          !input ||
          typeof input !== "object" ||
          Array.isArray(input) ||
          Object.keys(input).length !== 0
        ) {
          throw new CanvasError(
            "INVALID_INPUT",
            "Reset does not accept input fields.",
          );
        }
        return resetPractice(instance.identity);
      },
    },
  ],
  open: async (request) => {
    if (request.input !== undefined) {
      throw new CanvasError(
        "INVALID_INPUT",
        "This practice canvas does not accept input.",
      );
    }
    const key = getInstanceKey(request.sessionId, request.instanceId);
    const identity = getWorkspaceIdentity(request);
    await getPracticeState(identity);

    const existing = instances.get(key);
    if (existing && existing.identity === identity) {
      return {
        url: existing.server.url,
        title: "A1 Italian practice",
        status: "Progress saved privately for this workspace.",
      };
    }

    if (existing) {
      await existing.server.close();
      instances.delete(key);
    }

    const server = await createPracticeServer(identity, async (error) => {
      await joinedSession.log(
        `A1 practice canvas server error: ${error.message}`,
        { level: "error" },
      );
    });
    instances.set(key, { identity, server });
    return {
      url: server.url,
      title: "A1 Italian practice",
      status: "Progress saved privately for this workspace.",
    };
  },
  onClose: async ({ sessionId, instanceId }) => {
    const key = getInstanceKey(sessionId, instanceId);
    const instance = instances.get(key);
    if (instance) {
      await instance.server.close();
      instances.delete(key);
    }
  },
});

joinedSession = await joinSession({ canvases: [canvas] });
