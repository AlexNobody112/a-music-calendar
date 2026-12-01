import { spawn } from "node:child_process";
import {
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { stdin as input, stdout as output } from "node:process";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

class Orchestrator {
  constructor() {
    const currentFile = fileURLToPath(import.meta.url);
    const currentDirectory = dirname(currentFile);

    this.rootDirectory = resolve(currentDirectory, "..");
    this.agentsDirectory = resolve(currentDirectory, "agents");
    this.runsDirectory = resolve(currentDirectory, "runs");
    this.tasksDirectory = resolve(currentDirectory, "tasks");
  }

  async run() {
    const savedTask = await this.loadTaskFromTasksDirectory();
    const task = savedTask?.task ?? process.argv.slice(2).join(" ").trim();

    if (!task) {
      throw new Error(
        [
          "Provide a task.",
          "",
          "Example:",
          'npm run orchestrate -- "Create a sum function and tests"',
        ].join("\n"),
      );
    }

    if (savedTask) {
      console.log(`Using task from tasks/${savedTask.filename}`);
    }

    await this.clearPreviousRun();

    await writeFile(
      resolve(this.runsDirectory, "task.md"),
      savedTask ? `${task}\n` : `# Task\n\n${task}\n`,
      "utf8",
    );

    const plannerInstructions = await this.loadAgent("planner.md");
    const implementerInstructions = await this.loadAgent(
      "implementer.md",
    );
    const reviewerInstructions = await this.loadAgent("reviewer.md");

    const totalUsage = this.createEmptyUsage();

    const plannerUsage = await this.runPlannerUntilApproved({
      instructions: plannerInstructions,
      task,
    });

    this.addUsage(totalUsage, plannerUsage);

    const implementationResult =
      await this.runImplementationUntilApproved({
        implementerInstructions,
        reviewerInstructions,
        task,
      });

    this.addUsage(totalUsage, implementationResult.usageTotal);

    const review = implementationResult.review;

    console.log("\n=== Final review ===\n");
    console.log(review);

    this.printUsage("Total workflow", totalUsage);

    await writeFile(
      resolve(this.runsDirectory, "usage.json"),
      JSON.stringify(
        {
          agents: {
            planner: plannerUsage,
            implementer: implementationResult.implementerUsages,
            reviewer: implementationResult.reviewerUsages,
          },
          total: totalUsage,
        },
        null,
        2,
      ),
      "utf8",
    );
  }

  async loadAgent(filename) {
    return readFile(resolve(this.agentsDirectory, filename), "utf8");
  }

  createEmptyUsage() {
    return {
      totalTokensBeforeTask: null,
      inputTokens: 0,
      cachedInputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      remainingTokensAfterTask: null,
    };
  }

  formatTokenCount(value) {
    return value ?? "unknown";
  }

  printUsage(name, usage) {
    console.log(`\n=== ${name} token usage ===`);
    console.log(
      `Total tokens before task:     ${
        this.formatTokenCount(usage.totalTokensBeforeTask)
      }`,
    );
    console.log(`Input tokens:        ${usage.inputTokens}`);
    console.log(`Cached input tokens: ${usage.cachedInputTokens}`);
    console.log(`Output tokens:       ${usage.outputTokens}`);
    console.log(`Total tokens:        ${usage.totalTokens}`);
    console.log(
      `Remaining tokens after task:  ${
        this.formatTokenCount(usage.remainingTokensAfterTask)
      }`,
    );
  }

  addUsage(total, current) {
    total.totalTokensBeforeTask ??= current.totalTokensBeforeTask;
    total.inputTokens += current.inputTokens;
    total.cachedInputTokens += current.cachedInputTokens;
    total.outputTokens += current.outputTokens;
    total.totalTokens += current.totalTokens;

    if (current.remainingTokensAfterTask !== null) {
      total.remainingTokensAfterTask = current.remainingTokensAfterTask;
    }
  }

  isPlanApproved(answer) {
    return ["yes", "y", "да", "д", "ok"].includes(
      answer.trim().toLowerCase(),
    );
  }

  isReviewPassed(review) {
    return review.trim().endsWith("VERDICT: PASS");
  }

  async askPlanReview() {
    const readline = createInterface({
      input,
      output,
    });

    try {
      return await readline.question(
        [
          "\nApprove plan?",
          "Type yes/y/да/д/ok to continue,",
          "or enter a revision prompt for Planner: ",
        ].join(" "),
      );
    } finally {
      readline.close();
    }
  }

  async askImplementationFixPrompt() {
    const readline = createInterface({
      input,
      output,
    });

    try {
      return await readline.question(
        [
          "\nReviewer found problems.",
          "Enter a prompt for Implementer: ",
        ].join(" "),
      );
    } finally {
      readline.close();
    }
  }

  async runCodex({ name, instructions, task }) {
    const prompt = [
      instructions,
      "",
      "# Current task",
      "",
      task,
      "",
      "Work autonomously until your assigned responsibility is complete.",
    ].join("\n");

    console.log(`\n=== Starting ${name} ===\n`);

    return new Promise((resolvePromise, rejectPromise) => {
      const child = spawn(
  "codex",
  [
    "exec",
    "--sandbox",
    "workspace-write",
    "--json",
    prompt,
  ],
  {
    cwd: this.rootDirectory,
    env: { ...process.env },
    stdio: ["ignore", "pipe", "pipe"],
  },
);

      let stdoutBuffer = "";
      let stderr = "";
      let finalMessage = "";
      let usage = this.createEmptyUsage();

      const processEvent = (line) => {
        if (!line.trim()) {
          return;
        }

        let event;

        try {
          event = JSON.parse(line);
        } catch {
          console.warn(
            `Could not parse Codex JSON event:\n${line}`,
          );
          return;
        }

        if (
          event.type === "item.completed" &&
          event.item?.type === "agent_message"
        ) {
          finalMessage = event.item.text ?? "";
        }

        if (event.type === "turn.completed" && event.usage) {
          const totalTokensBeforeTask =
            event.usage.total_tokens_before_task ??
            event.usage.totalTokensBeforeTask ??
            event.usage.total_tokens_before ??
            event.usage.totalTokensBefore ??
            null;
          const inputTokens = event.usage.input_tokens ?? 0;
          const cachedInputTokens =
            event.usage.cached_input_tokens ?? 0;
          const outputTokens = event.usage.output_tokens ?? 0;
          const remainingTokensAfterTask =
            event.usage.remaining_tokens_after_task ??
            event.usage.remainingTokensAfterTask ??
            event.usage.remaining_tokens_after ??
            event.usage.remainingTokensAfter ??
            null;

          usage = {
            totalTokensBeforeTask,
            inputTokens,
            cachedInputTokens,
            outputTokens,
            totalTokens: inputTokens + outputTokens,
            remainingTokensAfterTask,
          };
        }

        if (event.type === "error") {
          console.error(
            `\nCodex event error: ${event.message ?? "Unknown error"}`,
          );
        }
      };

      child.stdout.on("data", (chunk) => {
        stdoutBuffer += chunk.toString();

        const lines = stdoutBuffer.split("\n");

        // Последний элемент может быть неполной JSON-строкой.
        stdoutBuffer = lines.pop() ?? "";

        for (const line of lines) {
          processEvent(line);
        }
      });

      child.stderr.on("data", (chunk) => {
        const text = chunk.toString();
        stderr += text;
        process.stderr.write(text);
      });

      child.on("error", (error) => {
        rejectPromise(
          new Error(`Could not start ${name}: ${error.message}`),
        );
      });

      child.on("close", (exitCode) => {
        // Обрабатываем последнюю строку без завершающего \n.
        if (stdoutBuffer.trim()) {
          processEvent(stdoutBuffer);
        }

        if (exitCode !== 0) {
          rejectPromise(
            new Error(
              `${name} exited with code ${exitCode}.\n${stderr}`,
            ),
          );
          return;
        }

        console.log(`\n=== ${name} completed ===\n`);

        if (finalMessage) {
          console.log(finalMessage);
        } else {
          console.log(`${name} returned no final console message.`);
        }

        this.printUsage(name, usage);

        resolvePromise(usage);
      });
    });
  }

  async assertFileExists(filename, producer) {
    try {
      await readFile(resolve(this.runsDirectory, filename), "utf8");
    } catch {
      throw new Error(
        `${producer} completed but did not create ` +
        `_orchestrator/runs/${filename}.`,
      );
    }
  }

  async clearPreviousRun() {
    await rm(this.runsDirectory, {
      recursive: true,
      force: true,
    });

    await mkdir(this.runsDirectory, {
      recursive: true,
    });
  }

  async loadTaskFromTasksDirectory() {
    let entries;

    try {
      entries = await readdir(this.tasksDirectory, {
        withFileTypes: true,
      });
    } catch {
      return null;
    }

    const taskFiles = entries
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => entry.name)
      .sort((left, right) => left.localeCompare(right));

    if (taskFiles.length === 0) {
      return null;
    }

    const filename = taskFiles.includes("task.md")
      ? "task.md"
      : taskFiles[0];

    const task = await readFile(
      resolve(this.tasksDirectory, filename),
      "utf8",
    );

    return {
      filename,
      task: task.trim(),
    };
  }

  createPlanRevisionTask(originalTask, revisionPrompt) {
    return [
      originalTask,
      "",
      "# Plan revision request",
      "",
      "The previous plan is in `_orchestrator/runs/plan.md`.",
      "Revise that plan according to this user feedback:",
      "",
      revisionPrompt,
    ].join("\n");
  }

  createImplementationFixTask(originalTask, fixPrompt) {
    return [
      originalTask,
      "",
      "# Implementation fix request",
      "",
      "Reviewer found problems in `_orchestrator/runs/review.md`.",
      "The previous implementation report is in `_orchestrator/runs/implementation.md`.",
      "Continue from the current repository state and address the review feedback.",
      "",
      "Additional prompt for Implementer:",
      "",
      fixPrompt,
    ].join("\n");
  }

  async runPlannerUntilApproved({ instructions, task }) {
    let plannerTask = task;
    const usageTotal = this.createEmptyUsage();

    while (true) {
      const plannerUsage = await this.runCodex({
        name: "Planner",
        instructions,
        task: plannerTask,
      });

      this.addUsage(usageTotal, plannerUsage);

      await this.assertFileExists("plan.md", "Planner");

      const plan = await readFile(
        resolve(this.runsDirectory, "plan.md"),
        "utf8",
      );

      console.log("\n=== Current plan ===\n");
      console.log(plan);

      let answer = "";

      while (!answer) {
        answer = (await this.askPlanReview()).trim();

        if (this.isPlanApproved(answer)) {
          return usageTotal;
        }

        if (!answer) {
          console.log(
            "Empty response. Confirm the plan or enter a revision prompt.",
          );
        }
      }

      plannerTask = this.createPlanRevisionTask(task, answer);
    }
  }

  async runImplementationUntilApproved({
    implementerInstructions,
    reviewerInstructions,
    task,
  }) {
    let implementerTask = task;
    let iteration = 1;
    const implementerUsages = [];
    const reviewerUsages = [];
    const usageTotal = this.createEmptyUsage();

    while (true) {
      const implementerUsage = await this.runCodex({
        name: `Implementer #${iteration}`,
        instructions: implementerInstructions,
        task: implementerTask,
      });

      implementerUsages.push(implementerUsage);
      this.addUsage(usageTotal, implementerUsage);

      await this.assertFileExists(
        "implementation.md",
        "Implementer",
      );

      const reviewerUsage = await this.runCodex({
        name: `Reviewer #${iteration}`,
        instructions: reviewerInstructions,
        task,
      });

      reviewerUsages.push(reviewerUsage);
      this.addUsage(usageTotal, reviewerUsage);

      await this.assertFileExists("review.md", "Reviewer");

      const review = await readFile(
        resolve(this.runsDirectory, "review.md"),
        "utf8",
      );

      console.log(`\n=== Review #${iteration} ===\n`);
      console.log(review);

      if (this.isReviewPassed(review)) {
        return {
          implementerUsages,
          reviewerUsages,
          usageTotal,
          review,
        };
      }

      let fixPrompt = "";

      while (!fixPrompt) {
        fixPrompt = (await this.askImplementationFixPrompt()).trim();

        if (!fixPrompt) {
          console.log(
            "Empty response. Enter a prompt for Implementer.",
          );
        }
      }

      implementerTask = this.createImplementationFixTask(task, fixPrompt);
      iteration += 1;
    }
  }
}

const orchestrator = new Orchestrator();

orchestrator.run().catch((error) => {
  console.error("\n=== Orchestrator failed ===\n");
  console.error(error.message);
  process.exitCode = 1;
});
