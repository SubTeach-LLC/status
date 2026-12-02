/** Switches the time zone for one test, as if the viewer were somewhere else. */
export function useTimeZone(t, timeZone) {
  const previous = process.env.TZ;
  process.env.TZ = timeZone;
  t.after(() => {
    process.env.TZ = previous;
  });
}
