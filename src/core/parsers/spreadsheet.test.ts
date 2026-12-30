import {expect,test} from 'bun:test';
import {ingestFile} from './index';
import * as XLSX from 'xlsx';
test('supported released spreadsheet parser extracts ordered row provenance from genuine XLSX',async()=>{
 const wb=XLSX.utils.book_new();
 XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Control','Evidence'],['Risk management','Risk owner has reviewed the register']]),'Controls');
 const array=XLSX.write(wb,{type:'array',bookType:'xlsx'});
 const r=await ingestFile(new File([array],'synthetic.xlsx'),'synthetic-workspace');
 expect(r.document.hashAlgorithm).toBe('SHA-256');
 expect(r.chunks[0].section).toBe('Controls');
 expect(r.chunks[0].paragraphRef).toBe('row 2');
 expect(r.chunks[0].text).toContain('Risk owner has reviewed the register');
});
