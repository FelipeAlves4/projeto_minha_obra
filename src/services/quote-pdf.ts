import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import {quoteHtml,validateQuote,type Quote} from '@/database/quote-types';
export async function shareQuotePdf(quote:Quote):Promise<void>{
 const validated=validateQuote(quote);
 if(validated.total_cents!==quote.total_cents)throw new Error('Total inconsistente.');
 if(!await Sharing.isAvailableAsync())throw new Error('Compartilhamento indisponível.');
 const {uri}=await Print.printToFileAsync({html:quoteHtml(quote),width:595,height:842});
 await Sharing.shareAsync(uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:'Compartilhar orçamento'});
}
