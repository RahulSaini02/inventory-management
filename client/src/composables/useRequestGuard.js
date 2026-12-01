// Guards against a slow, older response overwriting a newer one.
// Call the returned function when a request starts; it gives back a check that
// is true only while that request is still the latest.
export function useRequestGuard() {
  let latest = 0
  return () => {
    const id = ++latest
    return () => id === latest
  }
}
