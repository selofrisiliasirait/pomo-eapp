/* Keep the Python/Eel bridge for server mode; desktop and file mode work offline. */
if (!window.pomoDesktop && /^https?:$/.test(location.protocol)) {
  document.write('<script src="/eel.js"><\/script>');
}
