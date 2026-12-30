import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
export function causalFixture(causalRoot){
 const require=createRequire(resolve(causalRoot,'package.json')),ts=require('typescript');
 const original=require.extensions['.ts'],trustedRoot=resolve(causalRoot,'lib');
 require.extensions['.ts']=(mod,filename)=>{
   if(!resolve(filename).startsWith(trustedRoot+'/'))throw new Error('Untrusted fixture source');
   mod._compile(ts.transpileModule(readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,filename);
 };
 const temp=mkdtempSync(resolve(tmpdir(),'pa-causal-fixture-'));
 try {
   const {demoInvestigation}=require(resolve(trustedRoot,'domain/demo.ts'));
   const {openInvestigationRepository}=require(resolve(trustedRoot,'persistence/sqlite.ts'));
   const {exportInvestigationPackage}=require(resolve(trustedRoot,'persistence/package.ts'));
   const repo=openInvestigationRepository({filename:resolve(temp,'synthetic.sqlite'),now:()=> '2026-04-08T12:00:00.000Z'});
   try{repo.createInvestigation(structuredClone(demoInvestigation));return Buffer.from(JSON.stringify(exportInvestigationPackage(repo,demoInvestigation.id,'2026-04-08T12:05:00.000Z')));}
   finally{repo.close();}
 }finally{if(original)require.extensions['.ts']=original;else delete require.extensions['.ts'];rmSync(temp,{recursive:true,force:true});}
}
