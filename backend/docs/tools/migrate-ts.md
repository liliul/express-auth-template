```bash

# 1. renomeia todos os .js restantes em src para .ts

find src -name "*.js" -exec sh -c 'mv "$1" "${1%.js}.ts"' _ {} \;

# 2. troca .js por .ts nos imports relativos (from "./x.js" e import("./x.js"))

find src -name "_.ts" -exec sed -i -E 's#((from|import\()\s_"\.{1,2}/[^"]*)\.js"#\1.ts"#g' {} +

# 3. confere se sobrou algum import relativo com .js

grep -rn --include="_.ts" -E "\"\.{1,2}/[^\"]_\.js\"" src

```
