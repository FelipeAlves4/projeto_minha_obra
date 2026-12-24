import type {Quote} from '@/database/quote-types';
export async function shareQuotePdf(_quote:Quote):Promise<void>{
 throw new Error('PDF disponível apenas no aplicativo móvel.');
}
