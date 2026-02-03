import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCreateTask, useUpdateTask, useDeleteTask } from "@/hooks/use-tasks";
import { type InsertTask, type Task } from "@shared/schema";
import { format } from "date-fns";
import { Trash2 } from "lucide-react";
import { motion } from "framer-motion";

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDate?: Date;
  task?: Task | null;
}

export function TaskModal({ isOpen, onClose, defaultDate, task }: TaskModalProps) {
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  const deleteMutation = useDeleteTask();

  const [name, setName] = useState("");
  const [dateStr, setDateStr] = useState("");

  useEffect(() => {
    if (isOpen) {
      if (task) {
        setName(task.name);
        setDateStr(format(new Date(task.date), "yyyy-MM-dd"));
      } else {
        setName("");
        setDateStr(defaultDate ? format(defaultDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"));
      }
    }
  }, [isOpen, task, defaultDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const dateObj = new Date(dateStr);

    const payload: InsertTask = {
      name,
      date: dateObj,
      completed: task?.completed ?? false,
    };

    if (task) {
      await updateMutation.mutateAsync({ id: task.id, ...payload });
    } else {
      await createMutation.mutateAsync(payload);
    }
    onClose();
  };

  const handleDelete = async () => {
    if (!task) return;
    if (confirm("Удалить задачу?")) {
      await deleteMutation.mutateAsync(task.id);
      onClose();
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[420px] rounded-2xl p-0 overflow-hidden bg-card border-border/50 shadow-2xl">
        <motion.div 
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          className="h-1 w-full bg-gradient-to-r from-blue-500 to-blue-600"
        />
        
        <div className="px-8 py-8">
          <DialogHeader className="mb-6">
            <DialogTitle className="flex justify-between items-center text-2xl font-display">
              {task ? "Редактировать задачу" : "Новая задача"}
              {task && (
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={handleDelete}
                  data-testid="button-delete-task"
                >
                  <Trash2 className="w-5 h-5" />
                </Button>
              )}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-sm font-medium">Название задачи</Label>
              <Input
                required
                placeholder="Что нужно сделать?"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="text-lg"
                autoFocus
                data-testid="input-task-name"
              />
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Дата</Label>
              <Input
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                data-testid="input-task-date"
              />
            </div>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button 
                type="submit" 
                disabled={isPending}
                className="w-full h-12 text-lg font-bold rounded-xl shadow-xl transition-all bg-gradient-to-r from-blue-500 to-blue-600"
                data-testid="button-submit-task"
              >
                {isPending ? "Сохранение..." : (task ? "Обновить" : "Добавить задачу")}
              </Button>
            </motion.div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
