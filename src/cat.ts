import * as vscode from "vscode";

/** The cats media/cat.js can draw, and what each is called unless renamed. */
const CATS = { luci: "Luci", lili: "Lili" };
export type Cat = keyof typeof CATS;

/** Which cat is on duty. Settings are user input: anything unknown means Luci. */
export function chosenCat(): Cat {
  return vscode.workspace.getConfiguration("pomocat").get<string>("cat") === "lili" ? "lili" : "luci";
}

/** Swap to the other cat, in whichever settings scope currently decides it. */
export async function changeCat(): Promise<void> {
  const cfg = vscode.workspace.getConfiguration("pomocat");
  const target = cfg.inspect("cat")?.workspaceValue === undefined
    ? vscode.ConfigurationTarget.Global
    : vscode.ConfigurationTarget.Workspace;
  await cfg.update("cat", chosenCat() === "luci" ? "lili" : "luci", target);
}

export function catName(): string {
  return vscode.workspace.getConfiguration("pomocat").get<string>("catName") || CATS[chosenCat()];
}
