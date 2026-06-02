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

export async function getStagedDiff(): Promise<string> {
  const { stdout, stderr } = await execAsync("git diff --cached", {
    cwd: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
  });

  if (stderr) {
    throw new Error(`Git error: ${stderr}`);
  }

  return stdout;
}

export async function getCommitContext(): Promise<string> {
  const rootPath = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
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

export async function gitRoot(): Promise<string | undefined> {
  try {
    const { stdout } = await execAsync("git rev-parse --show-toplevel", {
      cwd: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
    });
    return stdout.trim();
  } catch {
    return undefined;
  }
}
