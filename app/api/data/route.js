import { load, listImages } from "../../../lib/hf";
export const dynamic = "force-dynamic";
export async function GET() { const [d, images] = await Promise.all([load(), listImages()]); return Response.json({ books: d.books, chapters: d.chapters, sections: d.sections, images }); }
