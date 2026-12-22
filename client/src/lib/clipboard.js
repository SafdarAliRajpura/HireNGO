// Copying text for the reader, with a fallback for browsers that refuse the clipboard API (an
// embedded browser, say).

// Copies from a hidden text box, then gives focus back to where it was. Returns whether it worked.
function copyBySelecting(value) {
  const returnFocus = document.activeElement
  const box = document.createElement('textarea')
  box.value = value
  box.setAttribute('readonly', '')
  box.style.position = 'fixed'
  box.style.opacity = '0'
  document.body.append(box)
  box.select()
  let copied = false
  try {
    copied = document.execCommand('copy')
  } catch {
    copied = false
  }
  box.remove()
  returnFocus?.focus?.()
  return copied
}

/** Copies `value` to the clipboard. Resolves to whether it worked. */
export async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    return copyBySelecting(value)
  }
}
