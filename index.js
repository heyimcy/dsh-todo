/**
 * Host half of the Todo panel bundle.
 *
 * The panel is a browser-local surface: tasks live in the page's own storage
 * (`localStorage`, owned by the Client half), so this half registers no Host
 * service, tool, or session state. It exists to mount the bundle row and to
 * give the Plugin Manager one inventory entry for the whole feature.
 */
export function apply() {}
