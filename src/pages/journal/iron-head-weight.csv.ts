// Only the same public work-record data rendered in the HTML table; no customer records.
import { CLUBS, headWeights } from '../../lib/headWeights';
const SITE = 'https://myclubmakers.com';
const day = (date: Date) => date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
const csv = (value: string | number | undefined) => {
  let s = value === undefined ? '' : String(value);
  // Avoid formula execution when opening public text fields in a spreadsheet.
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
};
export async function GET() {
  const rows = await headWeights();
  const records = [['model', 'club', 'measured_head_weight_g', 'published_spec_loft_deg', 'published_date_kst', 'updated_date_kst', 'source_url'],
    ...rows.flatMap((row) => CLUBS.filter((club) => row.weight[club] !== undefined).map((club) => [
      row.model, club, row.weight[club], row.loft[club], day(row.published), day(row.date), SITE + row.path
    ]))];
  return new Response(records.map((row) => row.map(csv).join(',')).join('\r\n') + '\r\n', {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
}
