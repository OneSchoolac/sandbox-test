import { reportError } from "@/api/errors";
import { routineKeys, useRooms } from "@/api/hooks/useRoutine";
import { useSchoolMutation } from "@/api/hooks/useSchool";
import { createRoom, updateRoom, type ApiRoom } from "@/api/services/routineService";
import Button from "@/components/common/Button";
import { DialogShell } from "@/components/DialogShell";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { QueryState } from "@/components/QueryState";
import { zodResolver } from "@hookform/resolvers/zod";
import { IconArchive, IconArrowBackUp, IconPencil } from "@tabler/icons-react";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { roomSchema, type RoomValues } from "../schema";

type RoomsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onShowWeek?: (room: ApiRoom) => void;
};

const EMPTY: RoomValues = { name: "", building: "", capacity: "" };

/**
 * Rooms are optional. With none, the routine never asks for one. Archived
 * rooms stay on old classes but can't be picked again.
 */
export function RoomsDialog({ open, onOpenChange, onShowWeek }: RoomsDialogProps) {
  const rooms = useRooms();
  const [editing, setEditing] = useState<ApiRoom | null>(null);
  const form = useForm<RoomValues>({ resolver: zodResolver(roomSchema), defaultValues: EMPTY });

  const save = useSchoolMutation({
    mutationFn: (values: RoomValues) => {
      const body = {
        name: values.name,
        building: values.building || null,
        capacity: values.capacity ? Number(values.capacity) : null,
      };
      return editing ? updateRoom(editing.id, body) : createRoom(body);
    },
    invalidate: [routineKeys.all],
    success: (room) => `${room.name} ${editing ? "updated" : "added"}`,
    onSuccess: () => {
      setEditing(null);
      form.reset(EMPTY);
    },
    onError: (err) => {
      reportError(err, form);
      return true;
    },
  });

  const archive = useSchoolMutation({
    mutationFn: (room: ApiRoom) => updateRoom(room.id, { archived: !room.archived }),
    invalidate: [routineKeys.all],
    success: (room) => (room.archived ? `${room.name} archived` : `${room.name} is back in use`),
  });

  const edit = (room: ApiRoom) => {
    setEditing(room);
    form.reset({
      name: room.name,
      building: room.building ?? "",
      capacity: room.capacity ? String(room.capacity) : "",
    });
  };

  const items = rooms.data?.items ?? [];

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title="Rooms"
      description="Only if your school numbers its rooms. Rooms catch double bookings and warn when a class is too big for the room."
      footer={
        <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
          Done
        </Button>
      }
    >
      <div className="grid gap-6">
        <FormProvider {...form}>
          <form
            className="grid gap-4 rounded-lg border p-4"
            onSubmit={(event) => {
              event.stopPropagation();
              form.handleSubmit((values) => save.mutate(values))(event);
            }}
          >
            <p className="text-sm font-semibold">
              {editing ? `Edit ${editing.name}` : "Add a room"}
            </p>
            <div className="grid gap-4 sm:grid-cols-[1fr_1fr_8rem]">
              <FormTextField<RoomValues> name="name" label="Room" placeholder="e.g. 204" required />
              <FormTextField<RoomValues> name="building" label="Building" placeholder="Optional" />
              <FormTextField<RoomValues>
                name="capacity"
                label="Seats"
                placeholder="Optional"
                type="number"
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={save.isPending}>
                {editing ? "Save room" : "Add room"}
              </Button>
              {editing && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setEditing(null);
                    form.reset(EMPTY);
                  }}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </FormProvider>

        <QueryState query={rooms} label="rooms" loadingClassName="h-24">
          {items.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No rooms yet. Routines work without them.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {items.map((room) => (
                <li key={room.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className={room.archived ? "text-muted-foreground line-through" : "font-medium"}>
                      {room.name}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {[
                        room.building,
                        room.capacity && `${room.capacity} seats`,
                        `${room.class_count} ${room.class_count === 1 ? "class" : "classes"} a week`,
                        room.archived && "Archived",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  {onShowWeek && room.class_count > 0 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => onShowWeek(room)}>
                      See week
                    </Button>
                  )}
                  {!room.archived && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => edit(room)}>
                      <IconPencil />
                      <span className="sr-only">Edit {room.name}</span>
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={archive.isPending}
                    onClick={() => archive.mutate(room)}
                  >
                    {room.archived ? <IconArrowBackUp /> : <IconArchive />}
                    <span className="sr-only">
                      {room.archived ? `Restore ${room.name}` : `Archive ${room.name}`}
                    </span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </div>
    </DialogShell>
  );
}
