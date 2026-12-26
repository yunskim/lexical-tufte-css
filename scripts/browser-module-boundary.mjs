const serverOnly = [
  /(?:^|\/)packages\/adapter-fs\//,
  /(?:^|\/)examples\/blog\/(?:server|export)\.mjs$/,
  /(?:__vite-browser-external:|node:)/,
  /(?:^|\/)packages\/blog\/dist\/(?:publication|publicationService|sqlitePublicationAdapter|recovery|recoveryHost)\.js$/,
];

export function browserModuleBoundary() {
  return {
    name: 'tufte-browser-module-boundary',
    apply: 'build',
    generateBundle(_options, output) {
      for (const chunk of Object.values(output)) {
        if (chunk.type !== 'chunk') continue;
        const modules = [...Object.keys(chunk.modules), ...chunk.imports, ...chunk.dynamicImports];
        const rejected = modules.find(id => serverOnly.some(rule => rule.test(id.replaceAll('\\', '/'))));
        if (rejected) this.error('Server-only dependency in browser chunk ' + chunk.fileName + ': ' + rejected);
      }
    },
  };
}
