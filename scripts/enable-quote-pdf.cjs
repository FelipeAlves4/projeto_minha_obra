// Run only after npx expo install expo-print expo-sharing.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
for (const name of ['expo-print','expo-sharing']) {
  if (!pkg.dependencies?.[name] || !fs.existsSync(path.join(root,'node_modules',name))) {
    console.error('Install dependencies first: npx expo install expo-print expo-sharing');
    process.exit(1);
  }
}
const panelPath=path.join(root,'src/features/quotes/quotes-panel.tsx');
const servicePath=path.join(root,'src/services/quote-pdf.ts');
const webPath=path.join(root,'src/services/quote-pdf.web.ts');
const panel=fs.readFileSync(panelPath,'utf8');
const importAnchor="import {colors} from '@/theme/minha-obra';";
const buttonAnchor='<PrimaryButton title="Compartilhar orçamento em texto"';
if(panel.includes("from '@/services/quote-pdf'")){
 console.log('PDF integration already enabled. Run typecheck and test on Android.');
 process.exit(0);
}
if(!panel.includes(importAnchor)||!panel.includes(buttonAnchor)||fs.existsSync(servicePath)||fs.existsSync(webPath)){
 console.error('Unexpected source state. No files changed. Review integration manually.');
 process.exit(1);
}
const native=`import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {quoteHtml,validateQuote,type Quote} from '@/database/quote-types';
export async function shareQuotePdf(quote:Quote):Promise<void>{
 const validated=validateQuote(quote);
 if(validated.total_cents!==quote.total_cents)throw new Error('Total inconsistente.');
 if(!await Sharing.isAvailableAsync())throw new Error('Compartilhamento indisponível.');
 const {uri}=await Print.printToFileAsync({html:quoteHtml(quote),width:595,height:842});
 await Sharing.shareAsync(uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:'Compartilhar orçamento'});
}
`;
const web=`import type {Quote} from '@/database/quote-types';
export async function shareQuotePdf(_quote:Quote):Promise<void>{
 throw new Error('PDF disponível apenas no aplicativo móvel.');
}
`;
const handler=` async function sharePdf(q:Quote){
 if(!visible||guard.current)return;
 guard.current=true;B(true);E('');
 try{await shareQuotePdf(q);}
 catch{E('Não foi possível gerar ou compartilhar o PDF. Tente novamente ou compartilhe em texto.');}
 finally{guard.current=false;B(false);}
 }
`;
const updated=panel.replace(importAnchor,importAnchor+"\nimport {shareQuotePdf} from '@/services/quote-pdf';").replace(' if(loading)return <ActivityIndicator',handler+' if(loading)return <ActivityIndicator').replace(buttonAnchor,'<PrimaryButton title={busy?"Aguarde...":"Compartilhar PDF"} disabled={busy||!visible||Platform.OS===\'web\'} onPress={()=>{void sharePdf(quote);}}/>\n '+buttonAnchor);
if(!updated.includes('async function sharePdf'))throw new Error('Handler anchor missing.');
fs.writeFileSync(servicePath,native,{flag:'wx'});
fs.writeFileSync(webPath,web,{flag:'wx'});
fs.writeFileSync(panelPath,updated);
console.log('PDF integration enabled. Run npx tsc --noEmit and test in Android.');
