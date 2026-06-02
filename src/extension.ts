import * as vscode from "vscode";
import { getStagedDiff, getCommitContext, gitRoot } from "./git";
import { generateCommitMessage } from "./ai";

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand(
    "smart-commit.generateMessage",
    async () => {
      const root = await gitRoot();
      if (!root) {
        vscode.window.showErrorMessage(
          "Smart Commit: No git repository found in the workspace"
        );
        return;
      }

      const config = vscode.workspace.getConfiguration("smart-commit");
      const apiKey = config.get<string>("apiKey");
      const baseUrl = config.get<string>("baseUrl");
      const model = config.get<string>("model");

      if (!apiKey) {
        const result = await vscode.window.showInputBox({
          prompt: "Enter your API key for Smart Commit",
          password: true,
          ignoreFocusOut: true,
          placeHolder: "sk-...",
        });

        if (!result) return;

        await config.update(
          "apiKey",
          result,
          vscode.ConfigurationTarget.Global
        );
      }

      const resolvedApiKey =
        apiKey || vscode.workspace.getConfiguration("smart-commit").get<string>("apiKey");
      if (!resolvedApiKey) return;

      try {
        vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Notification,
            title: "Smart Commit: Generating commit message...",
            cancellable: false,
          },
          async () => {
            const diff = await getStagedDiff();

            if (!diff.trim()) {
              vscode.window.showWarningMessage(
                "Smart Commit: No staged changes found. Stage your changes first."
              );
              return;
            }

            const context = await getCommitContext();
            const message = await generateCommitMessage(
              diff,
              context,
              resolvedApiKey,
              baseUrl || "https://api.openai.com/v1",
              model || "gpt-4o-mini"
            );

            const picked = await vscode.window.showInformationMessage(
              "Commit message generated:",
              { modal: false, detail: message },
              "Copy",
              "Copy && Open SCM"
            );

            await vscode.env.clipboard.writeText(message);

            if (picked === "Copy") {
              vscode.window.showInformationMessage(
                "Commit message copied to clipboard"
              );
            } else if (picked === "Copy && Open SCM") {
              await vscode.commands.executeCommand("workbench.view.scm");
              vscode.window.showInformationMessage(
                "Commit message copied. Paste it into the SCM input box."
              );
            }
          }
        );
      } catch (error: any) {
        vscode.window.showErrorMessage(
          `Smart Commit: Failed to generate commit message - ${error.message}`
        );
      }
    }
  );

  context.subscriptions.push(disposable);
}

export function deactivate() {}
