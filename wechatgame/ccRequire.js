let moduleMap = {
'src/assets/libs/SkeletonExt.js' () { return require('src/assets/libs/SkeletonExt.js') },
'src/assets/libs/antiAlias.js' () { return require('src/assets/libs/antiAlias.js') },
'src/assets/libs/jszip.min.js' () { return require('src/assets/libs/jszip.min.js') },
'assets/internal/index.js' () { return require('assets/internal/index.js') },
'assets/main/index.js' () { return require('assets/main/index.js') },
// tail
};

window.__cocos_require__ = function (moduleName) {
    let func = moduleMap[moduleName];
    if (!func) {
        throw new Error(`cannot find module ${moduleName}`);
    }
    return func();
};