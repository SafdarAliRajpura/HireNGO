// Where each signed-in area lives. App.jsx routes these to the lazy app shell, so this file is
// kept tiny: the areas' navigation and copy (appAreas.js) load only with the shell.
export const areaRoots = {
  talent: '/app',
  ngo: '/org',
  staff: '/admin',
}
