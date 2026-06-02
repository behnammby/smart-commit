import * as vscode from "vscode";
import { getStagedDiff, getCommitContext, getActiveRepoRoot } from "./git";
import { generateCommitMessage } from "./ai";

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand(
    "smart-commit.generateMessage",
    async (sourceControl?: vscode.SourceControl) => {
      let root: string | undefined;
      if (sourceControl?.rootUri) {
        root = sourceControl.rootUri.fsPath;
      } else {
        root = await getActiveRepoRoot();
      }

      if (!root) {
        vscode.window.showErrorMessage(
          "Smart Commit: No git repository found in the workspace"
        );
        return;
      }

      const config = vscode.workspace.getConfiguration("smart-commit");
      let apiKey = config.get<string>("apiKey");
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

        await config.update("apiKey", result, vscode.ConfigurationTarget.Global);
        apiKey = result;
      }

      try {
        vscode.window.withProgress(
          {
            location: vscode.ProgressLocation.Notification,
            title: "Smart Commit: Generating commit message...",
            cancellable: false,
          },
          async () => {
            const diff = await getStagedDiff(root);

            if (!diff.trim()) {
              vscode.window.showWarningMessage(
                "Smart Commit: No staged changes found. Stage your changes first."
              );
              return;
            }

            const context = await getCommitContext(root);
            const message = await generateCommitMessage(
              diff,
              context,
              apiKey,
              baseUrl || "https://api.openai.com/v1",
              model || "gpt-4o-mini"
            );

            await vscode.commands.executeCommand("workbench.view.scm");

            if (sourceControl) {
              sourceControl.inputBox.value = message;
            } else {
              const gitExtension = vscode.extensions.getExtension("vscode.git");
              if (gitExtension?.exports) {
                const gitApi = gitExtension.exports.getAPI(1);
                const repo = gitApi.repositories.find(
                  (r: any) => r.rootUri.fsPath === root
                ) || gitApi.repositories[0];
                if (repo) {
                  repo.inputBox.value = message;
                }
              }
            }

            vscode.window.showInformationMessage(
              "Commit message generated and applied."
            );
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
