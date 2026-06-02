import * as vscode from "vscode";
import { exec } from "child_process";
import { promisify } from "util";
import * as fs from "fs";
import * as path from "path";

const execAsync = promisify(exec);

const CONTEXT_FILE_NAMES = [
  "CONTRIBUTING.md",
  "contributing.md",
  "AGENTS.md",
  "agents.md",
  ".commit_template",
  "COMMIT_TEMPLATE.md",
  "commit_template.md",
];

export async function getActiveRepoRoot(): Promise<string | undefined> {
  const gitExtension = vscode.extensions.getExtension("vscode.git");
  if (gitExtension?.exports) {
    const gitApi = gitExtension.exports.getAPI(1);
    const repos = gitApi.repositories;

    if (repos.length === 0) return undefined;
    if (repos.length === 1) return repos[0].rootUri.fsPath;

    const activeEditor = vscode.window.activeTextEditor;
    if (activeEditor) {
      const activeFilePath = activeEditor.document.uri.fsPath;
      for (const repo of repos) {
        if (activeFilePath.startsWith(repo.rootUri.fsPath)) {
          return repo.rootUri.fsPath;
        }
      }
    }

    return repos[0].rootUri.fsPath;
  }

  return gitRootFallback();
}

export async function getStagedDiff(repoRoot?: string): Promise<string> {
  const cwd = repoRoot || vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  const { stdout, stderr } = await execAsync("git diff --cached", { cwd });

  if (stderr) {
    throw new Error(`Git error: ${stderr}`);
  }

  return stdout;
}

export async function getCommitContext(repoRoot?: string): Promise<string> {
  const rootPath = repoRoot || vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
  if (!rootPath) return "";

  const parts: string[] = [];

  for (const fileName of CONTEXT_FILE_NAMES) {
    const filePath = path.join(rootPath, fileName);
    try {
      const content = fs.readFileSync(filePath, "utf-8");
      parts.push(`=== ${fileName} ===\n${content.trim()}`);
    } catch {
      // File doesn't exist, skip
    }
  }

  return parts.join("\n\n");
}

async function gitRootFallback(): Promise<string | undefined> {
  try {
    const { stdout } = await execAsync("git rev-parse --show-toplevel", {
      cwd: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
    });
    return stdout.trim();
  } catch {
    return undefined;
  }
}
