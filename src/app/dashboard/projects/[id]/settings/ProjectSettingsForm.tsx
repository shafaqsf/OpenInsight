"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Panel, Eyebrow } from "@/components/ui";
import { InstallSnippet } from "@/components/InstallSnippet";
import type { ProjectRow } from "@/lib/data";
import { deleteProject, regenerateProjectKey, updateProjectName } from "../../actions";
import { toast } from "sonner";

export function ProjectSettingsForm({ project }: { project: ProjectRow }) {
  const [pending, startTransition] = useTransition();
  const [confirmName, setConfirmName] = useState("");

  return (
    <div className="space-y-6">
      <Panel className="p-5">
        <Eyebrow>Recording</Eyebrow>
        <div className="mt-4">
          <InstallSnippet projectKey={project.project_key} />
        </div>
      </Panel>

      <Panel className="p-5">
        <Eyebrow>Rename</Eyebrow>
        <form
          action={(fd) => startTransition(() => updateProjectName(project.id, fd))}
          className="mt-4 flex gap-3"
        >
          <Input name="name" defaultValue={project.name} required className="max-w-sm" />
          <Button type="submit" disabled={pending}>
            Save
          </Button>
        </form>
      </Panel>

      <Panel className="border-sev-high/30 p-5">
        <Eyebrow>Danger zone</Eyebrow>
        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-medium">Regenerate project key</div>
              <p className="text-xs text-dim">
                Invalidates the current install snippet — you'll need to update it on
                your site.
              </p>
            </div>
            <AlertDialog>
              <AlertDialogTrigger
                render={
                  <Button variant="outline" disabled={pending}>
                    Regenerate
                  </Button>
                }
              />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Regenerate project key?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The old key stops working immediately. Any site still using it will
                    stop recording until you update the snippet.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() =>
                      startTransition(async () => {
                        await regenerateProjectKey(project.id);
                        toast.success("Project key regenerated");
                      })
                    }
                  >
                    Regenerate
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
            <div>
              <div className="text-sm font-medium">Delete this project</div>
              <p className="text-xs text-dim">
                Permanently deletes the project and all its sessions, events, and bug
                reports.
              </p>
            </div>
            <AlertDialog onOpenChange={() => setConfirmName("")}>
              <AlertDialogTrigger
                render={
                  <Button variant="destructive" disabled={pending}>
                    Delete project
                  </Button>
                }
              />
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete "{project.name}"?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This cannot be undone. Type{" "}
                    <span className="font-mono font-semibold text-fg">
                      {project.name}
                    </span>{" "}
                    to confirm.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <div>
                  <Label htmlFor="confirm-name" className="sr-only">
                    Project name
                  </Label>
                  <Input
                    id="confirm-name"
                    value={confirmName}
                    onChange={(e) => setConfirmName(e.target.value)}
                    placeholder={project.name}
                  />
                </div>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    disabled={confirmName !== project.name}
                    onClick={() => startTransition(() => deleteProject(project.id))}
                  >
                    Delete forever
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </Panel>
    </div>
  );
}
