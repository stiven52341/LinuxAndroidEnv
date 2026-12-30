import { SQLiteConnection } from '@capacitor-community/sqlite';

const STORE_ELEMENT = 'jeep-sqlite';

/**
 * Prepares the SQLite replacement that the plugin uses in a browser, stored in IndexedDB.
 * It is a development aid: only development builds include the WebAssembly file it needs, which
 * must come from the sql.js version bundled in jeep-sqlite (see the README).
 */
export async function prepareWebStore(sqlite: SQLiteConnection): Promise<void> {
  const { defineCustomElements } = await import('jeep-sqlite/loader');
  await defineCustomElements(window);
  const store = document.createElement(STORE_ELEMENT);
  store.setAttribute('autosave', 'true');
  document.body.appendChild(store);
  await customElements.whenDefined(STORE_ELEMENT);
  await sqlite.initWebStore();
}
