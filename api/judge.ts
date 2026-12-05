// The Vercel function behind /api/judge. GROQ_API_KEY comes from the Vercel project's environment and stays here.
import { judgeHandler } from '../server/ai/site.ts';

// Made once, so the counts for the limits last as long as this instance of the function.
const handle = judgeHandler({ apiKey: () => process.env.GROQ_API_KEY });

export function POST(request: Request): Promise<Response> {
  return handle(request);
}
