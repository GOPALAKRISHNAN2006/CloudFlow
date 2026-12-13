import { CheckSquare, Pencil, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/common";
import { ProjectProgress } from "@/components/projects/ProjectProgress";
import type { Task } from "@/types/task.types";

export interface TaskSubtasksSectionProps {
  task: Task;
  canContribute: boolean;
  onAddSubtask: (title: string) => Promise<void>;
  onToggleSubtask: (subtaskId: number, completed: boolean) => Promise<void>;
  onEditSubtask: (subtaskId: number, title: string) => Promise<void>;
  onDeleteSubtask: (subtaskId: number) => Promise<void>;
  onAddChecklistItem: (label: string) => Promise<void>;
  onToggleChecklistItem: (itemId: string) => Promise<void>;
}

export function TaskSubtasksSection({
  task,
  canContribute,
  onAddSubtask,
  onToggleSubtask,
  onEditSubtask,
  onDeleteSubtask,
  onAddChecklistItem,
  onToggleChecklistItem,
}: TaskSubtasksSectionProps) {
  const [newSubtask, setNewSubtask] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [newChecklist, setNewChecklist] = useState("");

  const completedSubtasks = task.subtasks.filter((s) => s.completed).length;
  const subtaskProgress =
    task.subtasks.length > 0
      ? Math.round((completedSubtasks / task.subtasks.length) * 100)
      : 0;

  const handleAddSubtask = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newSubtask.trim();
    if (trimmed.length < 2) return;
    await onAddSubtask(trimmed);
    setNewSubtask("");
  };

  const handleAddChecklist = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newChecklist.trim();
    if (trimmed.length < 2) return;
    await onAddChecklistItem(trimmed);
    setNewChecklist("");
  };

  const handleSaveEdit = async (subtaskId: number) => {
    const trimmed = editingTitle.trim();
    if (trimmed.length < 2) return;
    await onEditSubtask(subtaskId, trimmed);
    setEditingId(null);
    setEditingTitle("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Subtasks</CardTitle>
          <CardDescription>
            {completedSubtasks} of {task.subtasks.length} subtasks completed
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ProjectProgress
            value={subtaskProgress}
            label="Subtask completion"
          />

          {canContribute && (
            <form onSubmit={(e) => void handleAddSubtask(e)} className="flex gap-2">
              <Input
                aria-label="New subtask title"
                placeholder="Add a subtask under this task..."
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
              />
              <Button
                type="submit"
                variant="outline"
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Add Subtask
              </Button>
            </form>
          )}

          {task.subtasks.length === 0 ? (
            <p className="py-4 text-center text-xs text-ink-muted">
              No subtasks created yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {task.subtasks.map((sub) => (
                <li
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-surface-border px-3 py-2"
                >
                  {editingId === sub.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <Input
                        aria-label="Edit subtask title"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                      />
                      <Button
                        size="sm"
                        onClick={() => void handleSaveEdit(sub.id)}
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <>
                      <label className="flex flex-1 cursor-pointer items-center gap-2.5 text-sm">
                        <input
                          type="checkbox"
                          checked={sub.completed}
                          disabled={!canContribute}
                          onChange={() =>
                            void onToggleSubtask(sub.id, !sub.completed)
                          }
                          className="h-4 w-4 rounded border-surface-border-strong text-brand-500"
                        />
                        <span
                          className={
                            sub.completed
                              ? "line-through text-ink-muted"
                              : "text-ink-primary"
                          }
                        >
                          {sub.title}
                        </span>
                      </label>
                      {canContribute && (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit subtask ${sub.title}`}
                            onClick={() => {
                              setEditingId(sub.id);
                              setEditingTitle(sub.title);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete subtask ${sub.title}`}
                            onClick={() => void onDeleteSubtask(sub.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-status-danger-text" />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-brand-500" />
            Verification Checklist
          </CardTitle>
          <CardDescription>
            Operational checks before marking {task.key} complete.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {canContribute && (
            <form
              onSubmit={(e) => void handleAddChecklist(e)}
              className="flex gap-2"
            >
              <Input
                aria-label="New checklist item"
                placeholder="Add checklist item..."
                value={newChecklist}
                onChange={(e) => setNewChecklist(e.target.value)}
              />
              <Button
                type="submit"
                variant="outline"
                leftIcon={<Plus className="h-4 w-4" />}
              >
                Add Item
              </Button>
            </form>
          )}

          {task.checklist.length === 0 ? (
            <p className="py-4 text-center text-xs text-ink-muted">
              No checklist items added yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {task.checklist.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2.5 rounded-lg border border-surface-border px-3 py-2 text-sm"
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={item.completed}
                      disabled={!canContribute}
                      onChange={() => void onToggleChecklistItem(item.id)}
                      className="h-4 w-4 rounded border-surface-border-strong text-brand-500"
                    />
                    <span
                      className={
                        item.completed
                          ? "line-through text-ink-muted"
                          : "text-ink-primary"
                      }
                    >
                      {item.label}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
