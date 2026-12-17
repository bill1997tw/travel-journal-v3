"use strict";
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const dest=process.argv[2];
if(!dest)throw Error("Specify a new, empty staging directory.");
fs.mkdirSync(dest);
fs.mkdirSync(path.join(dest,"api"));
for(const name of ["api/entry.mjs","gateway.cjs","package.json","vercel.json"]){
  fs.copyFileSync(path.join(root,"qa-v2-gateway",name),path.join(dest,name),fs.constants.COPYFILE_EXCL);
}
// Deploy the exact shared contract without uploading the app repo or local credentials.
fs.copyFileSync(path.join(root,"connector","v2-contract.js"),path.join(dest,"contract.cjs"),fs.constants.COPYFILE_EXCL);
