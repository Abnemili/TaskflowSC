const base = '/preview/';
const revision = '?v=20261127-ui27';

function stylesheet(name) {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = base + name + revision;
    link.onload = resolve;
    link.onerror = reject;
    document.head.append(link);
  });
}

// Loads the product's stylesheets, then hands the page to React.
export async function mountPreview() {
  await Promise.all(['styles-v2.css', 'polish.css', 'spaces.css', 'chat.css', 'landing.css'].map(stylesheet));
  // The theme defines the palette and loads last so it wins.
  await stylesheet('theme.css');
  // The signed-in app's design layer sits on top of the theme.
  await stylesheet('app.css');
  await stylesheet('showcase.css');
  const { mountApp } = await import('./shell/mount.jsx');
  mountApp(document.getElementById('root'));
}
