// Markers: named points on the ruler. Pure: each edit returns a new timeline, or null when it
// changes nothing.
import type { Marker, Timeline } from '@/data';

const EPSILON = 1e-6;

const sorted = (markers: Marker[]): Marker[] => [...markers].sort((a, b) => a.time - b.time);

/** Adds a marker at `time`, unless one is already within a frame of it. */
export function addMarker(timeline: Timeline, time: number, id: string, fps = 30): Timeline | null {
  if (timeline.markers.some((marker) => Math.abs(marker.time - time) < 1 / fps)) return null;
  const label = `Marker ${timeline.markers.length + 1}`;
  return {
    ...timeline,
    markers: sorted([...timeline.markers, { id, time: Math.max(0, time), label }]),
  };
}

export function moveMarker(timeline: Timeline, id: string, time: number): Timeline | null {
  if (!timeline.markers.some((marker) => marker.id === id)) return null;
  return {
    ...timeline,
    markers: sorted(
      timeline.markers.map((marker) =>
        marker.id === id ? { ...marker, time: Math.max(0, time) } : marker,
      ),
    ),
  };
}

export function renameMarker(timeline: Timeline, id: string, label: string): Timeline | null {
  const name = label.trim();
  if (name === '' || !timeline.markers.some((marker) => marker.id === id)) return null;
  return {
    ...timeline,
    markers: timeline.markers.map((marker) =>
      marker.id === id ? { ...marker, label: name } : marker,
    ),
  };
}

export function removeMarker(timeline: Timeline, id: string): Timeline | null {
  if (!timeline.markers.some((marker) => marker.id === id)) return null;
  return { ...timeline, markers: timeline.markers.filter((marker) => marker.id !== id) };
}

/** The first marker after `time`. */
export function nextMarker(markers: readonly Marker[], time: number): Marker | undefined {
  return sorted([...markers]).find((marker) => marker.time > time + EPSILON);
}

/** The last marker before `time`. */
export function previousMarker(markers: readonly Marker[], time: number): Marker | undefined {
  return sorted([...markers])
    .reverse()
    .find((marker) => marker.time < time - EPSILON);
}
