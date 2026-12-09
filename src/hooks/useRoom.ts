"use client";
import { useState, useCallback, useEffect } from "react";
import { apiFetch } from "@/lib/api";

const ROOM_KEY = "blu3_room";

export interface RoomInfo {
  id: string;
  code: string;
  name: string;
  hostId: string;
  isActive: boolean;
}

export function useRoom() {
  const [room, setRoomState] = useState<RoomInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = localStorage.getItem(ROOM_KEY);
    if (saved) {
      try {
        setRoomState(JSON.parse(saved));
      } catch {}
    }
  }, []);

  const setRoom = useCallback((r: RoomInfo | null) => {
    setRoomState(r);
    if (r) localStorage.setItem(ROOM_KEY, JSON.stringify(r));
    else localStorage.removeItem(ROOM_KEY);
  }, []);

  const createRoom = useCallback(
    async (name: string) => {
      setLoading(true);
      setError("");
      try {
        const res = await apiFetch("/api/rooms", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ name }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || (res.status === 401 ? "Not logged in" : "Failed to create room"));
        setRoom(data.room);
        return data.room as RoomInfo;
      } catch (err: any) {
        setError(err.message);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [setRoom],
  );

  const joinRoom = useCallback(
    async (code: string) => {
      setLoading(true);
      setError("");
      try {
        const res = await apiFetch(`/api/rooms/${code}/join`, {
          method: "POST",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || (res.status === 401 ? "Not logged in" : "Failed to join room"));
        setRoom(data.room);
        return { room: data.room as RoomInfo, error: "" };
      } catch (err: any) {
        setError(err.message);
        return { room: null, error: err.message };
      } finally {
        setLoading(false);
      }
    },
    [setRoom],
  );

  const leaveRoom = useCallback(() => {
    setRoom(null);
  }, [setRoom]);

  return { room, loading, error, createRoom, joinRoom, leaveRoom };
}
