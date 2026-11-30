import { config } from 'zod';

// Schema construction must use Zod's CSP-compatible interpreted parser.
config({ jitless: true });
