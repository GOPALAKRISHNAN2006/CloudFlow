import { MessageSquare, Pencil, Send, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Textarea,
} from "@/components/common";
import { UserRoleBadge } from "@/components/users/UserStatusBadges";
import { canModifyComment } from "@/mocks/taskMock";
import type { Task, TaskActorContext, TaskComment } from "@/types/task.types";

export interface TaskCommentsSectionProps {
  task: Task;
  actor: TaskActorContext;
  canComment: boolean;
  onAddComment: (content: string) => Promise<void>;
  onUpdateComment: (commentId: string, content: string) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
}

export function TaskCommentsSection({
  task,
  actor,
  canComment,
  onAddComment,
  onUpdateComment,
  onDeleteComment,
}: TaskCommentsSectionProps) {
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<TaskComment | null>(null);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (trimmed.length < 2) return;
    await onAddComment(trimmed);
    setContent("");
  };

  const handleSaveEdit = async (commentId: string) => {
    const trimmed = editText.trim();
    if (trimmed.length < 2) return;
    await onUpdateComment(commentId, trimmed);
    setEditingId(null);
    setEditText("");
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-brand-500" />
          Comments
        </CardTitle>
        <CardDescription>
          Task discussion for {task.key} ({task.comments.length} comments).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {canComment && (
          <form onSubmit={(e) => void handleAdd(e)} className="space-y-3">
            <Textarea
              aria-label="Add comment"
              rows={3}
              placeholder="Write a status note, blocker update, or review question..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
            <div className="flex justify-end">
              <Button
                type="submit"
                size="sm"
                leftIcon={<Send className="h-3.5 w-3.5" />}
                disabled={content.trim().length < 2}
              >
                Post Comment
              </Button>
            </div>
          </form>
        )}

        {task.comments.length === 0 ? (
          <p className="py-4 text-center text-xs text-ink-muted">
            No comments yet.
          </p>
        ) : (
          <div className="space-y-3">
            {task.comments.map((comment) => {
              const editable = canModifyComment(task, comment, actor);
              return (
                <div
                  key={comment.id}
                  className="rounded-lg border border-surface-border bg-surface-subtle/40 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Avatar name={comment.authorName} size="xs" />
                      <span className="text-sm font-medium text-ink-primary">
                        {comment.authorName}
                      </span>
                      <UserRoleBadge role={comment.authorRole} />
                    </div>
                    <div className="flex items-center gap-2 text-2xs text-ink-muted">
                      <span>{comment.createdAt}</span>
                      {comment.updatedAt && <span>({comment.updatedAt})</span>}
                    </div>
                  </div>

                  {editingId === comment.id ? (
                    <div className="mt-3 space-y-2">
                      <Textarea
                        aria-label="Edit comment text"
                        rows={2}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => void handleSaveEdit(comment.id)}
                        >
                          Save Comment
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 flex items-start justify-between gap-3">
                      <p className="text-sm text-ink-secondary">
                        {comment.content}
                      </p>
                      {editable && (
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label="Edit comment"
                            onClick={() => {
                              setEditingId(comment.id);
                              setEditText(comment.content);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label="Delete comment"
                            onClick={() => setDeleteTarget(comment)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-status-danger-text" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        variant="danger"
        title="Delete comment?"
        description="Remove this comment permanently from the local mock task record?"
        confirmLabel="Delete comment"
        onConfirm={() => {
          if (!deleteTarget) return;
          void onDeleteComment(deleteTarget.id).then(() =>
            setDeleteTarget(null)
          );
        }}
      />
    </Card>
  );
}
