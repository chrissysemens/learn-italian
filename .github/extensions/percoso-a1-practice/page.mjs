export function renderPage() {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>A1 greetings · Percoso</title>
    <style>
      :root {
        color-scheme: light;
        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        color: #202b27;
        background: #f5f6f1;
        font-synthesis: none;
        text-rendering: optimizeLegibility;
        --green: #285d4e;
        --muted: #64716b;
        --line: #dce3dc;
        --paper: #fffefa;
      }
      * { box-sizing: border-box; }
      body { margin: 0; min-width: 320px; }
      main { width: min(760px, 100% - 32px); margin: 0 auto; padding: 42px 0 64px; }
      .topline { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 36px; }
      .brand { font-size: 13px; font-weight: 750; letter-spacing: .13em; color: var(--green); text-transform: uppercase; }
      .level { border: 1px solid #c8d9ce; border-radius: 999px; padding: 7px 12px; color: var(--green); font-size: 12px; font-weight: 700; }
      h1 { max-width: 620px; margin: 8px 0 12px; font-family: Georgia, "Times New Roman", serif; font-size: clamp(38px, 8vw, 62px); font-weight: 500; letter-spacing: -.045em; line-height: 1.02; }
      .intro { max-width: 540px; margin: 0; color: var(--muted); font-size: 16px; line-height: 1.65; }
      .lesson-label { margin-top: 30px; color: var(--green); font-size: 12px; font-weight: 750; letter-spacing: .12em; text-transform: uppercase; }
      .progress { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 24px 0 12px; color: var(--muted); font-size: 14px; }
      .progress strong { color: var(--green); font-size: 16px; }
      .track { height: 5px; overflow: hidden; border-radius: 999px; background: #e1e7e1; }
      .track span { display: block; width: 0; height: 100%; border-radius: inherit; background: var(--green); transition: width .2s ease; }
      #quiz { display: grid; gap: 14px; margin-top: 22px; }
      .question { padding: 22px; border: 1px solid var(--line); border-radius: 16px; background: var(--paper); box-shadow: 0 3px 12px rgb(33 55 45 / 3%); }
      .question-number { margin: 0 0 8px; color: var(--muted); font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
      fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
      legend { margin: 0 0 16px; font-size: 17px; font-weight: 700; line-height: 1.4; }
      .choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 9px; }
      .choice { position: relative; }
      .choice input { position: absolute; width: 1px; height: 1px; opacity: 0; }
      .choice label { display: block; height: 100%; padding: 12px 14px; border: 1px solid var(--line); border-radius: 10px; cursor: pointer; line-height: 1.35; transition: border-color .15s, background .15s; }
      .choice input:checked + label { border-color: var(--green); background: #edf5ef; color: #204c40; }
      .choice input:focus-visible + label { outline: 3px solid #a2c4ac; outline-offset: 2px; }
      .question-footer { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 16px; }
      .feedback { min-height: 20px; margin: 0; color: var(--muted); font-size: 13px; line-height: 1.5; }
      .feedback[data-correct="true"] { color: #236544; }
      .feedback[data-correct="false"] { color: #9b4636; }
      button { min-height: 42px; padding: 10px 16px; border: 0; border-radius: 9px; background: var(--green); color: white; cursor: pointer; font: inherit; font-size: 14px; font-weight: 700; }
      button:hover { background: #214d40; }
      button:focus-visible { outline: 3px solid #a2c4ac; outline-offset: 3px; }
      button.secondary { border: 1px solid var(--line); background: transparent; color: var(--green); }
      button.secondary:hover { background: #eff3ee; }
      .actions { display: flex; justify-content: flex-end; margin-top: 18px; }
      #status { min-height: 24px; margin: 14px 0 0; color: var(--muted); font-size: 14px; }
      @media (max-width: 480px) {
        main { padding-top: 28px; }
        .question { padding: 18px; }
        .question-footer { align-items: flex-start; flex-direction: column; }
      }
    </style>
  </head>
  <body>
    <main>
      <div class="topline"><span class="brand">Percoso · Daily Italian</span><span class="level">A1 · Beginner</span></div>
      <header>
        <p class="lesson-label">Greetings &amp; introductions</p>
        <h1>A little Italian, every day.</h1>
        <p class="intro">Start with the words that open a conversation. Choose an answer for each prompt and get a little feedback as you go.</p>
      </header>
      <section aria-label="Practice progress">
        <div class="progress"><span id="progress-label">Loading your progress…</span><strong id="score" aria-label="Correct answers">0 / 3</strong></div>
        <div class="track" role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax="3" aria-valuenow="0"><span></span></div>
      </section>
      <section id="quiz" aria-label="Italian practice questions"></section>
      <div class="actions"><button id="reset" class="secondary" type="button">Start over</button></div>
      <p id="status" role="status" aria-live="polite"></p>
    </main>
    <script>
      const quiz = document.querySelector("#quiz");
      const status = document.querySelector("#status");
      const progressLabel = document.querySelector("#progress-label");
      const scoreLabel = document.querySelector("#score");
      const progressBar = document.querySelector('[role="progressbar"]');
      const progressFill = document.querySelector(".track span");
      let progressSignature = null;

      function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
      }

      async function request(url, options) {
        const response = await fetch(url, options);
        if (!response.ok) {
          const body = await response.json();
          throw new Error(body.error || "The practice canvas could not complete that request.");
        }
        return response.json();
      }

      function render(state) {
        quiz.replaceChildren();
        for (const [index, question] of state.questions.entries()) {
          const answer = state.progress.answers.find((item) => item.questionId === question.id);
          const card = element("article", "question");
          const number = element("p", "question-number", "Prompt " + (index + 1));
          const fieldset = element("fieldset");
          const legend = element("legend", "", question.prompt);
          const choices = element("div", "choices");
          fieldset.append(legend);
          for (const choice of question.choices) {
            const wrapper = element("div", "choice");
            const input = document.createElement("input");
            input.type = "radio";
            input.name = question.id;
            input.id = question.id + "-" + choice.id;
            input.value = choice.id;
            input.checked = answer?.choiceId === choice.id;
            const label = element("label", "", choice.label);
            label.htmlFor = input.id;
            wrapper.append(input, label);
            choices.append(wrapper);
          }
          fieldset.append(choices);
          const footer = element("div", "question-footer");
          const feedback = element("p", "feedback");
          if (answer) {
            const correct = answer.choiceId === question.correctChoiceId;
            feedback.dataset.correct = String(correct);
            feedback.textContent = (correct ? "Correct. " : "Not quite. ") + question.explanation;
          }
          const submit = element("button", "", answer ? "Check again" : "Check answer");
          submit.type = "button";
          submit.addEventListener("click", async () => {
            const selected = fieldset.querySelector('input[type="radio"]:checked');
            if (!selected) {
              status.textContent = "Choose an answer before checking.";
              return;
            }
            status.textContent = "Saving your answer…";
            try {
              const updated = await request("/api/answer", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ questionId: question.id, choiceId: selected.value }),
              });
              render(updated);
              status.textContent = "Answer saved.";
            } catch (error) {
              status.textContent = error.message;
            }
          });
          footer.append(feedback, submit);
          card.append(number, fieldset, footer);
          quiz.append(card);
        }

        const { completed, total, correct } = state.progress;
        progressSignature = JSON.stringify(state.progress.answers);
        progressLabel.textContent = completed === total
          ? "Practice complete"
          : completed + " of " + total + " prompts answered";
        scoreLabel.textContent = correct + " / " + total;
        progressBar.setAttribute("aria-valuemax", String(total));
        progressBar.setAttribute("aria-valuenow", String(completed));
        progressFill.style.width = (total ? completed / total * 100 : 0) + "%";
      }

      async function load() {
        status.textContent = "Loading your progress…";
        try {
          render(await request("/api/state"));
          status.textContent = "";
        } catch (error) {
          status.textContent = error.message;
        }
      }

      async function syncProgress() {
        try {
          const state = await request("/api/state");
          const signature = JSON.stringify(state.progress.answers);
          if (signature !== progressSignature) {
            render(state);
            status.textContent = "Saved progress updated.";
          }
        } catch (error) {
          status.textContent = error.message;
        }
      }

      document.querySelector("#reset").addEventListener("click", async () => {
        status.textContent = "Resetting your progress…";
        try {
          render(await request("/api/reset", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: "{}",
          }));
          status.textContent = "Progress reset.";
        } catch (error) {
          status.textContent = error.message;
        }
      });

      load();
      window.setInterval(syncProgress, 3000);
    </script>
  </body>
</html>`;
}
